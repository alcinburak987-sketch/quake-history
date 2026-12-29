# Quake History

Which earthquakes happened around my province before? Choose one of the 81 provinces of Türkiye and a distance of 50, 100 or 200 km, and this page shows the recorded earthquakes of magnitude 4 and above since 1904. For Düzce and 100 km there were 156 on 29 December 2026.

**Live site: https://alcinburak987-sketch.github.io/quake-history/**

![The page for one province: the question, the map with the distance circle, and the earthquakes as circles](docs/screenshot.png)

The page shows the past. It does not predict earthquakes and does not call any place safe or risky. The interface is in Turkish, under the name Deprem Geçmişi, and in English. The address keeps your choices, so `?il=duzce&km=100&dil=en` opens the same view again.

| Part | Built with |
| --- | --- |
| Data (`quake_history/`) | Python 3.14, pandas |
| Interface (`web/`) | React, Vite, Leaflet, plain JavaScript and CSS |
| Tests | pytest, Vitest with React Testing Library |
| Live site | GitHub Pages, published by GitHub Actions |

I chose the project and approved the design. An AI coding assistant (Claude) made the design and wrote the code.

## How it works

1. `python -m quake_history.update` downloads the earthquakes from the USGS catalogue in slices of ten years. For each slice it first asks USGS how many events there are. If fewer arrive, the download is refused.
2. pandas keeps the real earthquakes (the catalogue also has other events), removes duplicates and sorts them by time. After the checks below, the result is written to one JSON file: 7,545 earthquakes on 29 December 2026.
3. The browser loads this file and the province borders once. It calculates the distances itself, so a new province or distance needs no download.
4. After every push to `main` and once a day, [GitHub Actions](.github/workflows/tests.yml) runs the tests, downloads the whole catalogue again and publishes the site. There is no server and no database.

[docs/data-format.md](docs/data-format.md) describes the data files.

## Run it

You need Python 3.14 and Node.js 24. On Windows:

```
py -3.14 -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m quake_history.update

cd web
npm ci
npm run dev
```

On macOS or Linux:

```
python3.14 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m quake_history.update

cd web
npm ci
npm run dev
```

Open http://localhost:5174. The update command comes first because the earthquake file is not in git. Without it the page only shows an error message.

## Test it

From the main folder on Windows (on macOS or Linux, use `.venv/bin/python`):

```
.venv\Scripts\python -m pytest
cd web
npm test -- --run
```

There are 116 Python tests and 33 web tests. They do not use the internet. The web tests replace the Leaflet map with a stand-in, so they do not check how the map is drawn.

## Decisions

**USGS and not AFAD.** AFAD is Türkiye's own disaster agency, but its service returned nothing for the older dates that were tested. The USGS catalogue goes back to 1904 for this area.

**The yearly chart starts in 1973 and at magnitude 4.5.** In the downloaded data, nothing before 1973 is below magnitude 5.0. From 1973 on, two thirds of the earthquakes are below 4.5. A chart of everything would jump in 1973 because the records changed. The smallest earthquakes also became more complete over time: the data has 175 of magnitude 4.0 to 4.4 for 1973 to 1978 and 584 for 2003 to 2008, while those of 4.5 to 4.9 went from 149 to 122. Both limits are this project's own choice, not an official value.

**A bad download must not replace a good site.** Before anything is written, [check.py](quake_history/check.py) looks at the total, the number in each decade, the first year, the age of the newest earthquake, missing values and the area. It also looks for two earthquakes that must be there: 12 November 1999 (magnitude 7.2) and 6 February 2023 (magnitude 7.8). If a check, a test or the download fails, nothing is published and the old site stays online.

**Leaflet without a React wrapper.** The map has its own rules: one finger scrolls the page and two fingers move the map, the mouse wheel zooms only with Ctrl, and large circles are drawn under small ones. All of this is in [web/src/map](web/src/map), which talks to Leaflet directly. React keeps the choices and calls a few functions such as `show` and `pick`. The map has no background tiles, so it makes no requests to a map service.

The design came first, as a clickable page in `design/`. [DESIGN.md](design/DESIGN.md) gives the reasons for the choices.

## Limits

- Old records are incomplete. Years before 1973 look quieter than they were, and a place with few records is not a place without risk.
- Aftershocks are counted. They raise the number in some years: within 100 km of Kahramanmaraş the yearly chart counts 119 for 2023.
- Distance is measured from the province centre to the epicentre, not to the fault. The part of the fault that broke may have passed closer. A strong earthquake outside the circle can also be felt: the epicentre of 17 August 1999 was about 110 km from Düzce.
- Agencies can give different magnitudes for the same earthquake. This site shows the USGS value.
- A depth cannot always be measured reliably. USGS then enters a standard value, [usually 10 km](https://www.usgs.gov/faqs/why-do-so-many-earthquakes-occur-a-depth-10km).
- The page is not live. New earthquakes appear after the next daily run. GitHub turns scheduled runs off after 60 days without activity in a public repository, and the page shows the date of its latest record.
- The site has not been tested on a real phone or with a screen reader.

## Data and licences

- Earthquakes: U.S. Geological Survey, public domain.
- Province borders: [Natural Earth](https://www.naturalearthdata.com), public domain. The borders are simplified, and the project corrects 26 province names that have missing Turkish letters or spelling mistakes in the file.
- Province centres: [GeoNames](https://www.geonames.org), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The centre is the location of the provincial capital.
