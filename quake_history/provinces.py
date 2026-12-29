"""Command: python -m quake_history.provinces

Builds web/public/data/provinces.geojson. Run it only when the borders or centres
should change: the result is kept in git. It needs one extra package, which the
daily update does not: pip install "geopandas>=1.1"

Borders: Natural Earth (public domain). Province centres: the location of the
provincial capital city from GeoNames (CC BY 4.0).
"""

import io
import json
import tempfile
import zipfile
from pathlib import Path

from quake_history.download import download

BORDERS_URL = ("https://naciscdn.org/naturalearth/10m/cultural/"
               "ne_10m_admin_1_states_provinces.zip")
PLACES_URL = "https://download.geonames.org/export/dump/TR.zip"
TARGET = Path(__file__).resolve().parent.parent / "web" / "public" / "data" / "provinces.geojson"
ATTRIBUTION = ("Borders: Natural Earth (public domain). "
               "Province centres: GeoNames (geonames.org), CC BY 4.0.")
# How far, in degrees, the simplified border may move. Chosen for about 100 KB.
TOLERANCE = 0.02
# Names that Natural Earth writes without Turkish letters or misspells.
NAMES = {
    "Adiyaman": "Adıyaman", "Agri": "Ağrı", "Aydin": "Aydın", "Balikesir": "Balıkesir",
    "Diyarbakir": "Diyarbakır", "Elazig": "Elazığ", "Eskisehir": "Eskişehir",
    "Gümüshane": "Gümüşhane", "Hakkari": "Hakkâri", "Istanbul": "İstanbul",
    "Izmir": "İzmir", "Iğdir": "Iğdır", "K. Maras": "Kahramanmaraş",
    "Kinkkale": "Kırıkkale", "Kirklareli": "Kırklareli", "Kirsehir": "Kırşehir",
    "Mugla": "Muğla", "Mus": "Muş", "Nevsehir": "Nevşehir", "Nigde": "Niğde",
    "Sanliurfa": "Şanlıurfa", "Sirnak": "Şırnak", "Tekirdag": "Tekirdağ",
    "Usak": "Uşak", "Zinguldak": "Zonguldak", "Çankiri": "Çankırı",
}


def read_capitals(text: str) -> list[tuple[str, float, float]]:
    """Return (name, lat, lon) of the province capitals in a GeoNames table."""
    capitals = []
    for line in text.splitlines():
        fields = line.split("\t")
        # PPLA is the seat of a province. Ankara is PPLC, the national capital.
        if fields[7] in ("PPLA", "PPLC"):
            capitals.append((fields[1], float(fields[4]), float(fields[5])))
    return capitals


def rounded(coordinates):
    """Round nested lists of coordinates to three decimals (about 100 m)."""
    if isinstance(coordinates, float):
        return round(coordinates, 3)
    return [rounded(part) for part in coordinates]


def build() -> None:
    # Imported here so that the rest of the module works without geopandas.
    import geopandas
    from shapely.geometry import Point, mapping

    with tempfile.TemporaryDirectory() as folder:
        archive = Path(folder) / "borders.zip"
        archive.write_bytes(download(BORDERS_URL))
        world = geopandas.read_file(archive)
    provinces = world[world["adm0_a3"] == "TUR"].copy()
    provinces["name"] = provinces["name"].replace(NAMES)

    with zipfile.ZipFile(io.BytesIO(download(PLACES_URL))) as places:
        capitals = read_capitals(places.read("TR.txt").decode("utf-8"))

    # All borders are simplified together, so neighbours still share their line.
    simple = provinces.geometry.simplify_coverage(TOLERANCE)

    # A capital is matched by where it is, not by its name, because some have
    # another name than their province (Hatay: Antakya, Kocaeli: İzmit). The
    # distance is 0 inside a province. The nearest one is taken because Natural
    # Earth's coarse coast leaves Tekirdağ city a few hundred metres in the sea.
    borders = list(zip(provinces["name"], provinces.geometry))
    found = {}
    for capital, lat, lon in capitals:
        nearest = min(borders, key=lambda border: border[1].distance(Point(lon, lat)))[0]
        found.setdefault(nearest, []).append((capital, lat, lon))

    features = []
    for name, shape in sorted(zip(provinces["name"], simple)):
        matches = found.get(name, [])
        if len(matches) != 1:
            raise ValueError(f"{name} has {len(matches)} capitals: {matches}")
        capital, lat, lon = matches[0]
        lat, lon = round(lat, 3), round(lon, 3)
        if not shape.contains(Point(lon, lat)):
            raise ValueError(f"The centre of {name} is outside its simplified border.")
        print(f"{name}: {capital} {lat} {lon}")
        geometry = mapping(shape)
        features.append({
            "type": "Feature",
            "properties": {"name": name, "lat": lat, "lon": lon},
            "geometry": {"type": geometry["type"],
                         "coordinates": rounded(geometry["coordinates"])},
        })
    if len(features) != 81:
        raise ValueError(f"Expected 81 provinces, found {len(features)}.")

    # One province per line, so that a change is readable in git.
    lines = ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":"))
                       for f in features)
    text = (f'{{"type":"FeatureCollection","attribution":{json.dumps(ATTRIBUTION)},'
            f'"features":[\n{lines}\n]}}\n')
    TARGET.write_text(text, encoding="utf-8", newline="\n")
    print(f"Wrote {len(features)} provinces to {TARGET} ({TARGET.stat().st_size} bytes).")


if __name__ == "__main__":
    build()
