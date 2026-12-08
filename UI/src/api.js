// All API calls go to the FastAPI backend on localhost:8000.
// Every endpoint takes its inputs as query-string parameters (GET and POST alike).
const API_BASE_URL = "http://localhost:8000";

async function callApi(method, path, params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")
  ).toString();

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}${query ? `?${query}` : ""}`, { method });
  } catch {
    throw new Error("Can't reach the API. Is the backend running on localhost:8000?");
  }

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = typeof body.detail === "string" ? body.detail : "";
    } catch {
      /* response wasn't JSON */
    }
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.json();
}

export const api = {
  // Resorts
  getStates: () => callApi("GET", "/get_resort_states"),
  searchResorts: (stateName, searchText) => callApi("GET", "/search_resorts", { state_name: stateName, search_text: searchText }),
  getResortDetails: (resortId) => callApi("GET", "/get_resort_details", { resort_id: resortId }),
  getResortsByIds: (ids) => callApi("GET", "/get_resorts_by_ids", { resort_ids: ids.join(",") }),
  getRunProfile: (resortId) => callApi("GET", "/get_resort_run_profile", { resort_id: resortId }),
  getWeather: (resortId) => callApi("GET", "/get_resort_weather", { resort_id: resortId }),

  // Users
  registerUser: (f) =>
    callApi("POST", "/register_user", {
      first_name: f.firstName, last_name: f.lastName, email: f.email, password: f.password,
      state: f.state, street: f.street, zip_code: f.zipCode,
    }),
  authenticateUser: (email, password) => callApi("POST", "/authenticate_user", { email, password }),

  // Favorites
  addFavorite: (userId, resortId) => callApi("POST", "/add_favorite_resort", { user_id: userId, resort_id: resortId }),
  removeFavorite: (userId, resortId) => callApi("POST", "/remove_favorite_resort", { user_id: userId, resort_id: resortId }),
  getFavorites: (userId) => callApi("GET", "/get_favorite_resorts", { user_id: userId }),

  // Bookings
  createBooking: (userId, resortId, bookingDate, guestCount) =>
    callApi("POST", "/create_booking", { user_id: userId, resort_id: resortId, booking_date: bookingDate, guest_count: guestCount }),
  getBookings: (userId) => callApi("GET", "/get_user_bookings", { user_id: userId }),
  cancelBooking: (userId, bookingId) => callApi("POST", "/cancel_booking", { user_id: userId, booking_id: bookingId }),

  // Preferences + recommendations
  getPreference: (userId) => callApi("GET", "/get_user_preference", { user_id: userId }),
  savePreference: (userId, w) =>
    callApi("POST", "/save_user_preference", {
      user_id: userId, price_weight: w.PriceWeight, snowfall_weight: w.SnowfallWeight, terrain_weight: w.TerrainWeight,
      runs_available_weight: w.RunsAvailableWeight, distance_from_home_weight: w.DistanceFromHomeWeight,
    }),
  getRecommendations: (userId, stateName) => callApi("GET", "/get_recommended_resorts", { user_id: userId, state_name: stateName }),

  // Comparisons
  createComparison: (userId, ids) => callApi("POST", "/create_comparison", { user_id: userId, resort_ids: ids.join(",") }),
  getComparisons: (userId) => callApi("GET", "/get_user_comparisons", { user_id: userId }),
};

export const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia",
  "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland",
  "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania",
  "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington",
  "West Virginia", "Wisconsin", "Wyoming",
];
