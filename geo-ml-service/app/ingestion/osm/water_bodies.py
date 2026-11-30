"""OpenStreetMap Overpass API client for water body features.

Queries the public Overpass API for mapped water features (rivers, lakes, ponds,
reservoirs, canals, etc.) within a bounding box around the target coordinates.
"""

from __future__ import annotations

import logging
import os
import time
import random
import threading
from typing import Any
from dataclasses import dataclass

from ..registry import BoundingBox, IngestionResult, InvalidQueryError, request_form

logger = logging.getLogger(__name__)


@dataclass
class WaterBody:
    """Represents a water body feature from Overpass API."""
    id: str
    type: str  # 'way', 'relation', 'node'
    name: str | None
    water_type: str  # 'river', 'lake', 'pond', 'reservoir', 'canal', 'stream', 'ditch', etc.
    latitude: float
    longitude: float
    distance_km: float | None = None
    area_sqm: float | None = None
    tags: dict[str, str] | None = None


class OverpassClient:
    """Client for querying OpenStreetMap water features via Overpass API.

    Uses the public Overpass API endpoints. For production use, consider
    hosting a private instance or using a paid provider for higher rate limits.
    """

    # Default public Overpass API endpoints
    DEFAULT_ENDPOINTS = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
        "https://overpass.openstreetmap.ru/api/interpreter",
        "https://overpass-api.de/api/interpreter",  # duplicate for extra rotation
        "https://overpass.openstreetmap.fr/api/interpreter",
    ]

    # Water-related OSM tags to query
    WATER_QUERY_TEMPLATE = """
    [out:json][timeout:{timeout}];
    (
      node["natural"="water"]({bbox});
      way["natural"="water"]({bbox});
      relation["natural"="water"]({bbox});
      way["waterway"="river"]({bbox});
      way["waterway"="stream"]({bbox});
      way["waterway"="canal"]({bbox});
      way["waterway"="ditch"]({bbox});
      way["waterway"="drain"]({bbox});
      node["waterway"="river"]({bbox});
      node["waterway"="stream"]({bbox});
    );
    out center tags geom;
    """

    def __init__(
        self,
        *,
        endpoint: str | None = None,
        user_agent: str | None = None,
        min_interval_seconds: float = 5.0,
        timeout_seconds: int = 60,
        max_retries: int = 5,
        base_backoff_seconds: float = 5.0,
        max_backoff_seconds: float = 120.0,
    ) -> None:
        self.endpoint = (
            endpoint
            or os.getenv("OVERPASS_API_URL")
            or self.DEFAULT_ENDPOINTS[0]
        ).strip()
        self.user_agent = (
            user_agent or os.getenv("OVERPASS_USER_AGENT", "PANCHTATVA/1.0 (+https://panchtatva-frontend.onrender.com)")
        ).strip()
        if min_interval_seconds < 1.0:
            raise InvalidQueryError("Overpass interval must be at least 1 second for the public service.")
        self.min_interval_seconds = min_interval_seconds
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries
        self.base_backoff_seconds = base_backoff_seconds
        self.max_backoff_seconds = max_backoff_seconds
        self._lock = threading.Lock()
        self._last_request = 0.0
        self._consecutive_429 = 0
        self._circuit_open_until = 0.0

    @property
    def provider_name(self) -> str:
        return "openstreetmap-overpass"

    @property
    def is_circuit_open(self) -> bool:
        """Check if circuit breaker is currently open."""
        return time.monotonic() < self._circuit_open_until

    @property
    def circuit_open_remaining(self) -> float:
        """Get remaining seconds until circuit breaker closes."""
        return max(0.0, self._circuit_open_until - time.monotonic())

    def _build_query(self, bbox: BoundingBox) -> str:
        """Build Overpass QL query for water features in bounding box."""
        bbox_str = f"{bbox.south},{bbox.west},{bbox.north},{bbox.east}"
        return self.WATER_QUERY_TEMPLATE.format(bbox=bbox_str, timeout=self.timeout_seconds)

    def _parse_elements(self, elements: list[dict[str, Any]], center_lat: float, center_lon: float) -> list[WaterBody]:
        """Parse Overpass API elements into WaterBody objects."""
        water_bodies: list[WaterBody] = []
        seen_ids: set[str] = set()

        for element in elements:
            if not isinstance(element, dict):
                continue

            element_id = element.get("id")
            element_type = element.get("type")
            tags = element.get("tags", {})
            if not isinstance(tags, dict):
                tags = {}

            # Skip if no meaningful identifier
            if element_id is None:
                continue

            # Create unique key to deduplicate
            dedup_key = f"{element_type}:{element_id}"
            if dedup_key in seen_ids:
                continue
            seen_ids.add(dedup_key)

            # Determine water body type from tags
            water_type = self._classify_water_type(tags)

            # Get name
            name = tags.get("name") or tags.get("name:en") or tags.get("alt_name")

            # Get coordinates
            lat, lon = self._get_coordinates(element)
            if lat is None or lon is None:
                continue

            # Calculate distance from center point
            distance_km = self._haversine_distance(center_lat, center_lon, lat, lon)

            # Get area if available (for closed ways/relations)
            area_sqm = self._estimate_area(element, tags)

            water_bodies.append(WaterBody(
                id=str(element_id),
                type=element_type,
                name=name,
                water_type=water_type,
                latitude=lat,
                longitude=lon,
                distance_km=distance_km,
                area_sqm=area_sqm,
                tags=tags,
            ))

        return water_bodies

    def _classify_water_type(self, tags: dict[str, str]) -> str:
        """Classify water body type from OSM tags."""
        natural = tags.get("natural", "")
        waterway = tags.get("waterway", "")
        water = tags.get("water", "")
        landuse = tags.get("landuse", "")

        # Natural water bodies
        if natural == "water":
            if water == "lake":
                return "lake"
            elif water == "pond":
                return "pond"
            elif water == "reservoir":
                return "reservoir"
            elif water == "river":
                return "river"
            elif water == "canal":
                return "canal"
            elif water == "lagoon":
                return "lagoon"
            elif water == "oxbow":
                return "oxbow"
            return "water_body"

        # Waterways
        if waterway:
            if waterway == "river":
                return "river"
            elif waterway == "stream":
                return "stream"
            elif waterway == "canal":
                return "canal"
            elif waterway == "ditch":
                return "ditch"
            elif waterway == "drain":
                return "drain"
            elif waterway == "wadi":
                return "wadi"
            return f"waterway:{waterway}"

        # Landuse water
        if landuse == "reservoir":
            return "reservoir"
        if landuse == "basin":
            return "basin"

        return "unknown"

    def _get_coordinates(self, element: dict[str, Any]) -> tuple[float | None, float | None]:
        """Extract coordinates from Overpass element."""
        # For nodes
        if element.get("type") == "node":
            lat = element.get("lat")
            lon = element.get("lon")
            if lat is not None and lon is not None:
                return float(lat), float(lon)

        # For ways/relations with center
        center = element.get("center")
        if isinstance(center, dict):
            lat = center.get("lat")
            lon = center.get("lon")
            if lat is not None and lon is not None:
                return float(lat), float(lon)

        # For ways with geometry (use first node)
        geometry = element.get("geometry")
        if isinstance(geometry, list) and geometry:
            first_node = geometry[0]
            lat = first_node.get("lat")
            lon = first_node.get("lon")
            if lat is not None and lon is not None:
                return float(lat), float(lon)

        return None, None

    def _estimate_area(self, element: dict[str, Any], tags: dict[str, str]) -> float | None:
        """Estimate area in square meters if possible."""
        # Check for explicit area tag
        area_tag = tags.get("area")
        if area_tag:
            try:
                return float(area_tag)
            except (ValueError, TypeError):
                pass

        # For closed ways with geometry, we could compute area
        # but that's complex; skip for now
        return None

    def _haversine_distance(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Calculate haversine distance in kilometers."""
        from math import radians, sin, cos, sqrt, atan2
        R = 6371.0  # Earth radius in km
        dlat = radians(lat2 - lat1)
        dlon = radians(lon2 - lon1)
        a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
        c = 2 * atan2(sqrt(a), sqrt(1 - a))
        return R * c

    def _parse_retry_after(self, response_headers: dict) -> float | None:
        """Parse Retry-After header from response. Returns seconds as float."""
        retry_after = response_headers.get("retry-after") or response_headers.get("Retry-After")
        if not retry_after:
            return None
        try:
            # Could be seconds (integer) or HTTP-date
            return float(retry_after)
        except ValueError:
            # Try parsing as HTTP-date
            try:
                from email.utils import parsedate_to_datetime
                retry_date = parsedate_to_datetime(retry_after)
                return max(0.0, (retry_date.timestamp() - time.time()))
            except Exception:
                return None

    def _calculate_backoff(self, attempt: int, retry_after: float | None) -> float:
        """Calculate backoff with exponential backoff + jitter, respecting Retry-After."""
        if retry_after is not None:
            # Use Retry-After as minimum, add jitter
            return min(retry_after + random.uniform(0, 2.0), self.max_backoff_seconds)
        # Exponential backoff: base * 2^attempt + jitter
        backoff = self.base_backoff_seconds * (2 ** attempt)
        backoff = min(backoff, self.max_backoff_seconds)
        return backoff + random.uniform(0, backoff * 0.25)

    def _try_next_endpoint(self) -> None:
        """Rotate to next endpoint in the list."""
        current_idx = self.DEFAULT_ENDPOINTS.index(self.endpoint) if self.endpoint in self.DEFAULT_ENDPOINTS else 0
        next_idx = (current_idx + 1) % len(self.DEFAULT_ENDPOINTS)
        self.endpoint = self.DEFAULT_ENDPOINTS[next_idx]
        logger.info("Overpass: rotating to endpoint %s", self.endpoint)

    def query_water_bodies(
        self,
        *,
        latitude: float,
        longitude: float,
        radius_km: float = 10.0,
        max_results: int = 100,
    ) -> IngestionResult:
        """Query water bodies within radius_km of the given coordinates."""
        if not -90 <= latitude <= 90:
            raise InvalidQueryError("Latitude must be between -90 and 90.")
        if not -180 <= longitude <= 180:
            raise InvalidQueryError("Longitude must be between -180 and 180.")
        if not 0.1 <= radius_km <= 50:
            raise InvalidQueryError("Radius must be between 0.1 and 50 km.")
        if not 1 <= max_results <= 500:
            raise InvalidQueryError("Max results must be between 1 and 500.")

        # Convert radius to bounding box (approximate)
        deg_lat = radius_km / 111.0
        deg_lon = radius_km / (111.0 * max(abs(latitude), 0.1))
        # Fix longitude scale
        from math import cos, radians
        deg_lon = radius_km / (111.0 * max(cos(radians(latitude)), 0.01))

        bbox = BoundingBox(
            west=longitude - deg_lon,
            south=latitude - deg_lat,
            east=longitude + deg_lon,
            north=latitude + deg_lat,
        )

        query = self._build_query(bbox)

        last_exception = None
        
        for attempt in range(self.max_retries + 1):
            # Check circuit breaker
            now = time.monotonic()
            if now < self._circuit_open_until:
                wait_time = self._circuit_open_until - now
                logger.warning("Overpass circuit breaker open, waiting %.1fs", wait_time)
                time.sleep(wait_time)

            with self._lock:
                wait = self.min_interval_seconds - (time.monotonic() - self._last_request)
                if wait > 0:
                    time.sleep(wait)

                try:
                    payload, source_url = request_form(
                        self.endpoint,
                        provider=self.provider_name,
                        form_data={"data": query},
                        headers={
                            "User-Agent": self.user_agent,
                        },
                        timeout=self.timeout_seconds,
                        retries=0,  # We handle retries ourselves
                    )
                    self._last_request = time.monotonic()
                    self._consecutive_429 = 0  # Reset on success
                    
                    if not isinstance(payload, dict) or not isinstance(payload.get("elements"), list):
                        raise InvalidQueryError("Overpass API returned an invalid response.")

                    elements = payload["elements"]
                    water_bodies = self._parse_elements(elements, latitude, longitude)

                    # Sort by distance and limit results
                    water_bodies.sort(key=lambda wb: wb.distance_km or float("inf"))
                    water_bodies = water_bodies[:max_results]

                    # Convert to serializable dicts
                    records = [
                        {
                            "id": wb.id,
                            "type": wb.type,
                            "name": wb.name,
                            "water_type": wb.water_type,
                            "latitude": wb.latitude,
                            "longitude": wb.longitude,
                            "distance_km": round(wb.distance_km, 3) if wb.distance_km is not None else None,
                            "area_sqm": wb.area_sqm,
                            "tags": wb.tags,
                        }
                        for wb in water_bodies
                    ]

                    return IngestionResult(
                        provider=self.provider_name,
                        resource_type="osm-water-bodies",
                        records=tuple(records),
                        source_url=source_url,
                        metadata={
                            "query_center": {"latitude": latitude, "longitude": longitude},
                            "radius_km": radius_km,
                            "total_found": len(water_bodies),
                            "attribution": "© OpenStreetMap contributors",
                            "license": "ODbL 1.0",
                        },
                    )

                except Exception as exc:
                    self._last_request = time.monotonic()
                    last_exception = exc
                    
                    # Check if it's a 429 error (rate limited)
                    error_msg = str(exc).lower()
                    is_429 = "429" in error_msg or "rate limit" in error_msg or "too many requests" in error_msg
                    
                    if is_429:
                        self._consecutive_429 += 1
                        logger.warning("Overpass 429 received (attempt %d/%d, consecutive=%d)", 
                                     attempt + 1, self.max_retries + 1, self._consecutive_429)
                        
                        # Try to parse Retry-After from exception if available
                        retry_after = None
                        if hasattr(exc, 'response') and hasattr(exc.response, 'headers'):
                            retry_after = self._parse_retry_after(dict(exc.response.headers))
                        
                        # If we've hit 429 multiple times, open circuit breaker
                        if self._consecutive_429 >= 2:
                            # Longer cooldown for Render IPs which are heavily rate limited
                            circuit_duration = min(60 * self._consecutive_429 * 2, 600)  # 4-10 minutes
                            self._circuit_open_until = time.monotonic() + circuit_duration
                            logger.warning("Overpass circuit breaker opened for %.1fs", circuit_duration)
                        
                        # Rotate endpoint on 429
                        if attempt < self.max_retries:
                            self._try_next_endpoint()
                        
                        if attempt < self.max_retries:
                            backoff = self._calculate_backoff(attempt, retry_after)
                            logger.info("Overpass: backing off for %.1fs before retry", backoff)
                            time.sleep(backoff)
                            continue
                    
                    # For non-429 errors or exhausted retries, raise
                    if attempt >= self.max_retries:
                        break
                    
                    # For other errors, brief backoff and retry
                    backoff = self._calculate_backoff(attempt, None)
                    logger.warning("Overpass error (attempt %d/%d): %s, backing off %.1fs", 
                                 attempt + 1, self.max_retries + 1, exc, backoff)
                    time.sleep(backoff)

        # All retries exhausted
        raise InvalidQueryError(f"Overpass API request failed after {self.max_retries + 1} attempts: {last_exception}") from last_exception


__all__ = ["OverpassClient", "WaterBody"]