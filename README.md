# PANCHTATVA — Earth GeoIntelligence

[![PANCHTATVA](https://img.shields.io/badge/PANCHTATVA-Earth%20GeoIntelligence-7de3ff?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMCAzMCI+PGNpcmNsZSBjeD0iMTUiIGN5PSIxNSIgcj0iMTQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzdkZTNmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTE1IDMgTDE1IDE1IiBzdHJva2U9IiM3ZGUzZmYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik0xNSAxNSBMMTUgMjciIHN0cm9rZT0iIzdkZTNmZiIgc3Ryb2tlLXdpZHRoPSIyIi8+PHBhdGggZD0iTTMgMTUgTDI3IDE1IiBzdHJva2U9IiM3ZGUzZmYiIHN0cm9rZS13aWR0aD0iMiIvPjwvc3ZnPg==)](https://github.com/SiddharthPandey89/Minor-Project)

> **Five Elements. One Planet. Infinite Insights.**

PANCHTATVA (Sanskrit: पञ्चतत्व, "Five Elements") is a comprehensive Earth GeoIntelligence platform providing real-time environmental monitoring across five elemental modules: **EARTH** 🌍, **AIR** 🌬️, **WATER** 💧, **FIRE** 🔥, **SKY** ☁️.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Project Vision](#2-project-vision)
3. [Features](#3-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Data Sources and APIs](#6-data-sources-and-apis)
7. [Project Folder Structure](#7-project-folder-structure)
8. [Installation and Local Setup](#8-installation-and-local-setup)
9. [Environment Variables](#9-environment-variables)
10. [API Documentation](#10-api-documentation)
11. [Data Processing Methodology](#11-data-processing-methodology)
12. [Report Generation](#12-report-generation)
13. [Deployment Guide](#13-deployment-guide)
14. [Testing and Verification](#14-testing-and-verification)
15. [Limitations and Known Issues](#15-limitations-and-known-issues)
16. [Security](#16-security)
17. [Future Scope](#17-future-scope)
18. [Contributing](#18-contributing)
19. [License](#19-license)
20. [Acknowledgements](#20-acknowledgements)

---

## 1. Project Overview

### Project Introduction

PANCHTATVA is a full-stack geospatial intelligence platform that aggregates, processes, and visualizes environmental data from multiple satellite and ground-based sources. It provides a unified interface for exploring any location on Earth through the lens of five fundamental natural elements.

### Problem Statement

Environmental data is fragmented across dozens of APIs, satellites, and data portals. Researchers, planners, and decision-makers need a single platform that:
- Combines data from NASA, ESA, Copernicus, Open-Meteo, and other providers
- Presents information in context with proper provenance and limitations
- Generates professional reports for documentation and sharing
- Works globally without requiring proprietary software

### Project Objectives

- **Unified Access**: Single interface for multi-source environmental data
- **Data Integrity**: No fabricated values; clear distinction between modelled, satellite-derived, and observed data
- **Professional Output**: PDF/DOCX reports with proper formatting and citations
- **Global Coverage**: Work for any coordinate on Earth
- **Open Architecture**: Modular, extensible, deployable on free-tier cloud services

### Key Capabilities

| Capability | Description |
|------------|-------------|
| 🌍 **EARTH Module** | Soil, vegetation (NDVI), elevation, land cover analysis |
| 🌬️ **AIR Module** | Air quality (AQI, PM2.5, PM10, CO, NO₂, SO₂, O₃), weather |
| 💧 **WATER Module** | Precipitation (historical/forecast), surface water (MNDWI), water bodies (OSM) |
| 🔥 **FIRE Module** | Environmental fire risk assessment, active fires (NASA FIRMS), fire weather indices (FWI) |
| ☁️ **SKY Module** | UV index, cloud cover, weather conditions, 7-day forecast |
| 📊 **Reports** | Combined 5-element reports with preview, PDF export, editable DOCX export |

### Intended Users and Use Cases

- **Environmental Researchers**: Quick multi-source data assessment for study sites
- **Urban Planners**: Baseline environmental conditions for development projects
- **Disaster Management**: Fire risk, air quality, and precipitation monitoring
- **Educators/Students**: Interactive Earth science exploration
- **Consultants**: Professional environmental reports for clients

---

## 2. Project Vision

### Five Elements Philosophy

PANCHTATVA draws from the ancient concept of *Pancha Mahabhuta* (Five Great Elements) that constitute all matter:

```
┌─────────────────────────────────────────────────────────────┐
│                    PANCHTATVA ECOSYSTEM                     │
├─────────────┬─────────────┬─────────────┬─────────────┬─────┤
│   🌍 EARTH  │   🌬️ AIR    │   💧 WATER  │   🔥 FIRE   │ ☁️  │
│   Solid     │   Gas       │   Liquid    │   Energy    │ Space│
│  Lithosphere│  Atmosphere │ Hydrosphere │  Biosphere  │Sky  │
└─────────────┴─────────────┴─────────────┴─────────────┴─────┘
```

Each module operates independently but shares a common data foundation. The platform recognizes that environmental systems are interconnected — soil moisture affects fire risk, precipitation affects air quality, vegetation affects water retention.

### Module Roles

| Module | Element | Primary Focus | Key Data Sources |
|--------|---------|---------------|------------------|
| **EARTH** | Prithvi | Land surface, subsurface | Sentinel-2, USGS 3DEP, ISRIC SoilGrids, ESA WorldCover |
| **AIR** | Vayu | Atmospheric composition | Open-Meteo, CAMS, WeatherAPI |
| **WATER** | Jal | Hydrological cycle | Open-Meteo, Sentinel-2 (MNDWI), OSM Overpass |
| **FIRE** | Agni | Fire risk & detection | NASA FIRMS, Open-Meteo (FWI), Environmental model |
| **SKY** | Akash | Weather & space environment | Open-Meteo, UV index models |

### Integration Philosophy

- **Shared Context**: All modules receive the same location selection
- **Consistent Provenance**: Every data point includes provider, timestamp, data type
- **Honest Limitations**: Missing data explicitly marked, never fabricated
- **Unified Reports**: Single document spanning all five elements

---

## 3. Features

### 🌍 EARTH Module

**Location Selection & Mapping**
- Interactive Leaflet map with satellite/street layer toggle
- Search by place name (Nominatim/OpenStreetMap)
- Click-to-select coordinates with precision display
- Region labeling and coordinate export

**Soil Analysis**
- Properties: moisture, temperature, texture, organic carbon, pH, salinity, cation exchange capacity
- Soil classification (WRB/USDA)
- Depth profiles (standard depths: 0-5cm, 5-15cm, 15-30cm, 30-60cm, 60-100cm, 100-200cm)
- Data source: ISRIC SoilGrids 2.0 / OpenLandMap (modelled predictions, not field measurements)

**Vegetation / NDVI Analysis**
- Mean, minimum, maximum NDVI with coverage percentage
- Density classification (Barren/Sparse/Moderate/Dense/Very Dense)
- Valid pixel percentage (data coverage indicator, not model confidence)
- Scene metadata: Sentinel-2 L2A, scene ID, observation date, cloud masking

**Elevation & Terrain**
- Elevation profile with slope, aspect, roughness, hillshade
- USGS 3DEP EPQS point query service
- Data availability flag with reason when unavailable

**Land Cover Classification**
- ESA WorldCover 2021 v100 (10m resolution)
- Dominant class with area percentage breakdown
- Derived from Sentinel-1 and Sentinel-2

**Weather Integration**
- Current conditions from Open-Meteo (ECMWF IFS / DWD ICON)
- Temperature, humidity, pressure, wind, precipitation, cloud cover

### 🌬️ AIR Module

**Air Quality Index (AQI)**
- US EPA standard calculation from PM2.5/PM10
- Category: Good → Hazardous with color coding
- Health advisory text per category

**Pollutant Concentrations**
- PM2.5, PM10, CO, NO₂, SO₂, O₃ (µg/m³)
- Modelled forecast data from CAMS (Copernicus Atmosphere Monitoring Service)
- Not ground-station measurements — explicitly labelled

**Atmospheric Conditions**
- Temperature, humidity, pressure, wind speed/direction
- 7-day forecast with hourly granularity
- Weather codes with descriptions

**Data Types**
- `modelled_forecast`: CAMS model output
- `observed`: Ground station (when available via WeatherAPI)

### 💧 WATER Module

**Precipitation**
- Historical: ERA5 reanalysis (Open-Meteo Archive)
- Forecast: ECMWF IFS model (7-day)
- Daily totals, rainy day count, average daily
- Units: mm (precipitation), mm (daily)

**Surface Water Detection (MNDWI)**
- Modified Normalized Difference Water Index: (Green - SWIR1) / (Green + SWIR1)
- Sentinel-2 L2A imagery, cloud masking applied
- Coverage percentage, total area, water area, mean MNDWI
- Valid pixels only; cloudy/missing pixels excluded
- Not real-time water presence — snapshot from latest available scene

**Water Bodies (OSM)**
- Lakes, rivers, reservoirs from OpenStreetMap Overpass API
- Feature count, named count, closest distance, search radius
- GeoJSON features with properties (name, type, area)
- Data may be incomplete or outdated; not current water presence

### 🔥 FIRE Module

**Environmental Fire Risk Assessment (Modelled)**
- Multi-factor index: Temperature (30), Humidity (25), Wind (15), Precipitation (10), Air Quality (10), Vegetation/NDVI (15), Land Cover (10), Historical Fires (15 when available)
- Normalized to 0-100 based on **available factors only**
- Risk levels: Low (<30) → Moderate (30-49) → High (50-69) → Very High (≥70)
- Completeness indicator: Complete (≥6 factors) / Partial (3-5) / Insufficient (<3)
- Top risk-increasing and risk-reducing factors identified
- **Not a fire prediction or warning system** — environmental assessment only

**Active Fire Detection (NASA FIRMS)**
- Near Real-Time (NRT): VIIRS NOAA-20, VIIRS Suomi-NPP, MODIS Aqua/Terra
- Archive: VIIRS_NOAA20_SP, VIIRS_SNPP_SP, MODIS_SP (historical)
- Configurable area (default 100 km²) and period (1-5 days NRT, up to 10 years archive)
- Detections enhanced with: distance from center, proximity breakdown (5/10/25/50 km), inside/outside region flag
- Day-wise aggregation: detection count, max/avg FRP, satellites, confidence
- **Detection ≠ confirmed ground fire**; positional accuracy ~375m (VIIRS) to 1km (MODIS)

**Fire History**
- Chunked retrieval (5-day blocks per API limit)
- Monthly and yearly aggregation
- Combined archive + recent NRT (last 10 days)
- Deduplicated by detection timestamp

**Burned Area (Scene Metadata Only)**
- MODIS MCD64A1 Collection 6.1 via Microsoft Planetary Computer STAC
- Scene count, monthly scene availability, burn dates
- **Cannot calculate burned hectares from metadata alone** — requires GeoTIFF raster analysis
- Explicit disclaimer: "Values are not estimated"

**Fire Weather Indices (Canadian FWI System)**
- FFMC (Fine Fuel Moisture Code), DMC (Duff Moisture Code), DC (Drought Code)
- ISI (Initial Spread Index), BUI (Buildup Index), FWI (Fire Weather Index)
- Hourly forecast (24h) and daily summary (7 days) with dryness index
- Simplified calculations using current weather; full FWI requires daily noon observations and overwintering

### ☁️ SKY Module

**Current Conditions**
- Temperature, humidity, pressure, wind, cloud cover, precipitation
- Dew point, visibility, weather code descriptions
- UV index with protection guidance (when available)

**Forecast**
- 7-day daily summary: temp max/min, humidity, wind, precipitation, dryness index
- Hourly forecast (24h) with fire-relevant parameters
- Data from Open-Meteo (ECMWF IFS / DWD ICON models)

### 📊 Reports Module

**Combined Five-Element Report**
- Assembles data from all available modules
- Data availability table (5 elements with status: Available/Partial/Unavailable)
- Professional formatting with PANCHTATVA branding

**Report Preview**
- JSON structure preview in monospace font
- Expandable/collapsible panel
- Generation timestamp and element count

**PDF Export**
- Generated via `pdfkit` server-side
- Styled tables, sections, headers, provenance metadata
- Filename: `PANCHTATVA_{Location}_Environmental_Report_{YYYY-MM-DD}.pdf`

**DOCX Export**
- Generated via `docx` library server-side
- Editable document with professional formatting
- Same content as PDF, fully editable in Word/LibreOffice
- Filename: `PANCHTATVA_{Location}_Environmental_Report_{YYYY-MM-DD}.docx`

**Data Handling**
- Unavailable indicators: marked "N/A" / "उपलब्ध नहीं" (HI)
- Modelled vs. observed distinction preserved
- Provenance: provider, scene ID, observation date, retrieved timestamp
- Limitations section auto-generated per report

---

## 4. Technology Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.2 | UI framework |
| Vite | 6.4 | Build tool, dev server |
| Leaflet | 1.9 | Interactive maps |
| Lucide React | 0.4 | Icons |
| CSS Variables | — | Design system (dark/glass theme) |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 20 | Runtime |
| Express | 5.0 | Web framework |
| pdfkit | 0.21 | PDF generation |
| docx | 9.16 | DOCX generation |
| dotenv | 18.0 | Environment config |

### ML Service (Python)
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.12 | Runtime |
| FastAPI | 0.115 | API framework |
| Uvicorn | 0.30 | ASGI server |
| NumPy | 1.26 | Numerical computing |
| Rasterio | 1.3 | Raster processing |
| GeoPandas | 1.2 | Vector geospatial |
| PySTAC Client | 0.9 | STAC API client |
| Planetary Computer | 1.0 | Microsoft PC SDK |
| StackSTAC | 0.5 | STAC to xarray |
| SciPy | 1.13 | Scientific computing |
| scikit-learn | 1.5 | Machine learning |

### External APIs & Data Providers
| Provider | Data Type | Access |
|----------|-----------|--------|
| Open-Meteo | Weather, forecast, air quality (CAMS) | Free, no key |
| NASA FIRMS | Active fires, fire history | MAP_KEY required |
| Copernicus / Sentinel | Satellite imagery (Sentinel-2) | Access token required |
| USGS 3DEP | Elevation (EPQS) | Free, no key |
| ISRIC SoilGrids | Soil properties | Free, no key |
| ESA WorldCover | Land cover | Free, no key |
| OpenStreetMap / Overpass | Water bodies, places | Free, rate-limited |
| OpenTopography | High-res elevation | API key required |
| WeatherAPI / OpenWeatherMap | Fallback weather | API keys optional |

### Design System
- **Colors**: Navy (#07111e), Panel (#0c1a2b), Cyan (#7de3ff), Purple (#bca5ff), Danger (#ff9da9), Success (#71e8a8)
- **Typography**: Manrope (UI), DM Mono (data)
- **Theme**: Dark glassmorphism with element-specific accents
- **Responsive**: 320px mobile → 1440px desktop

---

## 5. System Architecture

```mermaid
flowchart TB
    subgraph Client["👤 User Client"]
        Browser["Web Browser\n(React + Vite SPA)"]
    end

    subgraph Frontend["🌐 Frontend - Netlify Static Site"]
        ReactApp["React 18 + Vite\nPort: 5174 (dev)"]
        Components["Components:\n- 5 Module Pages\n- ReportGenerator\n- AIChat\n- ElementSidebar"]
        State["Zustand Store\n(Shared App State)"]
        Services["API Services:\n- aiService.js\n- analysisService.js"]
    end

    subgraph Backend["⚙️ Backend - Render Node.js Service"]
        ExpressApp["Express 5\nPort: 5000"]
        Routes["API Routes:\n/api/earth, /api/air, /api/water\n/api/fire, /api/sky, /api/report"]
        Controllers["Controllers:\n- report.controller.js"]
        Services_B["Services:\n- report.service.js\n- fire.service.js\n- habitability.service.js"]
        Config["Config: env.js\nCORS, Health Checks"]
    end

    subgraph MLService["🧠 ML Service - Render Python/FastAPI"]
        FastAPI["FastAPI\nPort: 8000"]
        Routers["API Routers:\n- soil, vegetation, elevation\n- water, water_bodies\n- habitability, landcover"]
        Providers["Data Providers:\n- ElevationIndicatorProvider\n- Raster/Vector Processing"]
        External["External APIs:\n- Planetary Computer STAC\n- OpenTopography\n- Copernicus"]
    end

    subgraph ExtProviders["🌍 External Data Providers"]
        OpenMeteo["Open-Meteo\nWeather, CAMS AQI, ERA5"]
        NASA_FIRMS["NASA FIRMS\nVIIRS/MODIS Fire Data"]
        Copernicus["Copernicus Data Space\nSentinel-1/2"]
        USGS["USGS 3DEP\nElevation"]
        ISRIC["ISRIC SoilGrids\nSoil Properties"]
        ESA["ESA WorldCover\nLand Cover"]
        OSM["OpenStreetMap\nOverpass API"]
        OpenTopo["OpenTopography\nHigh-res DEM"]
    end

    Browser --> ReactApp
    ReactApp --> Components
    Components --> State
    Components --> Services
    Services -->|HTTPS| ExpressApp
    ExpressApp --> Routes
    Routes --> Controllers
    Controllers --> Services_B
    Services_B -->|HTTP| FastAPI
    Services_B -->|HTTP| OpenMeteo
    Services_B -->|HTTPS| NASA_FIRMS
    FastAPI --> Routers
    Routers --> Providers
    Providers --> External
    External --> Copernicus
    Providers --> USGS
    Providers --> ISRIC
    Providers --> ESA
    Providers --> OSM
    Providers --> OpenTopo

    classDef frontend fill:#1a2a3a,stroke:#7de3ff,stroke-width:2px,color:#e9f2fb
    classDef backend fill:#1a2a3a,stroke:#bca5ff,stroke-width:2px,color:#e9f2fb
    classDef ml fill:#1a2a3a,stroke:#71e8a8,stroke-width:2px,color:#e9f2fb
    classDef ext fill:#1a2a3a,stroke:#ffc864,stroke-width:2px,color:#e9f2fb
    classDef client fill:#0a1a2a,stroke:#7de3ff,stroke-width:2px,color:#e9f2fb

    class Browser client
    class ReactApp,Components,State,Services frontend
    class ExpressApp,Routes,Controllers,Services_B,Config backend
    class FastAPI,Routers,Providers,External ml
    class OpenMeteo,NASA_FIRMS,Copernicus,USGS,ISRIC,ESA,OSM,OpenTopo ext
```

### Data Flow for Five Modules

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant M as ML Service
    participant E as External APIs

    U->>F: Select location (lat, lon)
    F->>B: POST /api/analysis/run
    B->>M: Request indicators (soil, veg, elevation, etc.)
    M->>E: Fetch satellite/raster data
    E-->>M: Raw data
    M-->>B: Processed indicators
    B->>E: Weather, FIRMS, OSM
    E-->>B: External data
    B-->>F: Aggregated module data
    F->>U: Render 5 module dashboards
    
    U->>F: Request Report
    F->>B: POST /api/report/pdf|docx|preview
    B->>B: Assemble combined report
    B-->>F: Binary PDF / DOCX / JSON
    F->>U: Download / Preview
```

---

## 6. Data Sources and APIs

| Provider | Data Supplied | Module(s) | Auth Required | Key Limitations |
|----------|---------------|-----------|---------------|-----------------|
| **Open-Meteo** | Weather (current/forecast), CAMS air quality, ERA5 historical precipitation | EARTH, AIR, WATER, SKY, FIRE | No (IP rate limit: 10k/day) | Modelled forecast, not observations; CAMS is model output |
| **NASA FIRMS** | Active fires (NRT), fire history (archive), burned area metadata | FIRE | Yes (MAP_KEY) | 1000 req/day free tier; detection ≠ confirmed fire; ~375m-1km accuracy |
| **Copernicus / Sentinel** | Sentinel-2 L2A imagery (NDVI, MNDWI), Sentinel-1 | EARTH, WATER | Yes (Access Token) | Token expires; quota limits; cloud cover affects availability |
| **USGS 3DEP EPQS** | Point elevation queries | EARTH | No | Single point only; not full DEM |
| **ISRIC SoilGrids / OpenLandMap** | Soil properties (modelled) | EARTH | No | Modelled predictions at standard depths; not field measurements |
| **ESA WorldCover 2021** | Land cover classification (10m) | EARTH | No | 2021 vintage; 10 classes |
| **OpenStreetMap / Overpass** | Water bodies, place search, admin boundaries | WATER, EARTH | No (rate limited) | Community data; may be incomplete/outdated |
| **OpenTopography** | High-res DEM (SRTM, ALOS, etc.) | EARTH | Yes (API Key) | Quota limits; requires registration |
| **Microsoft Planetary Computer** | MODIS MCD64A1 burned area scenes (STAC) | FIRE | No (public STAC) | Scene metadata only; raster analysis needed for hectares |
| **WeatherAPI** | Fallback weather/air quality | AIR, SKY | Yes (API Key) | Free tier: 1M calls/month |
| **OpenWeatherMap** | Fallback weather/air quality | AIR, SKY | Yes (API Key) | Free tier: 1000 calls/day |

### Data Type Classifications

| Classification | Description | Examples |
|----------------|-------------|----------|
| **Observed** | Direct measurement from instrument | Ground station temperature, FIRMS fire detection |
| **Modelled Forecast** | Numerical model prediction | CAMS AQI, ECMWF weather forecast, SoilGrids |
| **Satellite-Derived** | Processed from satellite imagery | NDVI (Sentinel-2), MNDWI, WorldCover |
| **Reanalysis** | Model + historical observations | ERA5 precipitation |
| **Community** | Crowdsourced | OSM water bodies, place names |

---

## 7. Project Folder Structure

```
Minor-Project/
├── .github/                    # GitHub workflows (if any)
├── .gitignore                  # Git ignore rules
├── .env.example                # Environment template
├── .env                        # Local environment (gitignored)
├── README.md                   # This file
├── PANCHTATVA_FINAL_RELEASE_REPORT.md
├── netlify.toml                # Netlify deployment config
├── render.yaml                 # Render Blueprint config
├── package.json                # Root package (if any)
├── package-lock.json
│
├── frontend/                   # React + Vite Application
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── netlify.toml            # (symlink or copy)
│   ├── public/
│   │   └── assets/
│   │       └── panchtatva-logo.png
│   ├── src/
│   │   ├── main.jsx            # Entry point
│   │   ├── App.jsx             # Root, providers, routing
│   │   ├── app/
│   │   │   ├── routes.jsx      # React Router config
│   │   │   └── store.jsx       # Zustand global state
│   │   ├── components/
│   │   │   ├── ai/
│   │   │   │   ├── ReportGenerator.jsx
│   │   │   │   ├── AIChat.jsx
│   │   │   │   └── AIMessage.jsx
│   │   │   ├── common/
│   │   │   │   ├── Card.jsx
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Loader.jsx
│   │   │   │   ├── ErrorMessage.jsx
│   │   │   │   └── EmptyState.jsx
│   │   │   ├── charts/
│   │   │   │   └── PrecipitationChart.jsx
│   │   │   ├── dashboard/
│   │   │   │   ├── EarthDashboard.jsx
│   │   │   │   ├── AirDashboard.jsx
│   │   │   │   ├── WaterDashboard.jsx
│   │   │   │   ├── FireDashboard.jsx
│   │   │   │   └── WeatherDashboard.jsx
│   │   │   ├── habitability/
│   │   │   │   └── HabitabilityPanel.jsx
│   │   │   ├── layout/
│   │   │   │   ├── Header.jsx
│   │   │   │   ├── Footer.jsx
│   │   │   │   ├── ElementSidebar.jsx
│   │   │   │   └── DashboardSidebar.jsx
│   │   │   └── maps/
│   │   ├── pages/
│   │   │   ├── EarthPage.jsx
│   │   │   ├── AirPage.jsx
│   │   │   ├── WaterPage.jsx
│   │   │   ├── FirePage.jsx
│   │   │   ├── SkyPage.jsx
│   │   │   ├── Reports.jsx
│   │   │   ├── Analysis.jsx
│   │   │   ├── Compare.jsx
│   │   │   ├── Explore.jsx
│   │   │   ├── History.jsx
│   │   │   ├── LandCover.jsx
│   │   │   ├── NdviMonitoring.jsx
│   │   │   ├── RiskAssessment.jsx
│   │   │   ├── About.jsx
│   │   │   └── NotFound.jsx
│   │   ├── services/
│   │   │   ├── aiService.js          # Report generation API
│   │   │   └── analysisService.js    # Module data API
│   │   ├── styles/
│   │   │   ├── global.css
│   │   │   ├── dashboard.css
│   │   │   ├── pages.css
│   │   │   ├── element-sidebar.css
│   │   │   ├── map.css
│   │   │   ├── responsive.css
│   │   │   └── button.css
│   │   ├── utils/
│   │   │   ├── formatters.js
│   │   │   ├── units.js
│   │   │   └── i18n.js               # EN/HI translations
│   │   └── assets/
│   └── dist/                       # Production build (gitignored)
│
├── backend/                        # Node.js + Express API
│   ├── .env.example
│   ├── package.json
│   ├── server.js                   # Entry point
│   ├── src/
│   │   ├── app.js                  # Express app, CORS, routes
│   │   ├── config/
│   │   │   └── env.js              # Environment config
│   │   ├── controllers/
│   │   │   └── report.controller.js
│   │   ├── routes/
│   │   │   ├── air.routes.js
│   │   │   ├── fire.routes.js
│   │   │   ├── water.routes.js
│   │   │   ├── report.routes.js
│   │   │   ├── elevation.routes.js
│   │   │   ├── habitability.routes.js
│   │   │   ├── soil.routes.js
│   │   │   ├── vegetation.routes.js
│   │   │   ├── analysis.routes.js
│   │   │   ├── ai.routes.js
│   │   │   ├── anomalies.routes.js
│   │   │   ├── landcover.routes.js
│   │   │   ├── patterns.routes.js
│   │   │   ├── region.routes.js
│   │   │   ├── risk.routes.js
│   │   │   ├── satellite.routes.js
│   │   │   └── index.js            # Route aggregator
│   │   ├── services/
│   │   │   ├── report.service.js   # PDF/DOCX generation
│   │   │   ├── fire.service.js     # NASA FIRMS, FWI, risk
│   │   │   ├── habitability.service.js
│   │   │   ├── analysis.service.js
│   │   │   └── ai.service.js       # AI chat
│   │   └── utils/
│   │       └── response.js         # sendSuccess/sendError
│   └── dist/                       # (if compiled)
│
├── geo-ml-service/                 # Python + FastAPI ML Service
│   ├── .env.example
│   ├── requirements.txt
│   ├── main.py                     # FastAPI app
│   ├── app/
│   │   ├── config.py               # Settings, CORS
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── soil.py
│   │   │       ├── vegetation.py
│   │   │       ├── elevation.py
│   │   │       ├── water.py
│   │   │       ├── water_bodies.py
│   │   │       ├── habitability.py
│   │   │       ├── landcover.py
│   │   │       ├── indicators.py
│   │   │       ├── patterns.py
│   │   │       ├── risk.py
│   │   │       └── satellite.py
│   │   ├── habitability/
│   │   │   └── scoring.py
│   │   ├── ingestion/
│   │   │   ├── registry.py
│   │   │   ├── osm/
│   │   │   │   └── water_bodies.py
│   │   │   └── usgs/
│   │   │       └── landsat.py
│   │   └── utils/
│   └── data/                       # Cache, raw (gitignored)
│
└── docs/                           # Additional documentation
    └── architecture.md
```

---

## 8. Installation and Local Setup

### Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | 20.x | LTS recommended |
| npm | 10.x | Included with Node.js |
| Python | 3.12.x | Required for ML service |
| Git | 2.x | For cloning |

### Windows Setup (PowerShell)

```powershell
# 1. Clone repository
git clone https://github.com/SiddharthPandey89/Minor-Project.git
cd Minor-Project

# 2. Frontend dependencies
cd frontend
npm install
cd ..

# 3. Backend dependencies
cd backend
npm install
cd ..

# 4. ML Service - Python virtual environment
cd geo-ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..

# 5. Environment configuration
# Copy and edit .env files for each service
Copy-Item .env.example .env
# Edit .env with your API keys (see Environment Variables section)

# Frontend env (create frontend/.env.local for Vite)
cd frontend
Copy-Item ../.env.example .env.local
# Edit .env.local with VITE_API_BASE_URL=http://localhost:5000
# and VITE_ML_SERVICE_URL=http://localhost:8000
cd ..

# 6. Start all services (three separate terminals)

# Terminal 1: Backend
cd backend
npm run dev
# → http://localhost:5000

# Terminal 2: ML Service
cd geo-ml-service
.\.venv\Scripts\Activate.ps1
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
# → http://localhost:8000

# Terminal 3: Frontend
cd frontend
npm run dev
# → http://localhost:5174
```

### Local Application URLs

| Service | URL | Health Check |
|---------|-----|--------------|
| Frontend | http://localhost:5174 | — |
| Backend API | http://localhost:5000 | http://localhost:5000/api/health |
| ML Service | http://localhost:8000 | http://localhost:8000/health |

### Package Scripts

**Frontend (`frontend/package.json`)**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

**Backend (`backend/package.json`)**
```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "node server.js"
  }
}
```

**ML Service** — No package.json; uses `uvicorn main:app --reload`

---

## 9. Environment Variables

### Root `.env.example` (Reference)

```bash
# Runtime
APP_ENV=development
NODE_ENV=development
PORT=5000

# Backend
DATABASE_URL=
CORS_ORIGIN=http://localhost:5173

# ML Service
ML_SERVICE_HOST=0.0.0.0
ML_SERVICE_PORT=8000
LOG_LEVEL=info
CORS_ORIGINS=http://localhost:5173
ML_SERVICE_URL=http://localhost:8000

# Frontend (set in frontend build environment, not backend .env)
VITE_API_BASE_URL=http://localhost:5000
VITE_ML_SERVICE_URL=http://localhost:8000

# Weather (optional fallbacks)
WEATHERAPI_KEY=
OPENWEATHERMAP_KEY=

# NASA FIRMS (required for fire active/history)
NASA_FIRMS_MAP_KEY=

# Elevation (optional, for high-res DEM)
OPENTOPOGRAPHY_API_KEY=

# Copernicus/Sentinel (optional, for satellite imagery)
COPERNICUS_ACCESS_TOKEN=
```

### Variable Reference Table

| Variable | Service | Required | Purpose |
|----------|---------|----------|---------|
| `NASA_FIRMS_MAP_KEY` | Backend | **Yes** (for FIRE active/history) | NASA FIRMS API authentication |
| `WEATHERAPI_KEY` | Backend | No | Fallback weather/air quality |
| `OPENWEATHERMAP_KEY` | Backend | No | Fallback weather/air quality |
| `OPENTOPOGRAPHY_API_KEY` | ML Service | No | High-res elevation (SRTM, ALOS) |
| `COPERNICUS_ACCESS_TOKEN` | ML Service | No | Sentinel-2 imagery access |
| `CORS_ORIGIN` | Backend | Yes (prod) | Frontend origin for CORS |
| `CORS_ORIGINS` | ML Service | Yes (prod) | Frontend origin for CORS |
| `ML_SERVICE_URL` | Backend | Yes | ML service base URL |
| `VITE_API_BASE_URL` | Frontend | Yes | Backend API base URL |
| `VITE_ML_SERVICE_URL` | Frontend | Yes | ML service base URL |
| `NODE_ENV` | Backend | Auto | `production` enables strict CORS |
| `APP_ENV` | ML Service | Auto | `production` disables docs |
| `DATABASE_URL` | Backend | No | PostgreSQL (not currently used) |

### Production vs Local

| Environment | CORS | API URLs | Docs |
|-------------|------|----------|------|
| **Local** | `http://localhost:5173`, `http://localhost:3000` auto-allowed | `localhost` | Enabled |
| **Production** | Exact frontend domain only | Render/Netlify URLs | Disabled |

---

## 10. API Documentation

### Backend API (Port 5000)

**Base URL**: `http://localhost:5000` (local) / `https://panchtatva-backend.onrender.com` (prod)

#### Health & System

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/health` | Health check → `{status, service, environment}` |

#### Region & Analysis

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/regions/search?q={query}` | Place search via Nominatim |
| POST | `/api/analysis/run` | Trigger full analysis for location |

#### EARTH Module

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/habitability` | Soil + vegetation composite |
| GET | `/api/soil` | Soil quality indicators |
| GET | `/api/vegetation` | NDVI / vegetation analysis |
| GET | `/api/elevation` | Elevation profile, terrain |
| GET | `/api/landcover` | Land cover classification |

#### AIR Module

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/air` | Air quality + weather |

#### WATER Module

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/water/precipitation` | Historical + forecast precipitation |
| GET | `/api/water/surface-water` | MNDWI surface water detection |
| GET | `/api/water/bodies` | OSM water bodies |

#### FIRE Module

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/fire/active` | Active fires (NASA FIRMS NRT) |
| POST | `/api/fire/risk` | Environmental fire risk assessment |
| POST | `/api/fire/history` | Fire history (archive + NRT) |
| POST | `/api/fire/burned-area` | Burned area scene metadata |
| POST | `/api/fire/weather` | Fire weather indices (FWI) |

**Request Body (all FIRE endpoints):**
```json
{
  "latitude": 23.2599,
  "longitude": 77.4126,
  "regionName": "Bhopal",
  "days": 1,
  "area_km2": 100
}
```

#### SKY Module

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/sky` | UV index, weather, forecast |

#### Reports

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/report/preview` | JSON report preview |
| POST | `/api/report/pdf` | Binary PDF download |
| POST | `/api/report/docx` | Binary DOCX download |

**Request Body:**
```json
{
  "region": {"name": "Bhopal", "latitude": 23.2599, "longitude": 77.4126},
  "weather": {"status": "available", "analysis": {...}},
  "airQuality": {...},
  "waterPrecipitation": {...},
  "waterSurfaceWater": {...},
  "waterBodies": {...},
  "fireRisk": {...},
  "fireActive": {...},
  "fireWeather": {...}
}
```

### ML Service API (Port 8000)

**Base URL**: `http://localhost:8000` (local) / `https://panchtatva-ml.onrender.com` (prod)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/health` | Health check |
| GET | `/api/v1/indicators/soil` | Soil indicators |
| GET | `/api/v1/indicators/vegetation` | Vegetation/NDVI |
| GET | `/api/v1/indicators/elevation` | Elevation/terrain |
| GET | `/api/v1/indicators/landcover` | Land cover |
| GET | `/api/v1/indicators/water` | Water indicators |
| GET | `/api/v1/indicators/water-bodies` | Water bodies |
| GET | `/api/v1/habitability` | Composite habitability |
| GET | `/api/v1/satellite/search` | Satellite scene search |

---

## 11. Data Processing Methodology

### Geospatial Analysis

**Coordinate Handling**
- All coordinates: WGS84 (EPSG:4326) decimal degrees
- Bounding box calculation: `side_km = sqrt(area_km2)`, lat/lon deltas using 111.32 km/degree
- Distance: Haversine formula (Earth radius 6371 km)

**Raster Processing (ML Service)**
- Sentinel-2: Cloud masking (SCL band), NDVI = (NIR - Red)/(NIR + Red), MNDWI = (Green - SWIR1)/(Green + SWIR1)
- Elevation: USGS 3DEP EPQS point query → profile generation
- Reprojection: PyProj for CRS transformations

**Vector Processing**
- OSM Overpass: `[out:json][timeout:25]` queries for waterways, natural=water
- Deduplication: By detection timestamp (FIRMS) or geometry

### Satellite Indices

| Index | Formula | Range | Interpretation |
|-------|---------|-------|----------------|
| **NDVI** | (NIR - Red) / (NIR + Red) | -1 to 1 | Vegetation density/health |
| **MNDWI** | (Green - SWIR1) / (Green + SWIR1) | -1 to 1 | Water presence (>0 = water) |
| **FRP** | Fire Radiative Power | MW | Fire intensity |

### Environmental Indicators

**Fire Risk Calculation**
```
Score = Σ(factor_weight × normalized_factor_value) / Σ(available_factor_weights) × 100

Factors:
- Temperature (30): ≥35°C=30, 30-34=20, 25-29=10, <25=0
- Humidity (25): ≤20%=25, 21-35=18, 36-50=8, >50=0
- Wind (15): ≥25=15, 15-24=8, <15=0
- Precipitation (10): 0=10, 1-2=4, >2=0
- Air Quality (10): AQI≥150=10, 100-149=6, 50-99=2, <50=0
- Vegetation/NDVI (15): ≥0.6=15, 0.3-0.59=5, <0.3=0
- Land Cover (10): forest/grassland/shrub=10, else=0
- Historical Fires (15, optional): >100/yr=15, 20-100=8, >0=3, 0=0
```

**FWI System (Simplified)**
- FFMC, DMC, DC: Fuel moisture codes (simplified daily)
- ISI = 0.208 × f(wind) × (1 - exp(-0.0623 × m_FFMC))
- BUI = 0.8 × DMC × DC / (DMC + 0.4 × DC)
- FWI = f(ISI, BUI) per Canadian Forest Fire Weather Index

### Data Normalization

- **Units**: SI preferred (°C, %, km/h, mm, m, µg/m³, unitless)
- **Missing Data**: `null` in JSON; rendered as "N/A" / "उपलब्ध नहीं"
- **Precision**: 2 decimal places for most; 4 for coordinates
- **Timestamps**: ISO 8601 UTC (`retrievedAt`, `observationDate`)

### Confidence & Completeness

| Label | Meaning |
|-------|---------|
| `available` | Data retrieved successfully |
| `partial` | Some indicators available, others not |
| `unavailable` | No data for this indicator |
| `modelled` | Model/forecast, not observation |
| `observed` | Direct measurement |

---

## 12. Report Generation

### Assembly Process

```
1. Frontend collects context from Zustand store (all 5 modules)
2. POST /api/report/{preview|pdf|docx} with context
3. Backend report.service.js:
   a. buildReportData() → structured JSON with all sections
   b. generatePDFReport() → pdfkit document → Buffer
   c. generateDOCXReport() → docx document → Buffer
4. Response: binary (PDF/DOCX) or JSON (preview)
```

### Report Sections

| Section | Source | Status Handling |
|---------|--------|-----------------|
| Meta | Generated | Title, subtitle, location, timestamp |
| EARTH | Weather, habitability, elevation, landcover | Available/Unavailable per indicator |
| AIR | Air quality, weather | Modelled forecast flagged |
| WATER | Precipitation, surface water, water bodies | Satellite/OSM source noted |
| FIRE | Risk, active, weather, history, burned | Assessment vs detection distinguished |
| SKY | Weather, UV | Forecast model noted |
| Summary | Combined | Key findings, limitations |

### PDF Generation (`pdfkit`)

- Custom fonts: DM Mono (data), Manrope (UI) — embedded
- PANCHTATVA branding: logo, cyan/purple accents
- Tables: Provenance, indicators, factors
- Page breaks: Auto with section headers

### DOCX Generation (`docx`)

- Same content as PDF, fully editable
- Styles: Heading 1/2/3, Table Grid, Code (monospace)
- Download filename includes date and location

### Preview Workflow

1. User clicks "Generate Report Preview" → POST `/api/report/preview`
2. JSON displayed in expandable monospace panel
3. "Download PDF" and "Download DOCX" enabled after preview
4. Downloads: POST `/api/report/pdf` and `/api/report/docx` → blob → save

### Missing Data Handling

- Indicators with `status: "unavailable"` → "N/A" in tables
- Provenance shows "—" for missing fields
- Limitations section auto-lists unavailable elements
- No zero-filling or estimation

---

## 13. Deployment Guide

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRODUCTION DEPLOYMENT                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌──────────────┐     ┌──────────────┐     ┌──────────────┐   │
│   │   NETLIFY    │     │    RENDER    │     │    RENDER    │   │
│   │  (Frontend)  │     │  (Backend)   │     │  (ML Service)│   │
│   │              │     │              │     │              │   │
│   │ Static Site  │     │ Node.js Web  │     │ Python Web   │   │
│   │              │     │ Service      │     │ Service      │   │
│   │ panchtatva-  │◄────│ panchtatva-  │◄────│ panchtatva-  │   │
│   │ frontend     │     │ backend      │     │ ml           │   │
│   │ .netlify.app │     │ .onrender.com│     │ .onrender.com│   │
│   └──────────────┘     └──────────────┘     └──────────────┘   │
│                                                                  │
│   CORS: Frontend → Backend → ML Service                         │
│   Auth: Render auto-links via RENDER_EXTERNAL_URL               │
└─────────────────────────────────────────────────────────────────┘
```

### 1. Render Deployment (Backend + ML Service)

**Option A: Blueprint (Recommended)**

1. Go to [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint**
2. Connect GitHub: `SiddharthPandey89/Minor-Project`
3. Render detects `render.yaml` with 3 services:
   - `panchtatva-frontend` (Static) — *skip if using Netlify*
   - `panchtatva-backend` (Node.js)
   - `panchtatva-ml` (Python)

**Option B: Manual Services**

**Backend Service:**
- **Name**: `panchtatva-backend`
- **Runtime**: Node
- **Plan**: Free
- **Region**: Singapore (or closest)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check**: `/api/health`

**ML Service:**
- **Name**: `panchtatva-ml`
- **Runtime**: Python
- **Plan**: Free
- **Region**: Singapore (same as backend)
- **Root Directory**: `geo-ml-service`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Health Check**: `/health`

**Environment Variables (Required in Render Dashboard):**

| Service | Variable | Value |
|---------|----------|-------|
| Backend | `NODE_ENV` | `production` |
| Backend | `NASA_FIRMS_MAP_KEY` | `your_map_key` |
| Backend | `WEATHERAPI_KEY` | `your_key` (optional) |
| Backend | `OPENWEATHERMAP_KEY` | `your_key` (optional) |
| Backend | `OPENTOPOGRAPHY_API_KEY` | `your_key` (optional) |
| ML Service | `APP_ENV` | `production` |
| ML Service | `PYTHON_VERSION` | `3.12.8` |
| ML Service | `LOG_LEVEL` | `info` |
| ML Service | `COPERNICUS_ACCESS_TOKEN` | `your_token` (optional) |

**Auto-Linked Variables (via `render.yaml`):**
- Backend `ML_SERVICE_URL` ← ML Service `RENDER_EXTERNAL_URL`
- Backend `CORS_ORIGIN` ← Frontend `RENDER_EXTERNAL_URL` (or Netlify URL)
- ML Service `CORS_ORIGINS` ← Frontend `RENDER_EXTERNAL_URL`
- Frontend `VITE_API_BASE_URL` ← Backend `RENDER_EXTERNAL_URL`
- Frontend `VITE_ML_SERVICE_URL` ← ML Service `RENDER_EXTERNAL_URL`

### 2. Netlify Deployment (Frontend)

1. Go to [Netlify Dashboard](https://app.netlify.com) → **Add new site** → **Import from Git**
2. Connect GitHub: `SiddharthPandey89/Minor-Project`
3. **Build Settings** (auto-detected from `netlify.toml`):
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. **Environment Variables** (Site settings → Environment variables):
   - `VITE_API_BASE_URL` = `https://panchtatva-backend.onrender.com`
   - `VITE_ML_SERVICE_URL` = `https://panchtatva-ml.onrender.com`
5. Deploy → Netlify provides `https://random-name.netlify.app`
6. **Optional**: Custom domain in Site settings → Domain management

### 3. CORS Configuration

**Backend (`backend/src/app.js`):**
```javascript
const allowedOrigins = new Set(config.NODE_ENV === 'production'
  ? [process.env.CORS_ORIGIN]  // Exact frontend URL
  : ['http://localhost:5173', 'http://localhost:3000']
);
```

**ML Service (`geo-ml-service/app/config.py`):**
```python
cors_origins = configured_origins  # Exact frontend URL in production
```

### 4. Health Checks

| Service | Endpoint | Expected Response |
|---------|----------|-------------------|
| Frontend | `/` | 200 OK, HTML |
| Backend | `/api/health` | `{"status":"ok","service":"panchtatva-backend"}` |
| ML Service | `/health` | `{"status":"ok","service":"panchtatva-ml-service"}` |

### 5. Production Verification Checklist

- [ ] Frontend loads at Netlify URL
- [ ] Backend health returns `panchtatva-backend`
- [ ] ML health returns `panchtatva-ml-service`
- [ ] EARTH module: Bhopal loads soil/veg/elevation
- [ ] AIR module: AQI and pollutants display
- [ ] WATER module: Precipitation, surface water, water bodies
- [ ] FIRE module: Risk assessment works, active fires return data (not config error)
- [ ] SKY module: UV index, forecast display
- [ ] Reports: Preview, PDF download, DOCX download
- [ ] Navigation: All 5 modules + Reports accessible
- [ ] Mobile: 320px+ responsive, no horizontal scroll
- [ ] API calls use production URLs (check Network tab)

---

## 14. Testing and Verification

### Sample Test Locations

| Location | Latitude | Longitude | Notes |
|----------|----------|-----------|-------|
| **Bhopal** | 23.2599 | 77.4126 | Central India, mixed urban/rural |
| **Indore** | 22.7196 | 75.8577 | Commercial hub, good data coverage |

### Manual Verification Steps

```bash
# 1. Health checks
curl https://panchtatva-backend.onrender.com/api/health
curl https://panchtatva-ml.onrender.com/health

# 2. Fire active (requires NASA FIRMS key)
curl -X POST https://panchtatva-backend.onrender.com/api/fire/active \
  -H "Content-Type: application/json" \
  -d '{"latitude":23.2599,"longitude":77.4126,"regionName":"Bhopal","days":1,"area_km2":100}'

# 3. Fire risk
curl -X POST https://panchtatva-backend.onrender.com/api/fire/risk \
  -H "Content-Type: application/json" \
  -d '{"latitude":23.2599,"longitude":77.4126,"regionName":"Bhopal"}'

# 4. Report preview
curl -X POST https://panchtatva-backend.onrender.com/api/report/preview \
  -H "Content-Type: application/json" \
  -d '{"region":{"name":"Bhopal","latitude":23.2599,"longitude":77.4126}}'

# 5. PDF download
curl -X POST https://panchtatva-backend.onrender.com/api/report/pdf \
  -H "Content-Type: application/json" \
  -d '{"region":{"name":"Bhopal","latitude":23.2599,"longitude":77.4126}}' \
  -o test_report.pdf
```

### Browser Console Checks

Open DevTools → Console/Network:
- No 404/500 errors on module loads
- All API calls to production domains (not localhost)
- CORS headers present on responses
- No mixed content warnings (HTTPS only)

### Existing Automated Tests

**None currently implemented.** The project relies on manual verification and health endpoints.

---

## 15. Limitations and Known Issues

### External API Dependencies

| Provider | Limitation | Impact |
|----------|------------|--------|
| **Open-Meteo** | 10,000 req/day/IP | Rate limiting on Render free tier (shared IP) |
| **NASA FIRMS** | 1,000 req/day/MAP_KEY | May need multiple keys for production |
| **Copernicus** | Token expiry, quota | Requires token refresh; not all regions covered |
| **OSM Overpass** | 1 req/sec, 10k elements | Large queries may timeout |
| **OpenTopography** | Quota limits | High-res DEM not always available |
| **Planetary Computer** | Public STAC, no SLA | Scene metadata only; no raster compute |

### Data Availability

- **Soil**: Modelled (SoilGrids), not field measurements
- **Vegetation**: Cloud-dependent; `validPixels` indicates coverage
- **Elevation**: Single point (EPQS); no profile without ML service
- **Land Cover**: 2021 vintage; 10 classes only
- **Water Bodies**: OSM community data; may be outdated
- **Burned Area**: Scene metadata only; hectares require GeoTIFF processing
- **Air Quality**: CAMS model forecast, not ground observations
- **Fire Risk**: Environmental assessment only; not prediction/warning

### Render Free Tier Limitations

- **Cold starts**: 30-60s after 15 min inactivity
- **Memory**: 512 MB (may limit large raster processing)
- **CPU**: Shared, variable performance
- **Disk**: Ephemeral (no persistent storage)
- **Build minutes**: 500/month (sufficient for this project)
- **Bandwidth**: 100 GB/month

### Currently Incomplete Features

- ❌ User authentication / saved locations
- ❌ Historical comparison charts
- ❌ Export to GeoJSON/KML
- ❌ Offline PWA support
- ❌ 3D terrain visualization
- ❌ Custom alert rules
- ❌ Automated test suite

### Browser Compatibility

- ✅ Chrome/Edge 100+
- ✅ Firefox 95+
- ✅ Safari 15+
- ❌ IE11 (not supported)

---

## 16. Security

### Environment Variables

- **Never commit** `.env` files with real credentials
- Use `.env.example` as template only
- Render/Netlify: Set secrets in dashboard UI
- Rotate keys periodically

### API Key Protection

- NASA FIRMS MAP_KEY: Backend only (never exposed to frontend)
- Copernicus token: ML service only
- WeatherAPI/OpenWeatherMap: Backend only
- Frontend receives only `VITE_API_BASE_URL` and `VITE_ML_SERVICE_URL`

### CORS Configuration

- Production: Exact frontend domain only (no wildcards)
- Development: Localhost origins auto-allowed
- Credentials: Not used (stateless API)

### Secret Management

| Secret | Where Stored | Access |
|--------|--------------|--------|
| NASA_FIRMS_MAP_KEY | Render Backend env | Backend only |
| COPERNICUS_ACCESS_TOKEN | Render ML env | ML Service only |
| WEATHERAPI_KEY | Render Backend env | Backend only |
| OPENWEATHERMAP_KEY | Render Backend env | Backend only |
| OPENTOPOGRAPHY_API_KEY | Render ML env | ML Service only |

### Why No Credentials in GitHub

- Git history is permanent; leaked keys require rotation
- Public repos are scanned by bots within minutes
- `.gitignore` prevents accidental commits
- Use `git-secrets` or similar pre-commit hooks

---

## 17. Future Scope

| Priority | Feature | Description |
|----------|---------|-------------|
| High | WebSocket Real-time | Live fire/air updates without polling |
| High | User Auth + Saved Locations | Persistent personal locations |
| Medium | Historical Comparison | Side-by-side date range analysis |
| Medium | GeoJSON/KML Export | GIS software compatibility |
| Medium | PWA Offline Support | Cached data for field use |
| Low | 3D Visualization | CesiumJS terrain view |
| Low | Custom Alerts | Email/push for threshold breaches |
| Low | Multi-language | Add more i18n languages |
| Low | Batch Processing | Multiple locations in one report |

---

## 18. Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

**Guidelines:**
- Follow existing code style (ESLint/Prettier for JS, Black for Python)
- Add/update tests for new features
- Update README for user-facing changes
- No secrets in commits
- Document API changes

---

## 19. License

**No license has been specified for this project.**

The repository does not contain a `LICENSE` file or license header in source files. If you intend to use, modify, or distribute this code, please contact the repository owner to clarify licensing terms.

---

## 20. Acknowledgements

### Data Providers
- **Open-Meteo** — Weather, climate, and air quality data
- **NASA FIRMS** — Fire Information for Resource Management System
- **Copernicus / ESA** — Sentinel satellite imagery and WorldCover
- **USGS** — 3D Elevation Program (3DEP)
- **ISRIC** — SoilGrids global soil information
- **Microsoft Planetary Computer** — STAC API and MODIS burned area
- **OpenStreetMap Contributors** — Geographic data
- **OpenTopography** — High-resolution topography

### Open Source Technologies
- **React, Vite, Leaflet** — Frontend framework and mapping
- **Node.js, Express** — Backend API
- **Python, FastAPI, Uvicorn** — ML service
- **NumPy, SciPy, scikit-learn** — Scientific computing
- **GeoPandas, Rasterio, PyProj** — Geospatial processing
- **pdfkit, docx** — Document generation
- **Zustand** — State management
- **Lucide** — Icons

### Inspiration
- Ancient *Pancha Mahabhuta* philosophy: Earth, Water, Fire, Air, Space
- Modern Earth observation and environmental monitoring systems

---

---

## Deployment Status (As of Last Update)

| Service | Status | URL |
|---------|--------|-----|
| **Frontend (Netlify)** | ✅ Deployed (anonymous, temporary) | `http://fluffy-platypus-263db4.netlify.app` |
| **Backend (Render)** | ⏳ Pending manual deployment | `https://panchtatva-backend.onrender.com` (expected) |
| **ML Service (Render)** | ⏳ Pending manual deployment | `https://panchtatva-ml.onrender.com` (expected) |

**To complete deployment:**
1. Deploy Backend and ML Service to Render using Blueprint or manual service creation
2. Add required environment variables in Render dashboard
3. Update Netlify environment variables with Render URLs
4. Verify all health endpoints and module functionality

**GitHub Repository:** https://github.com/SiddharthPandey89/Minor-Project  
**Latest Commit:** `007b14f` (fix: CircularProgress in EarthDashboard)

---

*Generated for PANCHTATVA — Five Elements. One Planet. Infinite Insights.*