# Data files

Python writes these files and the browser reads them. Both sides follow this page.

## web/public/data/quakes.json (generated, not in git)

```json
{
  "source": "U.S. Geological Survey",
  "generated_at": "2026-12-29T17:00:00Z",
  "min_magnitude": 4.0,
  "columns": ["time_utc", "lat", "lon", "mag", "depth_km"],
  "rows": [["1904-08-11T06:06Z", 37.7, 26.9, 6.2, 15]]
}
```

- Only events of type "earthquake", latitude 35 to 43, longitude 25 to 46, sorted by time, no event twice.
- `time_utc`: UTC, to the minute, always this form.
- `lat`, `lon`: three decimals. `mag`: one decimal, rounded half up. `depth_km`: whole number, 0 or more, or `null` if unknown.

## web/public/data/provinces.geojson (generated once, in git)

A FeatureCollection with 81 features. Properties: `name` (Turkish), `lat` and `lon` of the province centre, three decimals.
