from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from resorts import (get_resort_states, search_resorts, get_resort_details, get_resorts_by_ids,
                     get_resort_run_profile, get_resort_weather)
from users import register_user, authenticate_user
from favorites import add_favorite_resort, remove_favorite_resort, get_favorite_resorts
from bookings import create_booking, get_user_bookings, cancel_booking
from preferences import get_user_preference, save_user_preference, get_recommended_resorts
from comparisons import create_comparison, get_user_comparisons

app = FastAPI(title="Ski Resort Explorer API")

# CORS: Cross-Origin Resource Sharing
# Allows the frontend (Vite dev server) to make requests to the backend (FastAPI server)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # the Vite dev server
    allow_methods=["*"],                      # allow GET, POST operations
    allow_headers=["*"],
)

# Every endpoint receives its inputs as query-string parameters, for GET and POST alike.

# ----- Resorts -----
@app.get("/get_resort_states")
def get_resort_states_endpoint():
    return get_resort_states()

@app.get("/search_resorts")
def search_resorts_endpoint(state_name: str = None, search_text: str = None):
    return search_resorts(state_name, search_text)

@app.get("/get_resort_details")
def get_resort_details_endpoint(resort_id: int):
    return get_resort_details(resort_id)

@app.get("/get_resorts_by_ids")
def get_resorts_by_ids_endpoint(resort_ids: str):
    return get_resorts_by_ids(resort_ids)

@app.get("/get_resort_run_profile")
def get_resort_run_profile_endpoint(resort_id: int):
    return get_resort_run_profile(resort_id)

@app.get("/get_resort_weather")
def get_resort_weather_endpoint(resort_id: int):
    return get_resort_weather(resort_id)

# ----- Users -----
@app.post("/register_user")
def register_user_endpoint(first_name: str, last_name: str, email: str, password: str,
                           state: str = None, street: str = None, zip_code: str = None):
    return register_user(first_name, last_name, email, password, state, street, zip_code)

@app.post("/authenticate_user")
def authenticate_user_endpoint(email: str, password: str):
    return authenticate_user(email, password)

# ----- Favorites -----
@app.post("/add_favorite_resort")
def add_favorite_resort_endpoint(user_id: int, resort_id: int):
    return add_favorite_resort(user_id, resort_id)

@app.post("/remove_favorite_resort")
def remove_favorite_resort_endpoint(user_id: int, resort_id: int):
    return remove_favorite_resort(user_id, resort_id)

@app.get("/get_favorite_resorts")
def get_favorite_resorts_endpoint(user_id: int):
    return get_favorite_resorts(user_id)

# ----- Bookings -----
@app.post("/create_booking")
def create_booking_endpoint(user_id: int, resort_id: int, booking_date: str, guest_count: int):
    return create_booking(user_id, resort_id, booking_date, guest_count)

@app.get("/get_user_bookings")
def get_user_bookings_endpoint(user_id: int):
    return get_user_bookings(user_id)

@app.post("/cancel_booking")
def cancel_booking_endpoint(user_id: int, booking_id: int):
    return cancel_booking(user_id, booking_id)

# ----- Preferences + recommendations -----
@app.get("/get_user_preference")
def get_user_preference_endpoint(user_id: int):
    return get_user_preference(user_id)

@app.post("/save_user_preference")
def save_user_preference_endpoint(user_id: int, price_weight: int, snowfall_weight: int, terrain_weight: int,
                                  runs_available_weight: int, distance_from_home_weight: int):
    return save_user_preference(user_id, price_weight, snowfall_weight, terrain_weight,
                                runs_available_weight, distance_from_home_weight)

@app.get("/get_recommended_resorts")
def get_recommended_resorts_endpoint(user_id: int, state_name: str = None, top: int = 12):
    return get_recommended_resorts(user_id, state_name, top)

# ----- Comparisons -----
@app.post("/create_comparison")
def create_comparison_endpoint(user_id: int, resort_ids: str):
    return create_comparison(user_id, resort_ids)

@app.get("/get_user_comparisons")
def get_user_comparisons_endpoint(user_id: int):
    return get_user_comparisons(user_id)
