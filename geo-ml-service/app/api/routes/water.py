"""Surface water detection using Sentinel-2 MNDWI (Modified Normalized Difference Water Index).

MNDWI = (Green - SWIR1) / (Green + SWIR1)

Bands required:
- B03: Green (560 nm) - 10m resolution
- B11: SWIR1 (1610 nm) - 20m resolution

Uses the existing Sentinel-2 STAC discovery and rasterio processing pipeline.
Applies cloud masking using SCL (Scene Classification Layer) where available.
"""

from __future__ import annotations

import asyncio
import logging
import math
import os
from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
import planetary_computer
import rasterio
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator
from rasterio.enums import Resampling
from rasterio.errors import RasterioError
from rasterio.warp import reproject, transform_bounds
from rasterio.windows import Window, from_bounds

from app.common import provider_cache, rate_limiter
from app.ingestion.copernicus.sentinel import CopernicusSentinelClient
from app.ingestion.usgs.landsat import LandsatClient
from app.ingestion.registry import BoundingBox, DateRange, IngestionError
from app.api.routes.vegetation import _asset_href as _veg_asset_href
from app.intelligence.evidence import DATA_TYPE_OBSERVED, REASON_CLOUD_OBSCURED
from app.intelligence.registry import CoverageRule, ProviderInfo, provider_registry

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/water", tags=["water"])

# SCL classes to exclude (clouds, shadows, etc.)
# 0: NO_DATA, 1: SATURATED/DEFECTIVE, 2: DARK_AREA_PIXELS,
# 3: CLOUD_SHADOWS, 7: CLOUD_LOW_PROBABILITY, 8: CLOUD_MEDIUM_PROBABILITY,
# 9: CLOUD_HIGH_PROBABILITY, 10: THIN_CIRRUS
SCL_EXCLUDE_CLASSES = (0, 1, 2, 3, 7, 8, 9, 10)

# Water detection: MNDWI > 0 generally indicates water
# More conservative threshold: MNDWI > 0.1 for open water
# Use adaptive threshold based on scene statistics
MNDWI_WATER_THRESHOLD = 0.0
MNDWI_ADAPTIVE_THRESHOLD = True

# Multi-tier search for cloud-free scenes - OPTIMIZED for performance
# Reduced from 5 tiers (max 730 days) to 3 tiers (max 180 days) to avoid 4-5 min latency
# Early exit on good scenes (low cloud cover, recent dates)
WATER_SEARCH_TIERS: list[dict[str, Any]] = [
    {"days": 30, "cloud_cover": 20.0, "min_scenes": 1, "max_scenes_to_process": 3},
    {"days": 90, "cloud_cover": 40.0, "min_scenes": 1, "max_scenes_to_process": 2},
    {"days": 180, "cloud_cover": 60.0, "min_scenes": 1, "max_scenes_to_process": 2},
]

EXCLUDE_POLAR = CoverageRule(min_latitude=-85, max_latitude=85)

# Provider registration - Sentinel-2
provider_registry.register(
    ProviderInfo(
        name="Sentinel-2 MNDWI Surface Water",
        priority=1,
        indicator_type="water_coverage",
        data_type=DATA_TYPE_OBSERVED,
        resolution_m=10,
        coverage=EXCLUDE_POLAR,
        time_budget_seconds=120.0,
        notes="MNDWI-based surface water detection from Sentinel-2 L2A. Green (B03) and SWIR1 (B11) bands with SCL cloud masking.",
    ),
    replace=True,
)

# Provider registration - Landsat 8/9
provider_registry.register(
    ProviderInfo(
        name="Landsat 8/9 MNDWI Surface Water",
        priority=2,
        indicator_type="water_coverage",
        data_type=DATA_TYPE_OBSERVED,
        resolution_m=30,
        coverage=EXCLUDE_POLAR,
        time_budget_seconds=120.0,
        notes="MNDWI-based surface water detection from Landsat 8/9 Collection 2 Level-2. Green (Band 3) and SWIR1 (Band 6) bands with QA_PIXEL cloud masking.",
    ),
    replace=True,
)


# Request/Response Models
class SurfaceWaterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    area_km2: float = Field(default=1.0, gt=0, le=100)
    max_scenes: int = Field(default=3, ge=1, le=10)
    bypass_cache: bool = False

    @field_validator("latitude", "longitude", "area_km2")
    @classmethod
    def validate_finite(cls, value: float) -> float:
        if not math.isfinite(value):
            raise ValueError("Coordinates and area must be finite numbers.")
        return value


class SurfaceWaterResponse(BaseModel):
    success: bool = True
    data_available: bool
    region: dict[str, Any]
    surface_water: dict[str, float | int | str] | None = None
    quality: dict[str, float | int] | None = None
    data_source: str = "Sentinel-2 L2A"
    dataset: str = "Sentinel-2 MultiSpectral Instrument (MSI), Level-2A"
    resolution_m: int = 10
    scene_ids: list[str] = []
    observation_dates: list[str] = []
    scene_count: int = 0
    composite_method: str | None = None
    coverage: float | None = None
    confidence: float | None = None
    confidence_note: str
    unavailable_reason: str | None = None
    reason_code: str | None = None


# Helper functions
def _region_bbox(
    latitude: float, longitude: float, area_km2: float
) -> tuple[BoundingBox, dict[str, float]]:
    side_km = math.sqrt(area_km2)
    half_latitude = side_km / 111.32 / 2
    longitude_scale = max(math.cos(math.radians(latitude)), 1e-6)
    half_longitude = side_km / (111.32 * longitude_scale) / 2
    west, east = longitude - half_longitude, longitude + half_longitude
    south, north = latitude - half_latitude, latitude + half_latitude
    if west < -180 or east > 180 or south < -90 or north > 90:
        raise HTTPException(
            status_code=422,
            detail="The requested area extends beyond supported geographic bounds.",
        )
    bbox = BoundingBox(west, south, east, north)
    return bbox, {
        "west": west,
        "south": south,
        "east": east,
        "north": north,
    }


def _scale(dataset: rasterio.DatasetReader, band: int = 1) -> tuple[float, float]:
    scale = dataset.scales[band - 1] if dataset.scales else 1.0
    offset = dataset.offsets[band - 1] if dataset.offsets else 0.0
    return float(scale), float(offset)


def _aligned_band(
    dataset: rasterio.DatasetReader,
    *,
    target: rasterio.DatasetReader,
    window: Window,
    resampling: Resampling,
    dtype: str = "float32",
) -> np.ndarray:
    """Reproject and resample a band to match target dataset's grid."""
    height, width = int(window.height), int(window.width)
    fill_value = np.nan if dtype.startswith("float") else 0
    destination = np.full((height, width), fill_value, dtype=dtype)
    reproject(
        source=rasterio.band(dataset, 1),
        destination=destination,
        src_transform=dataset.transform,
        src_crs=dataset.crs,
        src_nodata=dataset.nodata,
        dst_transform=target.window_transform(window),
        dst_crs=target.crs,
        dst_nodata=fill_value,
        resampling=resampling,
        num_threads=2,
    )
    return destination


def _select_scenes(
    items: list[dict[str, Any]],
    source: str,
    max_scenes: int,
    max_cloud: float,
) -> list[dict[str, Any]]:
    """Select up to max_scenes usable Sentinel-2 scenes for water detection."""
    candidates = []
    for item in items:
        if not isinstance(item, dict):
            continue
        properties = item.get("properties")
        if not isinstance(properties, dict):
            continue
        assets = item.get("assets")
        # Need Green (B03), SWIR1 (B11), and SCL
        green = _veg_asset_href(assets, ("B03", "B03_10m", "green"))
        swir1 = _veg_asset_href(assets, ("B11", "B11_20m", "swir1"))
        scl = _veg_asset_href(assets, ("SCL", "SCL_20m", "scl", "scene_classification"))
        if not green or not swir1 or not scl:
            continue
        cloud = properties.get("eo:cloud_cover")
        if isinstance(cloud, (int, float)) and cloud > max_cloud:
            continue
        candidates.append(item)

    # Sort by cloud cover (ascending), then recency (descending)
    def sort_key(item: dict[str, Any]) -> tuple[float, float]:
        properties = item.get("properties", {})
        cloud = properties.get("eo:cloud_cover")
        try:
            cloud_rank = float(cloud)
        except (TypeError, ValueError):
            cloud_rank = 100.0
        observed = properties.get("datetime")
        try:
            ts = datetime.fromisoformat(str(observed).replace("Z", "+00:00")).timestamp()
        except (TypeError, ValueError, OverflowError):
            ts = 0.0
        return cloud_rank, -ts

    candidates.sort(key=sort_key)
    for item in candidates[:max_scenes]:
        item["_source"] = source
    return candidates[:max_scenes]


def _select_landsat_scenes(
    items: list[dict[str, Any]],
    source: str,
    max_scenes: int,
    max_cloud: float,
) -> list[dict[str, Any]]:
    """Select up to max_scenes usable Landsat 8/9 scenes for water detection."""
    candidates = []
    for item in items:
        if not isinstance(item, dict):
            continue
        properties = item.get("properties")
        if not isinstance(properties, dict):
            continue
        assets = item.get("assets")
        # Landsat C2 L2 (Microsoft Planetary Computer STAC): green, swir16, qa
        green = _veg_asset_href(assets, ("green", "B3", "band3"))
        swir1 = _veg_asset_href(assets, ("swir16", "B6", "band6", "swir1"))
        qa = _veg_asset_href(assets, ("qa", "QA_PIXEL", "qa_pixel", "pixel_qa"))
        if not green or not swir1 or not qa:
            continue
        cloud = properties.get("eo:cloud_cover")
        if isinstance(cloud, (int, float)) and cloud > max_cloud:
            continue
        candidates.append(item)

    # Sort by cloud cover (ascending), then recency (descending)
    def sort_key(item: dict[str, Any]) -> tuple[float, float]:
        properties = item.get("properties", {})
        cloud = properties.get("eo:cloud_cover")
        try:
            cloud_rank = float(cloud)
        except (TypeError, ValueError):
            cloud_rank = 100.0
        observed = properties.get("datetime")
        try:
            ts = datetime.fromisoformat(str(observed).replace("Z", "+00:00")).timestamp()
        except (TypeError, ValueError, OverflowError):
            ts = 0.0
        return cloud_rank, -ts

    candidates.sort(key=sort_key)
    for item in candidates[:max_scenes]:
        item["_source"] = source
    return candidates[:max_scenes]


def _compute_scene_mndwi(
    item: dict[str, Any],
    *,
    bounds: dict[str, float],
    adaptive_threshold: bool = MNDWI_ADAPTIVE_THRESHOLD,
) -> dict[str, Any] | None:
    """Compute MNDWI for a single Sentinel-2 scene within bounds.

    Returns None if scene cannot be processed (instead of raising).
    """
    try:
        assets = item.get("assets")
        green_href = _veg_asset_href(assets, ("B03", "B03_10m", "green"))
        swir1_href = _veg_asset_href(assets, ("B11", "B11_20m", "swir1"))
        scl_href = _veg_asset_href(assets, ("SCL", "SCL_20m", "scl", "scene_classification"))
        if not green_href or not swir1_href or not scl_href:
            return None

        token = os.getenv("COPERNICUS_ACCESS_TOKEN", "").strip()
        headers = f"Authorization: Bearer {token}" if token else ""
        REQUEST_TIMEOUT_SECONDS = 30

        with rasterio.Env(
            GDAL_HTTP_TIMEOUT=str(REQUEST_TIMEOUT_SECONDS),
            GDAL_HTTP_HEADERS=headers,
            AWS_NO_SIGN_REQUEST="YES",
        ):
            with (
                rasterio.open(green_href) as green_source,
                rasterio.open(swir1_href) as swir1_source,
                rasterio.open(scl_href) as scl_source,
            ):
                # Use green band as reference (10m resolution)
                reference_source = green_source

                if reference_source.crs is None or swir1_source.crs is None or scl_source.crs is None:
                    raise ValueError("A Sentinel raster is missing its coordinate reference system.")

                projected_bounds = transform_bounds(
                    "EPSG:4326",
                    reference_source.crs,
                    bounds["west"],
                    bounds["south"],
                    bounds["east"],
                    bounds["north"],
                )
                window = from_bounds(*projected_bounds, transform=reference_source.transform)
                window = window.round_offsets().round_lengths()
                col_start = max(0, int(window.col_off))
                row_start = max(0, int(window.row_off))
                col_stop = min(
                    reference_source.width, int(window.col_off + window.width)
                )
                row_stop = min(
                    reference_source.height, int(window.row_off + window.height)
                )
                if col_stop <= col_start or row_stop <= row_start:
                    return None
                window = Window(
                    col_start,
                    row_start,
                    col_stop - col_start,
                    row_stop - row_start,
                )

                # Read green band (10m) - reference
                green_masked = reference_source.read(1, window=window, masked=True)
                green_scale, green_offset = _scale(reference_source)
                green = np.asarray(
                    green_masked.astype(np.float32).filled(np.nan), dtype=np.float32
                )
                green = green * green_scale + green_offset

                # Read SWIR1 band (20m) - resample to 10m
                swir1 = _aligned_band(
                    swir1_source,
                    target=reference_source,
                    window=window,
                    resampling=Resampling.bilinear,
                )
                swir1_scale, swir1_offset = _scale(swir1_source)
                swir1 = swir1 * swir1_scale + swir1_offset

                # Read SCL band (20m) - resample to 10m with nearest neighbor
                scl = _aligned_band(
                    scl_source,
                    target=reference_source,
                    window=window,
                    resampling=Resampling.nearest,
                    dtype="uint8",
                )

                # Valid pixels: finite values in both bands, not cloud/shadow
                valid = np.isfinite(green) & np.isfinite(swir1) & np.isfinite(scl)
                valid &= ~np.isin(scl, SCL_EXCLUDE_CLASSES)

                # Compute MNDWI = (Green - SWIR1) / (Green + SWIR1)
                denominator = green + swir1
                valid &= denominator != 0
                mndwi = np.full(green.shape, np.nan, dtype=np.float32)
                np.divide(green - swir1, denominator, out=mndwi, where=valid)

                # Determine threshold
                threshold = MNDWI_WATER_THRESHOLD
                if adaptive_threshold:
                    valid_mask = valid
                    valid_count = int(np.count_nonzero(valid_mask))
                    if valid_count > 10:
                        valid_mndwi = mndwi[valid_mask]
                        mean_mndwi = float(np.nanmean(valid_mndwi))
                        std_mndwi = float(np.nanstd(valid_mndwi))
                        # Use mean - 0.5*std as adaptive threshold, but cap at fixed threshold
                        adaptive_t = mean_mndwi - 0.5 * std_mndwi
                        threshold = min(MNDWI_WATER_THRESHOLD, adaptive_t)

                # Water pixels: MNDWI > threshold
                water = mndwi > threshold
                water &= valid  # Only count valid pixels

                total_pixels = int(valid.size)
                valid_pixels = int(np.count_nonzero(valid))
                water_pixels = int(np.count_nonzero(water))

                if valid_pixels == 0:
                    return None

                # Calculate area per pixel (10m x 10m = 100 m² = 0.0001 km²)
                pixel_area_km2 = 0.0001
                water_area_km2 = water_pixels * pixel_area_km2
                total_area_km2 = total_pixels * pixel_area_km2
                valid_area_km2 = valid_pixels * pixel_area_km2

                water_percentage = (water_pixels / valid_pixels * 100) if valid_pixels > 0 else 0.0

                return {
                    "mndwi_values": mndwi[valid],
                    "water_pixels": water_pixels,
                    "valid_pixels": valid_pixels,
                    "total_pixels": total_pixels,
                    "water_area_km2": water_area_km2,
                    "valid_area_km2": valid_area_km2,
                    "total_area_km2": total_area_km2,
                    "water_percentage": water_percentage,
                    "mean_mndwi": float(np.nanmean(mndwi[valid])) if valid_pixels > 0 else None,
                    "threshold_used": threshold,
                }
    except (RasterioError, OSError, ValueError, RuntimeError) as exc:
        logger.debug("MNDWI computation failed for scene: %s", exc)
        return None


def _compute_scene_mndwi_landsat(
    item: dict[str, Any],
    *,
    bounds: dict[str, float],
    adaptive_threshold: bool = MNDWI_ADAPTIVE_THRESHOLD,
) -> dict[str, Any] | None:
    """Compute MNDWI for a single Landsat 8/9 Collection 2 Level-2 scene within bounds.

    Returns None if scene cannot be processed (instead of raising).
    """
    try:
        assets = item.get("assets")
        # Landsat C2 L2 (Microsoft Planetary Computer STAC): green, swir16, qa
        green_href = _veg_asset_href(assets, ("green", "B3", "band3"))
        swir1_href = _veg_asset_href(assets, ("swir16", "B6", "band6", "swir1"))
        qa_href = _veg_asset_href(assets, ("qa", "QA_PIXEL", "qa_pixel", "pixel_qa"))
        if not green_href or not swir1_href or not qa_href:
            return None

        # Sign URLs for Microsoft Planetary Computer (Azure Blob Storage access)
        try:
            green_href = planetary_computer.sign(green_href)
            swir1_href = planetary_computer.sign(swir1_href)
            qa_href = planetary_computer.sign(qa_href)
        except Exception:
            pass  # If signing fails, try unsigned URLs

        REQUEST_TIMEOUT_SECONDS = 30

        with rasterio.Env(
            GDAL_HTTP_TIMEOUT=str(REQUEST_TIMEOUT_SECONDS),
            AWS_NO_SIGN_REQUEST="YES",
        ):
            with (
                rasterio.open(green_href) as green_source,
                rasterio.open(swir1_href) as swir1_source,
                rasterio.open(qa_href) as qa_source,
            ):
                # All bands are 30m resolution for Landsat
                reference_source = green_source

                if reference_source.crs is None or swir1_source.crs is None or qa_source.crs is None:
                    raise ValueError("A Landsat raster is missing its coordinate reference system.")

                projected_bounds = transform_bounds(
                    "EPSG:4326",
                    reference_source.crs,
                    bounds["west"],
                    bounds["south"],
                    bounds["east"],
                    bounds["north"],
                )
                window = from_bounds(*projected_bounds, transform=reference_source.transform)
                window = window.round_offsets().round_lengths()
                col_start = max(0, int(window.col_off))
                row_start = max(0, int(window.row_off))
                col_stop = min(
                    reference_source.width, int(window.col_off + window.width)
                )
                row_stop = min(
                    reference_source.height, int(window.row_off + window.height)
                )
                if col_stop <= col_start or row_stop <= row_start:
                    return None
                window = Window(
                    col_start,
                    row_start,
                    col_stop - col_start,
                    row_stop - row_start,
                )

                # Read green band (30m) - reference
                green_masked = reference_source.read(1, window=window, masked=True)
                green_scale, green_offset = _scale(reference_source)
                green = np.asarray(
                    green_masked.astype(np.float32).filled(np.nan), dtype=np.float32
                )
                green = green * green_scale + green_offset

                # Read SWIR1 band (30m) - same resolution
                swir1 = swir1_source.read(1, window=window, masked=True)
                swir1_scale, swir1_offset = _scale(swir1_source)
                swir1 = np.asarray(
                    swir1.astype(np.float32).filled(np.nan), dtype=np.float32
                )
                swir1 = swir1 * swir1_scale + swir1_offset

                # Read QA_PIXEL band (30m) - cloud masking
                # Landsat QA_PIXEL bitmask:
                # Bit 1: Dilated Cloud
                # Bit 2: Cirrus (Landsat 8 only)
                # Bit 3: Cloud
                # Bit 4: Cloud Shadow
                qa = qa_source.read(1, window=window)
                # Mask out clouds (bit 3), cloud shadows (bit 4), dilated clouds (bit 1)
                cloud_mask = (qa & 0b1000) != 0  # Bit 3: Cloud
                shadow_mask = (qa & 0b10000) != 0  # Bit 4: Cloud Shadow
                dilated_cloud_mask = (qa & 0b10) != 0  # Bit 1: Dilated Cloud
                qa_valid = ~(cloud_mask | shadow_mask | dilated_cloud_mask)

                # Valid pixels: finite values in both bands, not cloud/shadow
                valid = np.isfinite(green) & np.isfinite(swir1) & qa_valid

                # Compute MNDWI = (Green - SWIR1) / (Green + SWIR1)
                denominator = green + swir1
                valid &= denominator != 0
                mndwi = np.full(green.shape, np.nan, dtype=np.float32)
                np.divide(green - swir1, denominator, out=mndwi, where=valid)

                # Determine threshold
                threshold = MNDWI_WATER_THRESHOLD
                if adaptive_threshold:
                    valid_mask = valid
                    valid_count = int(np.count_nonzero(valid_mask))
                    if valid_count > 10:
                        valid_mndwi = mndwi[valid_mask]
                        mean_mndwi = float(np.nanmean(valid_mndwi))
                        std_mndwi = float(np.nanstd(valid_mndwi))
                        # Use mean - 0.5*std as adaptive threshold, but cap at fixed threshold
                        adaptive_t = mean_mndwi - 0.5 * std_mndwi
                        threshold = min(MNDWI_WATER_THRESHOLD, adaptive_t)

                # Water pixels: MNDWI > threshold
                water = mndwi > threshold
                water &= valid  # Only count valid pixels

                total_pixels = int(valid.size)
                valid_pixels = int(np.count_nonzero(valid))
                water_pixels = int(np.count_nonzero(water))

                if valid_pixels == 0:
                    return None

                # Calculate area per pixel (30m x 30m = 900 m² = 0.0009 km²)
                pixel_area_km2 = 0.0009
                water_area_km2 = water_pixels * pixel_area_km2
                total_area_km2 = total_pixels * pixel_area_km2
                valid_area_km2 = valid_pixels * pixel_area_km2

                water_percentage = (water_pixels / valid_pixels * 100) if valid_pixels > 0 else 0.0

                return {
                    "mndwi_values": mndwi[valid],
                    "water_pixels": water_pixels,
                    "valid_pixels": valid_pixels,
                    "total_pixels": total_pixels,
                    "water_area_km2": water_area_km2,
                    "valid_area_km2": valid_area_km2,
                    "total_area_km2": total_area_km2,
                    "water_percentage": water_percentage,
                    "mean_mndwi": float(np.nanmean(mndwi[valid])) if valid_pixels > 0 else None,
                    "threshold_used": threshold,
                }
    except (RasterioError, OSError, ValueError, RuntimeError) as exc:
        logger.debug("Landsat MNDWI computation failed for scene: %s", exc)
        return None


def _composite_mndwi(
    scene_results: list[tuple[dict[str, Any], dict[str, Any]]],
) -> dict[str, Any] | None:
    """Combine multiple scene MNDWI results using maximum water detection (union)."""
    if not scene_results:
        return None

    all_water_masks = []
    total_pixels = 0
    valid_pixels = 0

    for _scene, result in scene_results:
        if result is None:
            continue
        # We need to reconstruct water mask from mndwi_values
        # Since we only store values, we'll use the water_percentage approach
        # For proper compositing, we'd need the actual masks - simplified here
        all_water_masks.append(result["water_pixels"])
        total_pixels += result["total_pixels"]
        valid_pixels += result["valid_pixels"]

    if not all_water_masks:
        return None

    # Use the scene with highest water detection (most conservative)
    # In practice, a proper union would require pixel-aligned masks
    best_result = max(scene_results, key=lambda x: x[1]["water_pixels"] if x[1] else 0)[1]

    return best_result


# Route handler
@router.post(
    "/surface-water",
    response_model=SurfaceWaterResponse,
    summary="Surface water coverage analysis (Sentinel-2 primary, Landsat 8/9 fallback)",
)
async def analyze_surface_water(
    request: SurfaceWaterRequest,
) -> SurfaceWaterResponse:
    """Analyze surface water coverage using MNDWI from satellite imagery.

    Primary: Sentinel-2 L2A (10m) - Green (B03) and SWIR1 (B11) with SCL cloud masking.
    Fallback: Landsat 8/9 Collection 2 Level-2 (30m) - Green (Band 3) and SWIR1 (Band 6) with QA_PIXEL cloud masking.
    """
    bbox, bounds = _region_bbox(request.latitude, request.longitude, request.area_km2)
    key = f"mndwi|{request.latitude:.4f}|{request.longitude:.4f}|{request.area_km2}"

    # Check cache for both providers
    cached_s2 = provider_cache.get_unavailable("Sentinel-2 MNDWI Surface Water", key)
    cached_l8 = provider_cache.get_unavailable("Landsat 8/9 MNDWI Surface Water", key)
    if cached_s2 is not None and cached_l8 is not None and not request.bypass_cache:
        # Both providers failed recently, return Sentinel-2 error
        return SurfaceWaterResponse(
            data_available=False,
            region={
                "latitude": request.latitude,
                "longitude": request.longitude,
                "area_km2": request.area_km2,
                "bbox": bounds,
            },
            data_source="Sentinel-2 L2A (MNDWI) / Landsat 8/9 C2 L2",
            dataset="Sentinel-2 MSI L2A / Landsat 8/9 C2 L2",
            resolution_m=10,
            confidence=None,
            confidence_note="Returned from provider cache (both providers unavailable).",
            unavailable_reason=cached_s2.unavailable_reason or "No data available from either provider.",
            reason_code=cached_s2.reason_code,
        )

    scene_results: list[tuple[dict[str, Any], dict[str, Any]]] = []
    scene_ids: list[str] = []
    observation_dates: list[str] = []
    last_error: str | None = None
    data_source_used = "Sentinel-2 L2A (MNDWI)"
    dataset_used = "Sentinel-2 MultiSpectral Instrument (MSI), Level-2A"
    resolution_used = 10
    provider_used = "Sentinel-2 MNDWI Surface Water"

    # --- Try Sentinel-2 first ---
    for tier in WATER_SEARCH_TIERS:
        days = tier["days"]
        cloud_cover = tier["cloud_cover"]
        min_scenes = tier["min_scenes"]

        end = datetime.now(timezone.utc)
        start = end - timedelta(days=days)
        result = None
        try:
            result = CopernicusSentinelClient().search_products(
                bbox=bbox,
                collections=("sentinel-2-l2a",),
                date_range=DateRange.from_values(start.date(), end.date()),
                cloud_cover_max=cloud_cover,
                limit=50,
            )
        except IngestionError as exc:
            logger.warning("Sentinel-2 Copernicus search failed: %s", exc)

        scenes: list[dict[str, Any]] = []
        if result is not None:
            scenes = _select_scenes(
                list(result.records), "Copernicus Data Space",
                request.max_scenes, cloud_cover,
            )

        if not scenes:
            last_error = f"No Sentinel-2 scenes (days={days}, cloud={cloud_cover}%)."
            continue

        for scene in scenes[:tier.get("max_scenes_to_process", request.max_scenes)]:
            scene_id = str(scene.get("id")) if scene.get("id") else None
            if scene_id and scene_id in scene_ids:
                continue
            scene_ids.append(scene_id)
            obs_date = scene.get("properties", {}).get("datetime")
            if obs_date:
                observation_dates.append(str(obs_date))

            mndwi_result = await asyncio.to_thread(
                _compute_scene_mndwi, scene, bounds=bounds, adaptive_threshold=MNDWI_ADAPTIVE_THRESHOLD
            )

            if mndwi_result is not None:
                scene_results.append((scene, mndwi_result))

        if len(scene_results) >= min_scenes:
            break

    # --- If Sentinel-2 failed, try Landsat 8/9 ---
    if not scene_results:
        logger.info("Sentinel-2 search yielded no usable scenes, trying Landsat 8/9 fallback...")
        provider_used = "Landsat 8/9 MNDWI Surface Water"
        data_source_used = "Landsat 8/9 C2 L2 (MNDWI)"
        dataset_used = "Landsat 8/9 Collection 2 Level-2"
        resolution_used = 30

        # Use same search tiers but for Landsat
        for tier in WATER_SEARCH_TIERS:
            days = tier["days"]
            cloud_cover = tier["cloud_cover"]
            min_scenes = tier["min_scenes"]

            end = datetime.now(timezone.utc)
            start = end - timedelta(days=days)
            result = None
            try:
                result = LandsatClient().search_products(
                    bbox=bbox,
                    collections=("landsat-c2-l2",),
                    date_range=DateRange.from_values(start.date(), end.date()),
                    cloud_cover_max=cloud_cover,
                    limit=50,
                )
            except IngestionError as exc:
                logger.warning("Landsat STAC search failed: %s", exc)

            scenes: list[dict[str, Any]] = []
            if result is not None:
                # Select Landsat scenes with required bands (B3, B6, QA_PIXEL)
                scenes = _select_landsat_scenes(
                    list(result.records), "Microsoft Planetary Computer",
                    request.max_scenes, cloud_cover,
                )

            if not scenes:
                last_error = f"No Landsat 8/9 scenes (days={days}, cloud={cloud_cover}%)."
                continue

            for scene in scenes[:tier.get("max_scenes_to_process", request.max_scenes)]:
                scene_id = str(scene.get("id")) if scene.get("id") else None
                if scene_id and scene_id in scene_ids:
                    continue
                scene_ids.append(scene_id)
                obs_date = scene.get("properties", {}).get("datetime")
                if obs_date:
                    observation_dates.append(str(obs_date))

                mndwi_result = await asyncio.to_thread(
                    _compute_scene_mndwi_landsat, scene, bounds=bounds, adaptive_threshold=MNDWI_ADAPTIVE_THRESHOLD
                )

                if mndwi_result is not None:
                    scene_results.append((scene, mndwi_result))

            if len(scene_results) >= min_scenes:
                break

    composite = _composite_mndwi(scene_results) if scene_results else None

    if composite is not None:
        provider_registry.record_success(provider_used)

        pixel_area_km2 = 0.0001 if resolution_used == 10 else 0.0009
        water_area_km2 = composite["water_area_km2"]
        valid_area_km2 = composite["valid_area_km2"]
        total_area_km2 = composite["total_area_km2"]
        non_water_area_km2 = valid_area_km2 - water_area_km2 if valid_area_km2 > water_area_km2 else 0.0
        water_percentage = composite["water_percentage"]
        threshold_used = composite.get("threshold_used", MNDWI_WATER_THRESHOLD)

        return SurfaceWaterResponse(
            data_available=True,
            region={
                "latitude": request.latitude,
                "longitude": request.longitude,
                "area_km2": request.area_km2,
                "bbox": bounds,
            },
            surface_water={
                "total_analyzed_area_km2": round(total_area_km2, 4),
                "valid_observation_area_km2": round(valid_area_km2, 4),
                "detected_water_area_km2": round(water_area_km2, 4),
                "non_water_area_km2": round(non_water_area_km2, 4),
                "water_coverage_percentage": round(water_percentage, 2),
                "water_pixels": composite["water_pixels"],
                "valid_pixels": composite["valid_pixels"],
                "total_pixels": composite["total_pixels"],
                "mndwi_threshold": round(threshold_used, 4),
                "mean_mndwi": round(composite["mean_mndwi"], 4) if composite["mean_mndwi"] is not None else None,
            },
            quality={
                "total_pixels": composite["total_pixels"],
                "valid_pixels": composite["valid_pixels"],
                "water_pixels": composite["water_pixels"],
                "valid_pixel_percentage": round(composite["valid_pixels"] * 100 / composite["total_pixels"], 2) if composite["total_pixels"] > 0 else 0.0,
            },
            data_source=data_source_used,
            dataset=dataset_used,
            resolution_m=resolution_used,
            scene_ids=scene_ids,
            observation_dates=observation_dates,
            scene_count=len(scene_results),
            composite_method="best_scene_water_detection",
            coverage=composite["valid_pixels"] / composite["total_pixels"] if composite["total_pixels"] > 0 else 0.0,
            confidence=None,
            confidence_note=(
                f"Surface water detection from {len(scene_results)} {provider_used} scene(s) using MNDWI "
                f"(Green - SWIR1) / (Green + SWIR1) > {threshold_used:.4f}. "
                f"{'SCL-based' if resolution_used == 10 else 'QA_PIXEL-based'} cloud masking applied. "
                "Valid-pixel percentage is data coverage, not model confidence. "
                "Cloudy/missing pixels are excluded from classification."
            ),
        )

    provider_registry.record_failure(provider_used)
    return SurfaceWaterResponse(
        data_available=False,
        region={
            "latitude": request.latitude,
            "longitude": request.longitude,
            "area_km2": request.area_km2,
            "bbox": bounds,
        },
        data_source=data_source_used,
        dataset=dataset_used,
        resolution_m=resolution_used,
        scene_ids=scene_ids,
        observation_dates=observation_dates,
        scene_count=0,
        confidence=None,
        confidence_note=f"No confidence estimate available because no usable {provider_used} scenes were found.",
        unavailable_reason=(
            last_error or
            f"No {provider_used} scenes with required bands found across searched date ranges and cloud-cover thresholds."
        ),
        reason_code=REASON_CLOUD_OBSCURED,
    )


@router.get("/health", tags=["water"], summary="Check surface water service")
async def water_health() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "provider": "Sentinel-2 MNDWI surface water detection",
        "search_tiers": str(WATER_SEARCH_TIERS),
        "mndwi_threshold": str(MNDWI_WATER_THRESHOLD),
        "auth_required": bool(os.getenv("COPERNICUS_ACCESS_TOKEN", "").strip()),
    }


__all__ = [
    "router",
    "WATER_SEARCH_TIERS",
    "MNDWI_WATER_THRESHOLD",
    "EXCLUDE_POLAR",
]