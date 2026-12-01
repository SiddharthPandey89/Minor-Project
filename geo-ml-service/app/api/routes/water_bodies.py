"""Nearby water bodies from OpenStreetMap via Overpass API.

Queries mapped water features (rivers, lakes, ponds, reservoirs, canals, etc.)
within a specified radius of the target coordinates.
"""

from __future__ import annotations

import asyncio
import logging
import math
import time
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.ingestion.osm.water_bodies import OverpassClient
from app.intelligence.registry import CoverageRule, ProviderInfo, provider_registry
from app.intelligence.evidence import REASON_RATE_LIMITED

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/water", tags=["water"])

# Global coverage (OSM has global coverage)
EXCLUDE_POLAR = CoverageRule(min_latitude=-85, max_latitude=85)

# Cache TTL: 60 minutes for water bodies (OSM data doesn't change frequently)
CACHE_TTL_SECONDS = 3600
_water_bodies_cache: dict[str, tuple[WaterBodiesResponse, float]] = {}

# Provider registration
provider_registry.register(
    ProviderInfo(
        name="OpenStreetMap Water Bodies",
        priority=1,
        indicator_type="water_bodies",
        data_type="mapped_features",
        resolution_m=None,  # Vector data, not raster
        coverage=EXCLUDE_POLAR,
        time_budget_seconds=30.0,
        notes="Mapped water features from OpenStreetMap via Overpass API. Includes rivers, lakes, ponds, reservoirs, canals, streams, and other mapped water bodies. Not real-time water presence.",
    ),
    replace=True,
)


class WaterBodiesRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    radius_km: float = Field(default=10.0, gt=0, le=50.0)
    max_results: int = Field(default=50, ge=1, le=200)
    bypass_cache: bool = False

    @field_validator("latitude", "longitude", "radius_km")
    @classmethod
    def validate_finite(cls, value: float) -> float:
        if not math.isfinite(value):
            raise ValueError("Coordinates and radius must be finite numbers.")
        return value


class WaterBodyFeature(BaseModel):
    id: str
    type: str
    name: str | None
    water_type: str
    latitude: float
    longitude: float
    distance_km: float | None = None
    area_sqm: float | None = None


class WaterBodiesResponse(BaseModel):
    success: bool = True
    data_available: bool
    region: dict[str, Any]
    water_bodies: list[WaterBodyFeature] | None = None
    data_source: str = "OpenStreetMap Overpass API"
    dataset: str = "OpenStreetMap water features (natural=water, waterway=*)"
    total_found: int = 0
    search_radius_km: float
    confidence: float | None = None
    confidence_note: str
    unavailable_reason: str | None = None
    attribution: str = "© OpenStreetMap contributors"
    license: str = "ODbL 1.0"


def _cache_key(latitude: float, longitude: float, radius_km: float) -> str:
    return f"water_bodies|{latitude:.4f}|{longitude:.4f}|{radius_km:.1f}"


def _get_cached(key: str) -> WaterBodiesResponse | None:
    if key in _water_bodies_cache:
        response, timestamp = _water_bodies_cache[key]
        if time.time() - timestamp < CACHE_TTL_SECONDS:
            return response
        del _water_bodies_cache[key]
    return None


def _set_cached(key: str, response: WaterBodiesResponse) -> None:
    _water_bodies_cache[key] = (response, time.time())


@router.post(
    "/nearby-bodies",
    response_model=WaterBodiesResponse,
    summary="Nearby water bodies from OpenStreetMap",
)
async def get_nearby_water_bodies(
    request: WaterBodiesRequest,
) -> WaterBodiesResponse:
    """Retrieve mapped water bodies near the specified coordinates.

    Queries OpenStreetMap via Overpass API for water features including:
    - Natural water bodies: lakes, ponds, reservoirs, lagoons
    - Waterways: rivers, streams, canals, ditches, drains
    - Landuse: reservoirs, basins

    Returns feature names (where available), types, coordinates, and distances
    from the query point.
    """
    key = _cache_key(request.latitude, request.longitude, request.radius_km)

    # Check cache (30 min TTL)
    if not request.bypass_cache:
        cached = _get_cached(key)
        if cached is not None:
            logger.info("Water bodies cache hit for %s", key)
            return cached

    client = OverpassClient()
    
    # Check circuit breaker before attempting query
    if client.is_circuit_open:
        wait_remaining = client.circuit_open_remaining
        logger.warning("Overpass circuit breaker open, %.1fs remaining", wait_remaining)
        return WaterBodiesResponse(
            data_available=False,
            region={
                "latitude": request.latitude,
                "longitude": request.longitude,
                "search_radius_km": request.radius_km,
            },
            water_bodies=None,
            total_found=0,
            search_radius_km=request.radius_km,
            confidence=None,
            confidence_note=(
                f"Queried OpenStreetMap via Overpass API within {request.radius_km} km radius. "
                "Results represent mapped features in OSM, not necessarily current water presence. "
                "Unnamed features are included. Data may be incomplete or outdated. "
                "Source: © OpenStreetMap contributors (ODbL 1.0)."
            ),
            unavailable_reason=f"Overpass API circuit breaker open (rate limited). Retry after {int(wait_remaining)} seconds.",
        )
    
    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(
                client.query_water_bodies,
                latitude=request.latitude,
                longitude=request.longitude,
                radius_km=request.radius_km,
                max_results=request.max_results,
            ),
            timeout=120.0,  # Increased from 45s to 120s to allow retries
        )
    except asyncio.TimeoutError:
        logger.error("Overpass query timed out for %s, %s", request.latitude, request.longitude)
        return WaterBodiesResponse(
            data_available=False,
            region={
                "latitude": request.latitude,
                "longitude": request.longitude,
                "search_radius_km": request.radius_km,
            },
            water_bodies=None,
            total_found=0,
            search_radius_km=request.radius_km,
            confidence=None,
            confidence_note=(
                f"Queried OpenStreetMap via Overpass API within {request.radius_km} km radius. "
                "Results represent mapped features in OSM, not necessarily current water presence. "
                "Unnamed features are included. Data may be incomplete or outdated. "
                "Source: © OpenStreetMap contributors (ODbL 1.0)."
            ),
            unavailable_reason="Overpass API query timed out. Service may be rate limited or overloaded.",
        )
    except Exception as exc:
        error_msg = str(exc).lower()
        is_429 = "429" in error_msg or "rate limit" in error_msg or "too many requests" in error_msg
        logger.warning("Overpass query failed for %s, %s: %s (429=%s)", 
                      request.latitude, request.longitude, exc, is_429)
        
        # Return graceful degradation response instead of 503
        unavailable_reason = (
            f"Overpass API rate limited. Please try again later. ({exc})"
            if is_429
            else f"Overpass API query failed: {exc}"
        )
        return WaterBodiesResponse(
            data_available=False,
            region={
                "latitude": request.latitude,
                "longitude": request.longitude,
                "search_radius_km": request.radius_km,
            },
            water_bodies=None,
            total_found=0,
            search_radius_km=request.radius_km,
            confidence=None,
            confidence_note=(
                f"Queried OpenStreetMap via Overpass API within {request.radius_km} km radius. "
                "Results represent mapped features in OSM, not necessarily current water presence. "
                "Unnamed features are included. Data may be incomplete or outdated. "
                "Source: © OpenStreetMap contributors (ODbL 1.0)."
            ),
            unavailable_reason=unavailable_reason,
        )

    records = result.records
    water_bodies = [
        WaterBodyFeature(
            id=r["id"],
            type=r["type"],
            name=r["name"],
            water_type=r["water_type"],
            latitude=r["latitude"],
            longitude=r["longitude"],
            distance_km=r["distance_km"],
            area_sqm=r["area_sqm"],
        )
        for r in records
    ]

    response = WaterBodiesResponse(
        data_available=len(water_bodies) > 0,
        region={
            "latitude": request.latitude,
            "longitude": request.longitude,
            "search_radius_km": request.radius_km,
        },
        water_bodies=water_bodies if water_bodies else None,
        total_found=len(water_bodies),
        search_radius_km=request.radius_km,
        confidence=None,
        confidence_note=(
            f"Queried OpenStreetMap via Overpass API within {request.radius_km} km radius. "
            "Results represent mapped features in OSM, not necessarily current water presence. "
            "Unnamed features are included. Data may be incomplete or outdated. "
            "Source: © OpenStreetMap contributors (ODbL 1.0)."
        ),
        unavailable_reason=None if water_bodies else f"No water bodies found in OpenStreetMap within {request.radius_km} km.",
    )

    # Cache the response
    _set_cached(key, response)

    return response


@router.get("/health", tags=["water"], summary="Check water bodies service")
async def water_bodies_health() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "provider": "OpenStreetMap Overpass API",
        "default_radius_km": "10",
        "max_radius_km": "50",
    }


__all__ = [
    "router",
    "WaterBodiesRequest",
    "WaterBodiesResponse",
]