# mist353f26-SkiResortExplorer-Group3

Find, compare and book ski resorts: a FastAPI backend over our Azure SQL database (`mist353f26group3`) with a Vite + React frontend.

## One-time setup

1. **Database login:** copy `.env.example` to `.env` in the repo root and fill in the Group 3 login. `.env` is git-ignored, so never commit the password.
2. **Stored procedures:** in Azure Data Studio / VS Code, open `MIST353Tables/AppProcedures.sql`, connect to `mist353f26group3` (not master), highlight the whole file and run it.
3. **Python packages** (from the repo root):
   ```
   pip install -r API/requirements.txt
   ```
4. **Node.js:** install from https://nodejs.org (Mac: `brew install node`), then:
   ```
   cd UI
   npm install
   ```

## Run the app

1. Backend, from the `API` folder: `uvicorn main_apis:app --reload` → http://localhost:8000 (API docs at `/docs`)
2. Frontend, from the `UI` folder: `npm run dev` → http://localhost:5173

Sample users from `load_sample_users.py` all use the password `ChangeMe123!`.

## What's in the app

| Page | What it does |
| --- | --- |
| Log in / Register | Accounts in `SkiResortExplorerUser` (home state is optional) |
| Explore | Search resorts by name/town and filter by state |
| Resort details | Mountain stats, runs by terrain, NOAA forecast, and booking a trip |
| For You | Set preference weights (price, snowfall, terrain, runs, close to home) and get resorts ranked by match score |
| Favorites | Resorts you've saved with the ♥ button |
| My Trips | Upcoming and past bookings; cancel upcoming ones |
| Compare | 2–4 resorts side by side with the best value per row highlighted; save comparisons |

## Project layout

- `API/`: FastAPI endpoints (`main_apis.py`); every endpoint takes query-string parameters
- `UI/`: Vite + React frontend (`src/pages`, `src/api.js`)
- `MIST353Tables/AppProcedures.sql`: stored procedures the API calls
- `MIST353Tables/PopulatingDataGroup3SkiResort/`: table scripts and data loaders (they read the login from `.env`)
