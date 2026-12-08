import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useCollections } from "../collections.jsx";
import ResortCard from "../components/ResortCard.jsx";
import { EmptyState, ErrorState, Loading } from "../components/States.jsx";

export default function Favorites() {
  const { user } = useAuth();
  const { favoriteIds, favoritesLoaded } = useCollections();
  const [resorts, setResorts] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setResorts(await api.getFavorites(user.UserID));
    } catch (err) {
      setError(err.message);
    }
  }, [user.UserID]);

  useEffect(() => {
    load();
  }, [load]);

  // Hide cards the user un-hearts on this page right away
  const visible = favoritesLoaded ? resorts?.filter((r) => favoriteIds.has(r.ResortID)) : undefined;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Favorites</h1>
          <p className="muted">Resorts you've saved.</p>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : visible === undefined ? (
        <Loading label="Loading favorites…" />
      ) : visible.length === 0 ? (
        <EmptyState>
          <p>You haven't saved any resorts yet.</p>
          <Link className="btn btn-primary" to="/">Explore resorts →</Link>
        </EmptyState>
      ) : (
        <ul className="resort-grid stagger">
          {visible.map((r) => <ResortCard key={r.ResortID} resort={r} />)}
        </ul>
      )}
    </>
  );
}
