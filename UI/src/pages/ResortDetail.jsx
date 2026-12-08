import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useCollections } from "../collections.jsx";
import { forecastIcon, formatDate, formatMoney, formatNumber, formatPlace, todayISO } from "../format.js";
import { ErrorState, Loading } from "../components/States.jsx";

export default function ResortDetail() {
  const { resortId } = useParams();
  const { user } = useAuth();
  const { favoriteIds, toggleFavorite, compareIds, toggleCompare } = useCollections();
  const navigate = useNavigate();

  const [resort, setResort] = useState(null);
  const [runs, setRuns] = useState([]);
  const [weather, setWeather] = useState([]);
  const [error, setError] = useState("");

  const [tripDate, setTripDate] = useState("");
  const [guests, setGuests] = useState(1);
  const [booking, setBooking] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setResort(null);
    try {
      // Run profile and weather are extras: the page still works if either is missing
      const [details, runResult, weatherResult] = await Promise.all([
        api.getResortDetails(resortId),
        api.getRunProfile(resortId).catch(() => []),
        api.getWeather(resortId).catch(() => []),
      ]);
      setResort(details);
      setRuns(runResult);
      setWeather(weatherResult);
    } catch (err) {
      setError(err.message);
    }
  }, [resortId]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!resort) return <Loading label="Loading resort…" />;

  const id = resort.ResortID;
  const isFavorite = favoriteIds.has(id);
  const inCompare = compareIds.includes(id);
  const price = resort.ResortPrice;
  const estimatedCost = price != null ? price * guests : null;
  const totalRuns = runs.reduce((sum, r) => sum + r.NumOfRuns, 0);
  const retrievedAt = weather[0]?.RetrievedAt;

  const handleBook = async (e) => {
    e.preventDefault();
    setBooking(true);
    try {
      await api.createBooking(user.UserID, id, tripDate, guests);
      toast.success(`Trip to ${resort.ResortName} booked for ${formatDate(tripDate)}`, {
        action: { label: "View trips", onClick: () => navigate("/trips") },
      });
      setTripDate("");
      setGuests(1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBooking(false);
    }
  };

  return (
    <>
      <Link className="back-link" to="/">← Explore</Link>

      <div className="page-header">
        <div>
          <h1>{resort.ResortName}</h1>
          <p className="muted">
            {[resort.ResortStreetAddress, formatPlace(resort), resort.ResortZipCode].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="row-gap">
          <button className={`btn ${isFavorite ? "btn-on" : "btn-secondary"}`} aria-pressed={isFavorite} onClick={() => toggleFavorite(resort)}>
            {isFavorite ? "♥ Saved" : "♡ Save"}
          </button>
          <button className={`btn ${inCompare ? "btn-on" : "btn-secondary"}`} aria-pressed={inCompare} onClick={() => toggleCompare(resort)}>
            {inCompare ? "✓ Comparing" : "+ Compare"}
          </button>
        </div>
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          <section className="card section">
            <h2>Mountain stats</h2>
            <dl className="stats stats-lg">
              <div><dt>Vertical drop</dt><dd className="num">{formatNumber(resort.ResortVerticalDrop, " ft")}</dd></div>
              <div><dt>Trails</dt><dd className="num">{formatNumber(resort.ResortTrailCount)}</dd></div>
              <div><dt>Skiable acres</dt><dd className="num">{formatNumber(resort.ResortSkiableAcres)}</dd></div>
              <div><dt>Lifts</dt><dd className="num">{formatNumber(resort.ResortLiftCount)}</dd></div>
              <div><dt>Avg. snowfall</dt><dd className="num">{formatNumber(resort.ResortAverageSnowFall, "″")}</dd></div>
              <div><dt>Lift ticket</dt><dd className="num">{formatMoney(price) ?? "—"}</dd></div>
            </dl>
          </section>

          <section className="card section">
            <h2>Runs by terrain</h2>
            {runs.length === 0 ? (
              <p className="muted">No run breakdown available for this resort yet.</p>
            ) : (
              <ul className="run-bars">
                {runs.map((r) => (
                  <li key={r.TerrainType}>
                    <span className="run-label">{r.TerrainType}</span>
                    <span className="run-bar"><span style={{ width: `${totalRuns ? (r.NumOfRuns / totalRuns) * 100 : 0}%` }} /></span>
                    <span className="num run-count">{r.NumOfRuns}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card section">
            <div className="section-head">
              <h2>NOAA forecast</h2>
              {retrievedAt && <span className="muted small">Retrieved {formatDate(retrievedAt, { month: "short", day: "numeric", year: "numeric" })}</span>}
            </div>
            {weather.length === 0 ? (
              <p className="muted">No forecast available. NOAA only covers U.S. resorts with a known town.</p>
            ) : (
              <ul className="forecast">
                {weather.map((w) => (
                  <li key={w.ForecastStart} className="forecast-period">
                    <span className="small muted">{w.PeriodName}</span>
                    <span className="forecast-icon" aria-hidden="true">{forecastIcon(w.ShortForecast)}</span>
                    <strong className="num">{w.Temperature}°{w.TemperatureUnit}</strong>
                    <span className="small forecast-text">{w.ShortForecast}</span>
                    {w.PrecipitationProbability != null && <span className="small muted num">💧 {w.PrecipitationProbability}%</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="card section booking-card">
          <h2>Book a trip</h2>
          <form onSubmit={handleBook} className="stack">
            <label className="field">
              <span>Date</span>
              <input type="date" required min={todayISO()} value={tripDate} onChange={(e) => setTripDate(e.target.value)} />
            </label>
            <label className="field">
              <span>Guests</span>
              <input type="number" required min={1} max={20} value={guests} onChange={(e) => setGuests(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
            </label>
            <div className="booking-total">
              <span className="muted">Estimated total</span>
              <strong className="num">{estimatedCost != null ? formatMoney(estimatedCost) : "Price not listed"}</strong>
            </div>
            <button className="btn btn-primary btn-block" disabled={booking}>
              {booking ? "Booking…" : "Book trip"}
            </button>
          </form>
        </aside>
      </div>
    </>
  );
}
