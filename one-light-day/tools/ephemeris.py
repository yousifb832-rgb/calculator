"""Fetch daily Earth-to-body distances from NASA/JPL Horizons into data/ephemeris.json.

Run from the one-light-day folder:  python3 tools/ephemeris.py
Distances are geocentric ranges ("delta") in kilometres, one value per day.
"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

START, STOP = "2026-11-01", "2028-12-31"
AU_KM = 149_597_870.7
BODIES = {"moon": "301", "sun": "10", "mars": "499", "jupiter": "599",
          "saturn": "699", "neptune": "899", "voyager1": "-31"}

def fetch(command):
    q = {"format": "text", "COMMAND": f"'{command}'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'",
         "EPHEM_TYPE": "'OBSERVER'", "CENTER": "'500@399'", "START_TIME": f"'{START}'",
         "STOP_TIME": f"'{STOP}'", "STEP_SIZE": "'1 d'", "QUANTITIES": "'20'", "CSV_FORMAT": "'YES'"}
    url = "https://ssd.jpl.nasa.gov/api/horizons.api?" + urllib.parse.urlencode(q)
    for attempt in range(5):
        try:
            text = urllib.request.urlopen(url, timeout=120).read().decode()
            break
        except OSError:
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)
    block = text.split("$$SOE")[1].split("$$EOE")[0]
    rows = [r.split(",") for r in block.strip().splitlines()]
    return [round(float(r[3]) * AU_KM) for r in rows]

out = {"source": "NASA/JPL Horizons, geocentric range, daily at 00:00 UTC",
       "start": START, "stepDays": 1, "units": "km", "bodies": {}}
for name, cmd in BODIES.items():
    out["bodies"][name] = fetch(cmd)
    print(name, len(out["bodies"][name]), out["bodies"][name][0])
dest = Path(__file__).resolve().parent.parent / "data" / "ephemeris.json"
dest.write_text(json.dumps(out, separators=(",", ":")))
print("wrote", dest, dest.stat().st_size, "bytes")
