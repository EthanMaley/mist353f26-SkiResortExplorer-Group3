"""
Load the Resort table for Group 3 from Wikipedia's
"Comparison of North American ski resorts" table.

Free: no API key, no account, no credit card.

Setup:
    pip install requests pyodbc pandas lxml
"""
import os
import re
from io import StringIO

import pandas as pd
import pyodbc
import requests

# ---------------------------------------------------------------------------
# DATABASE (Group 3) - fill in your login/password, don't commit them to GitHub
# ---------------------------------------------------------------------------
CONN_STR = (
    "Driver={ODBC Driver 18 for SQL Server};"
    "Server=tcp:mist353f26-gorman-server.database.windows.net,1433;"
    "Database=mist353f26group3;"
    "Uid=jgorman04;"
    "Pwd=ADBjp2004;"
    "Encrypt=yes;TrustServerCertificate=no;Connection Timeout=30;"
)

URL = "https://en.wikipedia.org/wiki/Comparison_of_North_American_ski_resorts"
HEADERS = {"User-Agent": "MIST353-Group3-SkiResortExplorer/1.0 (student project)"}
CACHE_FILE = "ski_resorts_wikipedia.html"  # keep a local copy so re-runs don't re-download


def fetch_tables():
    if os.path.exists(CACHE_FILE):
        with open(CACHE_FILE, encoding="utf-8") as f:
            html = f.read()
    else:
        resp = requests.get(URL, headers=HEADERS, timeout=30)
        resp.raise_for_status()
        html = resp.text
        with open(CACHE_FILE, "w", encoding="utf-8") as f:
            f.write(html)
    return pd.read_html(StringIO(html))


def find_column(df, *keywords):
    """Find the column whose header contains all the keywords (case-insensitive)."""
    for col in df.columns:
        name = " ".join(map(str, col)) if isinstance(col, tuple) else str(col)
        if all(k.lower() in name.lower() for k in keywords):
            return col
    return None


def clean_text(value, max_len):
    if pd.isna(value):
        return None
    text = re.sub(r"\[.*?\]", "", str(value)).strip()  # remove footnotes like [12]
    return text[:max_len] or None


def clean_number(value):
    """'2,200 ft[3]' -> 2200.  Returns None if there's no number."""
    if pd.isna(value):
        return None
    text = re.sub(r"\[.*?\]", "", str(value)).replace(",", "")
    match = re.search(r"\d+(\.\d+)?", text)
    return float(match.group()) if match else None


def as_int(value):
    n = clean_number(value)
    return int(n) if n is not None else None


def insert_resort(cur, name, city, state, vertical, acres, trails, lifts, snowfall):
    cur.execute(
        "SELECT ResortID FROM Resort WHERE ResortName = ? AND ISNULL(ResortState, '') = ISNULL(?, '')",
        name, state,
    )
    if cur.fetchone():
        return False  # already loaded
    cur.execute(
        "INSERT INTO Resort (ResortName, ResortCity, ResortState, ResortCountry, "
        "ResortVerticalDrop, ResortSkiableAcres, ResortTrailCount, ResortLiftCount, "
        "ResortAverageSnowFall) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        name, city, state, None, vertical, acres, trails, lifts, snowfall,
    )
    return True


def main():
    tables = fetch_tables()

    # Keep only the resort tables (the ones that have a "Vertical" column)
    resort_tables = [t for t in tables if find_column(t, "vertical") is not None]
    print(f"{len(resort_tables)} resort tables found on the page")

    conn = pyodbc.connect(CONN_STR)
    cur = conn.cursor()
    added = skipped = 0

    for df in resort_tables:
        c_name = find_column(df, "resort")
        c_city = find_column(df, "city")
        c_state = find_column(df, "state") or find_column(df, "province")
        c_vert = find_column(df, "vertical")
        c_acres = find_column(df, "acre")
        c_trails = find_column(df, "trails")
        c_lifts = find_column(df, "lifts")
        c_snow = find_column(df, "snowfall")

        for _, row in df.iterrows():
            name = clean_text(row[c_name], 100) if c_name is not None else None
            if not name:
                continue

            ok = insert_resort(
                cur,
                name,
                clean_text(row[c_city], 50) if c_city is not None else None,
                clean_text(row[c_state], 50) if c_state is not None else None,
                as_int(row[c_vert]) if c_vert is not None else None,
                as_int(row[c_acres]) if c_acres is not None else None,
                as_int(row[c_trails]) if c_trails is not None else None,
                as_int(row[c_lifts]) if c_lifts is not None else None,
                clean_number(row[c_snow]) if c_snow is not None else None,
            )
            if ok:
                added += 1
                print(f"   added: {name}")
            else:
                skipped += 1

        conn.commit()

    cur.close()
    conn.close()
    print(f"Done. Added {added}, skipped {skipped} (already in Resort).")


if __name__ == "__main__":
    main()
