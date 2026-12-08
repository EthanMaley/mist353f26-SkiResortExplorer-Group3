import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import ResortCard from "../components/ResortCard.jsx";
import { EmptyState, ErrorState, Loading } from "../components/States.jsx";

const PAGE_SIZE = 30;

export default function Explore() {
  const { user } = useAuth();
  const [states, setStates] = useState([]);
  const [stateName, setStateName] = useState(user.UserState || "");
  const [searchText, setSearchText] = useState("");
  const [query, setQuery] = useState(""); // searchText, debounced
  const [resorts, setResorts] = useState(null);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getStates().then(setStates).catch(() => {});
  }, []);

  // Wait until the user stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setQuery(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const load = useCallback(async () => {
    setError("");
    setResorts(null);
    setShown(PAGE_SIZE);
    try {
      setResorts(await api.searchResorts(stateName || null, query || null));
    } catch (err) {
      setError(err.message);
    }
  }, [stateName, query]);

  useEffect(() => {
    load();
  }, [load]);

  // If the user's home state has no resorts, fall back to "All states"
  useEffect(() => {
    if (states.length && stateName && !states.some((s) => s.ResortState === stateName)) setStateName("");
  }, [states, stateName]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Explore resorts</h1>
          <p className="muted">Search by name or town, or filter by state.</p>
        </div>
      </div>

      <div className="filters">
        <label className="field">
          <span>Search</span>
          <input type="search" placeholder="e.g. Vail, Mountain, Park City" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        </label>
        <label className="field field-narrow-lg">
          <span>State</span>
          <select value={stateName} onChange={(e) => setStateName(e.target.value)}>
            <option value="">All states</option>
            {states.map((s) => (
              <option key={s.ResortState} value={s.ResortState}>
                {s.ResortState} ({s.ResortCount})
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : resorts === null ? (
        <Loading label="Finding resorts…" />
      ) : resorts.length === 0 ? (
        <EmptyState>No resorts match that search.</EmptyState>
      ) : (
        <>
          <p className="muted small result-count">{resorts.length.toLocaleString()} resorts</p>
          <ul className="resort-grid stagger">
            {resorts.slice(0, shown).map((r) => <ResortCard key={r.ResortID} resort={r} />)}
          </ul>
          {shown < resorts.length && (
            <div className="center load-more">
              <button className="btn btn-secondary" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show more ({resorts.length - shown} left)
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
