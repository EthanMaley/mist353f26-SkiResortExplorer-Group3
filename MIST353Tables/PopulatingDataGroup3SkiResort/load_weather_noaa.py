"""
Fill ResortWeather with the NOAA (weather.gov) forecast for each resort.

Free: no API key, no account, no credit card.
  1. Open-Meteo geocoding turns each resort's city + state into lat/lon
  2. NOAA /points/{lat},{lon} gives the forecast URL for that spot
  3. NOAA forecast returns ~14 periods (day/night for 7 days)

NOAA only covers the US, so Canadian resorts are skipped.
Re-run any time to refresh: existing periods are updated, new ones added.

Setup:
    pip install requests pyodbc python-dotenv
    Run CreateResortWeather.sql first.
"""
import json
import os
import time
from datetime import datetime

import pyodbc
from dotenv import find_dotenv, load_dotenv
import requests

# ---------------------------------------------------------------------------
# DATABASE (Group 3) - same login as the other scripts, don't commit it
# ---------------------------------------------------------------------------
# Login comes from the .env file in the repo root (git ignores it; see .env.example)
load_dotenv(find_dotenv())
CONN_STR = (
    "Driver={ODBC Driver 18 for SQL Server};"
    f"Server=tcp:{os.environ['DB_SERVER']},1433;"
    f"Database={os.environ['DB_NAME']};"
    f"Uid={os.environ['DB_USER']};"
    f"Pwd={os.environ['DB_PASSWORD']};"
    "Encrypt=yes;TrustServerCertificate=no;Connection Timeout=30;"
)

# NOAA asks every app to identify itself with a User-Agent
HEADERS = {"User-Agent": "MIST353-Group3-SkiResortExplorer/1.0 (student project)"}
GEO_URL = "https://geocoding-api.open-meteo.com/v1/search"
NOAA_URL = "https://api.weather.gov"
COORDS_CACHE = "resort_coords.json"  # so we only geocode each resort once
PAUSE = 0.5  # seconds between calls - be polite to the free APIs


def load_coords_cache():
    if os.path.exists(COORDS_CACHE):
        with open(COORDS_CACHE) as f:
            return json.load(f)
    return {}


def save_coords_cache(cache):
    with open(COORDS_CACHE, "w") as f:
        json.dump(cache, f, indent=2)


def geocode(city, state):
    """Return (lat, lon) for a US city/state, or None."""
    if not city:
        return None
    resp = requests.get(
        GEO_URL,
        params={"name": city, "count": 10, "language": "en", "format": "json", "countryCode": "US"},
        timeout=30,
    )
    resp.raise_for_status()
    results = resp.json().get("results") or []
    if not results:
        return None

    # Prefer the match in the right state (Wikipedia gives full state names)
    if state:
        for r in results:
            if (r.get("admin1") or "").lower() == state.lower():
                return r["latitude"], r["longitude"]
    return results[0]["latitude"], results[0]["longitude"]


def get_forecast(lat, lon):
    """Return NOAA forecast periods for a point, or None if NOAA doesn't cover it."""
    points = requests.get(f"{NOAA_URL}/points/{lat:.4f},{lon:.4f}", headers=HEADERS, timeout=30)
    if points.status_code == 404:
        return None  # outside the US / not covered
    points.raise_for_status()
    forecast_url = points.json()["properties"]["forecast"]

    forecast = requests.get(forecast_url, headers=HEADERS, timeout=30)
    forecast.raise_for_status()
    return forecast.json()["properties"]["periods"]


def upsert_period(cur, resort_id, p):
    start = datetime.fromisoformat(p["startTime"]).replace(tzinfo=None)  # local time at the resort
    precip = (p.get("probabilityOfPrecipitation") or {}).get("value")
    values = (
        p["name"][:50],
        int(p["temperature"]),
        (p.get("temperatureUnit") or "F")[:1],
        int(precip) if precip is not None else None,
        (p.get("windSpeed") or None),
        (p.get("shortForecast") or "Unknown")[:150],
    )

    cur.execute(
        "SELECT WeatherID FROM ResortWeather WHERE ResortID = ? AND ForecastStart = ?",
        resort_id, start,
    )
    row = cur.fetchone()
    if row:
        cur.execute(
            "UPDATE ResortWeather SET PeriodName = ?, Temperature = ?, TemperatureUnit = ?, "
            "PrecipitationProbability = ?, WindSpeed = ?, ShortForecast = ?, RetrievedAt = GETDATE() "
            "WHERE WeatherID = ?",
            *values, row[0],
        )
        return False
    cur.execute(
        "INSERT INTO ResortWeather (ResortID, ForecastStart, PeriodName, Temperature, TemperatureUnit, "
        "PrecipitationProbability, WindSpeed, ShortForecast) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        resort_id, start, *values,
    )
    return True


def main():
    conn = pyodbc.connect(CONN_STR)
    cur = conn.cursor()

    cur.execute("SELECT ResortID, ResortName, ResortCity, ResortState FROM Resort ORDER BY ResortID")
    resorts = cur.fetchall()
    print(f"{len(resorts)} resorts in database")

    coords = load_coords_cache()
    inserted = updated = skipped = 0

    for resort_id, name, city, state in resorts:
        key = str(resort_id)
        try:
            if key not in coords:
                coords[key] = geocode(city, state)
                save_coords_cache(coords)
                time.sleep(PAUSE)

            if not coords[key]:
                print(f"   skipped (location not found): {name}")
                skipped += 1
                continue

            lat, lon = coords[key]
            periods = get_forecast(lat, lon)
            time.sleep(PAUSE)
            if not periods:
                print(f"   skipped (not covered by NOAA): {name}")
                skipped += 1
                continue

            for p in periods:
                if upsert_period(cur, resort_id, p):
                    inserted += 1
                else:
                    updated += 1
            conn.commit()
            print(f"   {name}: {periods[0]['name']} {periods[0]['temperature']}°, {periods[0]['shortForecast']}")

        except requests.RequestException as e:
            # NOAA occasionally hiccups - skip this resort and keep going
            print(f"   skipped (API error): {name} - {e}")
            skipped += 1

    cur.close()
    conn.close()
    print(f"Done. Inserted {inserted}, updated {updated} forecast periods, skipped {skipped} resorts.")


if __name__ == "__main__":
    main()
