"""
Fill the user-side tables for Group 3 with realistic fake test data:
  SkiResortExplorerUser, UserPreference, Favorite, Booking,
  ResortComparison, ResortComparisonResort

Run load_resorts_wikipedia.py FIRST - everything here links to rows in Resort.

Setup:
    pip install pyodbc faker python-dotenv
"""
import random
from datetime import timedelta

import os
import pyodbc
from dotenv import find_dotenv, load_dotenv
from faker import Faker

# ---------------------------------------------------------------------------
# DATABASE (Group 3) - same login as load_resorts_wikipedia.py, don't commit it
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

NUM_USERS = 50
SEED = 353  # same seed = same fake data every run

fake = Faker("en_US")
Faker.seed(SEED)
random.seed(SEED)


def main():
    conn = pyodbc.connect(CONN_STR)
    cur = conn.cursor()

    cur.execute("SELECT ResortID, ResortPrice FROM Resort")
    resorts = cur.fetchall()
    if not resorts:
        print("No resorts found - run load_resorts_wikipedia.py first.")
        return
    resort_ids = [r[0] for r in resorts]
    resort_price = {r[0]: (float(r[1]) if r[1] is not None else None) for r in resorts}
    print(f"{len(resort_ids)} resorts in database")

    users_added = 0
    for _ in range(NUM_USERS):
        first = fake.first_name()
        last = fake.last_name()
        email = f"{first}.{last}{random.randint(1, 999)}@example.com".lower()

        cur.execute("SELECT UserID FROM SkiResortExplorerUser WHERE UserEmail = ?", email)
        if cur.fetchone():
            continue  # already loaded on a previous run

        # --- User -----------------------------------------------------------
        cur.execute(
            "INSERT INTO SkiResortExplorerUser (UserFirstName, UserLastName, UserEmail, "
            "UserPassword, UserState, UserStreet, UserZipCode) "
            "OUTPUT INSERTED.UserID VALUES (?, ?, ?, ?, ?, ?, ?)",
            first, last, email,
            "ChangeMe123!",  # placeholder - a real app would store a hash
            fake.state_abbr(), fake.street_address(), fake.zipcode(),
        )
        user_id = cur.fetchone()[0]
        users_added += 1

        # --- UserPreference (one per user, weights 1-5) ----------------------
        cur.execute(
            "INSERT INTO UserPreference (UserID, PriceWeight, SnowfallWeight, TerrainWeight, "
            "RunsAvailableWeight, DistanceFromHomeWeight) VALUES (?, ?, ?, ?, ?, ?)",
            user_id, *[random.randint(1, 5) for _ in range(5)],
        )

        # --- Favorites (0-5 different resorts) -------------------------------
        for resort_id in random.sample(resort_ids, k=min(len(resort_ids), random.randint(0, 5))):
            cur.execute(
                "INSERT INTO Favorite (UserID, ResortID, DateAdded) VALUES (?, ?, ?)",
                user_id, resort_id, fake.date_between(start_date="-1y", end_date="today"),
            )

        # --- Bookings (0-3) --------------------------------------------------
        for _ in range(random.randint(0, 3)):
            resort_id = random.choice(resort_ids)
            guests = random.randint(1, 6)
            price = resort_price[resort_id] or random.choice([79, 99, 129, 159, 199, 249])
            booking_date = fake.date_time_between(start_date="-6M", end_date="+4M")
            status = random.choice(["Pending", "Confirmed", "Confirmed", "Cancelled"])
            cur.execute(
                "INSERT INTO Booking (ResortID, UserID, BookingDate, GuestCount, TotalCost, Status) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                resort_id, user_id, booking_date, guests, round(price * guests, 2), status,
            )

        # --- Comparisons (0-2, each with 2-4 resorts) ------------------------
        for _ in range(random.randint(0, 2)):
            cur.execute(
                "INSERT INTO ResortComparison (UserID, DateCreated) "
                "OUTPUT INSERTED.ComparisonID VALUES (?, ?)",
                user_id, fake.date_time_between(start_date="-6M", end_date="now"),
            )
            comparison_id = cur.fetchone()[0]
            for resort_id in random.sample(resort_ids, k=min(len(resort_ids), random.randint(2, 4))):
                cur.execute(
                    "INSERT INTO ResortComparisonResort (ComparisonID, ResortID) VALUES (?, ?)",
                    comparison_id, resort_id,
                )

        print(f"   added: {first} {last}")

    conn.commit()
    cur.close()
    conn.close()
    print(f"Done. Added {users_added} users (plus their preferences, favorites, bookings, comparisons).")


if __name__ == "__main__":
    main()
