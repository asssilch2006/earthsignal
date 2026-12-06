# EarthSignal — Known Limitations (MVP)

The following limitations apply to the current EarthSignal MVP (`1998–2025` observation window):

1. **Mock data only:** By default (`VITE_USE_MOCK=true`), EarthSignal runs on deterministic synthetic fixtures (`is_illustrative: true`). No real NASA or ESA data is processed in mock mode.
2. **Subregion boundaries are placeholders:** Western Sahel, Central Sahel, and Eastern Sahel are equal-longitude thirds of the provisional Sahel study box (`10°N–20°N, 18°W–20°E`) and are not scientifically validated climate or hydrological boundaries.
3. **GIBS basemap layer and date verification:** The configured NASA GIBS WMTS basemap layer identifier and imagery date in `VITE_MAP_TILE_URL` must be verified against the active GIBS catalog before public release.
4. **Confidence rubric pending:** Mechanism confidence labels are rendered directly from the API; the scientific evidence rubric is still pending, so mock evidence cards default to `Inconclusive`.
5. **EarthCARE candidate status:** The ESA/JAXA EarthCARE CPR/ATLID dataset status is `candidate`, so the present-day vertical profile case study renders its unverified (`This dataset has not yet been verified.`) state rather than quantitative profile outputs.
6. **Extreme indices gated on verified daily data:** Daily precipitation extreme indices (`Rx1day`, `R95p`, `SDII`) require verified daily gridded precipitation records (`extremes !== null`) and remain hidden otherwise.
7. **Out-of-MVP mechanisms:** Vegetation index (`NDVI`) and soil-moisture feedback mechanisms are outside MVP scope and are not evaluated.
8. **Single enabled trend variable:** Only `Precipitation` is enabled for MVP trend analysis; `Temperature`, `Humidity`, `Wind`, `Aerosol Optical Depth`, and `NDVI` are disabled in the selector with explanatory tooltips.
9. **WebGL and modern browser requirement:** Interactive maps and charts require WebGL and a modern evergreen browser; accessible HTML tables (`View as table`) and keyboard-navigable region list fallbacks are provided when WebGL is unavailable.
