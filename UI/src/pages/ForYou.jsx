import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import ResortCard from "../components/ResortCard.jsx";
import { EmptyState, ErrorState, Loading } from "../components/States.jsx";

const FACTORS = [
  { key: "PriceWeight", label: "Low price", hint: "Cheaper lift tickets rank higher" },
  { key: "SnowfallWeight", label: "Snowfall", hint: "More average snowfall" },
  { key: "TerrainWeight", label: "Terrain", hint: "Bigger vertical drop" },
  { key: "RunsAvailableWeight", label: "Runs available", hint: "More trails" },
  { key: "DistanceFromHomeWeight", label: "Close to home", hint: "Resorts in your home state" },
];
const LEVELS = ["Off", "Very low", "Low", "Medium", "High", "Very high"];

export default function ForYou() {
  const { user } = useAuth();
  const [weights, setWeights] = useState(null);
  const [saved, setSaved] = useState(null);
  const [resorts, setResorts] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadRecommendations = useCallback(async () => {
    setResorts(null);
    try {
      setResorts(await api.getRecommendations(user.UserID));
    } catch (err) {
      setError(err.message);
    }
  }, [user.UserID]);

  const load = useCallback(async () => {
    setError("");
    try {
      const pref = await api.getPreference(user.UserID);
      setWeights(pref);
      setSaved(pref);
      await loadRecommendations();
    } catch (err) {
      setError(err.message);
    }
  }, [user.UserID, loadRecommendations]);

  useEffect(() => {
    load();
  }, [load]);

  const changed = weights && saved && FACTORS.some((f) => weights[f.key] !== saved[f.key]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.savePreference(user.UserID, weights);
      setSaved(updated);
      setWeights(updated);
      toast.success("Preferences saved");
      await loadRecommendations();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!weights) return <Loading label="Loading your preferences…" />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>For you</h1>
          <p className="muted">Tell us what matters most and we'll rank every resort for you.</p>
        </div>
      </div>

      <div className="foryou-layout">
        <section className="card section prefs">
          <h2>What matters to you?</h2>
          {FACTORS.map((f) => (
            <label key={f.key} className="pref">
              <span className="pref-head">
                <strong>{f.label}</strong>
                <span className="muted small num">{LEVELS[weights[f.key]]}</span>
              </span>
              <input type="range" min={0} max={5} step={1} value={weights[f.key]}
                onChange={(e) => setWeights({ ...weights, [f.key]: Number(e.target.value) })} />
              <span className="muted small">{f.hint}</span>
            </label>
          ))}
          {!user.UserState && (
            <p className="small muted">Tip: "Close to home" needs a home state on your account. Without one it counts the same for every resort.</p>
          )}
          <button className="btn btn-primary btn-block" disabled={!changed || saving} onClick={handleSave}>
            {saving ? "Saving…" : changed ? "Save & update matches" : "Saved"}
          </button>
        </section>

        <section>
          {resorts === null ? (
            <Loading label="Ranking resorts…" />
          ) : resorts.length === 0 ? (
            <EmptyState>No resorts to recommend yet.</EmptyState>
          ) : (
            <ul className="resort-grid stagger">
              {resorts.map((r) => <ResortCard key={r.ResortID} resort={r} matchScore={r.MatchScore} />)}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
