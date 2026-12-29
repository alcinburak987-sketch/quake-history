# Quake History (Deprem Geçmişi): design

## Purpose
Choose your province and see which earthquakes happened around it in the past. The site answers one question: "Which earthquakes happened here before?"

It never predicts and never calls a place safe or risky. The page says so.

## Who it is for
People in Türkiye who are curious about their own province, and employers who look at the code. The interface is in Turkish and English.

## What the page shows
- Province choice (81) and distance choice: 50, 100 (default) or 200 km from the province centre.
- A map with province borders and the earthquakes as circles. Circle size shows magnitude.
- The strongest earthquakes within the distance.
- Number of earthquakes per year, from 1973 and magnitude 4.5.
- A list with date, magnitude, distance and depth.

## Data
- Earthquakes: USGS event service, magnitude 4 and above, latitude 35 to 43, longitude 25 to 46, from 1904. Public domain; credit "U.S. Geological Survey". One request returns at most 20,000 events.
- Borders: Natural Earth admin-1 (public domain), 81 provinces. Several names in the file are misspelled, so the project keeps its own list of names.
- AFAD was rejected: its service returned nothing for the older dates that were tested.

## Limits the page must state
- Before 1973 only stronger earthquakes were recorded, so older years look quieter than they were. The 1973 and 4.5 limits are this project's own choice, not an official value.
- Aftershocks are included and raise the number in some years, for example 2023.
- Agencies can give different magnitudes for the same earthquake.
- Distance is measured from the province centre to the epicentre. A strong earthquake outside the circle can still be felt: 17 August 1999 was about 110 km from Düzce.

## Approaches considered
1. Python (pandas) prepares JSON files, React and Leaflet show them, GitHub Pages hosts them and GitHub Actions refreshes them daily. Chosen: free, no server, and the structure is known from Rate Archive.
2. Streamlit: faster, but weak on phones and too close to Portfolio Tracker.
3. Server with PostGIS: unnecessary for about 7,500 events.

## Visual design
**Main idea: one time axis, divided at 1973.** A dark band crosses the page like an inscription in stone. Every earthquake is one line from 1904 to today. The yearly count sits under the same axis, so its empty part before 1973 is where the page explains why those years are not counted. The limit of the data is part of the drawing, not small print.

**Colours** (`css/tokens.css`), taken from Ankara stone, a pinkish grey used in public buildings. No alarm red.

| Token | Value | Use |
|---|---|---|
| stone / land / land-near | #ddd5da / #ece6ea / #faf8f9 | page and sea / provinces / land inside the distance, fields |
| ink / ink-soft | #2b2032 / #594a60 | text and band / secondary text (5.7:1 on stone) |
| quake / band-mark | #7a2a62 / #d9a9cb | every earthquake on light / on dark ground |
| selected | #f0b41c | only the earthquake the reader chose |

**Type:** Optima (Apple), Candara (Windows), then Noto Sans. Flared letters, close to cut stone, and already on the device. Android gets the fallback; self-host one open font in the real app if it must look the same everywhere. Text 16 and 18 px, headings 24 px, title 34 to 46 px, lining figures.

**Spacing:** 4, 8, 16, 24, 40, 72 px. Square corners. Controls are at least 44 px high.

**Map**
- Circle size shows magnitude (each step is 1.85 times wider). Small circles are drawn last and get lighter above 250 events, so dense places stay readable.
- Outside the distance only magnitude 6 and above appears, as empty circles. They are not counted.
- A selected earthquake gets a filled circle, a second ring and a line to the province centre, so colour is not the only sign.
- One finger scrolls the page, two fingers move the map. The mouse wheel zooms only with Ctrl.
- Keyboard: arrow keys and + / - on the map. Every earthquake inside the distance is also a button in the list.

**States:** loading (`?state=loading`), error with retry (`?state=error`), fewer than 10 records (warning and a button for a larger distance), no records (Mardin, 50 km), nothing to count since 1973 (sentence instead of chart), selected, selected outside the distance, selected while the map is out of view (bar with "Haritada göster").

**Motion:** none. The subject does not need it, and changes are clear without it.

**Address:** `?il=duzce&km=100&dil=en` opens the same view again.

**For the build:** the mockup draws the map itself in `js/map.js` (SVG, no library). Dates and years use Türkiye time. Exact centre points are still needed for 74 provinces.
