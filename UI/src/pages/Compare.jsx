import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { MAX_COMPARE, useCollections } from "../collections.jsx";
import { formatDate, formatMoney, formatNumber, formatPlace } from "../format.js";
import { EmptyState, ErrorState, Loading } from "../components/States.jsx";

// Each row of the comparison table. "best" says whether higher or lower wins.
const ROWS = [
  { key: "ResortPrice", label: "Lift ticket", best: "low", format: (v) => formatMoney(v) ?? "—" },
  { key: "ResortAverageSnowFall", label: "Avg. snowfall", best: "high", format: (v) => formatNumber(v, "″") },
  { key: "ResortVerticalDrop", label: "Vertical drop", best: "high", format: (v) => formatNumber(v, " ft") },
  { key: "ResortTrailCount", label: "Trails", best: "high", format: (v) => formatNumber(v) },
  { key: "ResortSkiableAcres", label: "Skiable acres", best: "high", format: (v) => formatNumber(v) },
  { key: "ResortLiftCount", label: "Lifts", best: "high", format: (v) => formatNumber(v) },
];

function bestValue(resorts, row) {
  const values = resorts.map((r) => r[row.key]).filter((v) => v !== null && v !== undefined);
  if (values.length < 2) return null; // nothing to compare against
  return row.best === "low" ? Math.min(...values) : Math.max(...values);
}

export default function Compare() {
  const { user } = useAuth();
  const { compareIds, setCompareIds, toggleCompare } = useCollections();
  const [resorts, setResorts] = useState(null);
  const [saved, setSaved] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    if (compareIds.length === 0) {
      setResorts([]);
      return;
    }
    try {
      const rows = await api.getResortsByIds(compareIds);
      // Keep the order the user added them in
      setResorts(compareIds.map((id) => rows.find((r) => r.ResortID === id)).filter(Boolean));
    } catch (err) {
      setError(err.message);
    }
  }, [compareIds]);

  const loadSaved = useCallback(() => {
    api.getComparisons(user.UserID).then(setSaved).catch(() => {});
  }, [user.UserID]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(loadSaved, [loadSaved]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.createComparison(user.UserID, compareIds);
      toast.success("Comparison saved");
      loadSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openSaved = (c) => setCompareIds(c.ResortIDs.split(",").map(Number).slice(0, MAX_COMPARE));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Compare resorts</h1>
          <p className="muted">Up to {MAX_COMPARE} resorts side by side. The best value in each row is highlighted.</p>
        </div>
        {compareIds.length > 0 && (
          <div className="row-gap">
            <button className="btn btn-ghost" onClick={() => setCompareIds([])}>Clear</button>
            <button className="btn btn-primary" disabled={compareIds.length < 2 || saving} onClick={handleSave}>
              {saving ? "Saving…" : "Save comparison"}
            </button>
          </div>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : resorts === null ? (
        <Loading label="Loading resorts…" />
      ) : resorts.length === 0 ? (
        <EmptyState>
          <p>Nothing to compare yet. Tap <strong>+ Compare</strong> on any resort to add it here.</p>
          <Link className="btn btn-primary" to="/">Explore resorts →</Link>
        </EmptyState>
      ) : (
        <div className="table-wrap card">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Stat</span></th>
                {resorts.map((r) => (
                  <th key={r.ResortID} scope="col">
                    <Link to={`/resorts/${r.ResortID}`} className="resort-name">{r.ResortName}</Link>
                    <span className="block muted small normal-case">{formatPlace(r)}</span>
                    <button className="btn btn-ghost btn-small remove" onClick={() => toggleCompare(r)}>Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const best = bestValue(resorts, row);
                return (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    {resorts.map((r) => {
                      const isBest = best !== null && Number(r[row.key]) === Number(best);
                      return (
                        <td key={r.ResortID} className={`num ${isBest ? "best" : ""}`}>
                          {row.format(r[row.key])}
                          {isBest && <span className="sr-only"> (best)</span>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {resorts.length === 1 && <p className="muted small table-note">Add at least one more resort to compare.</p>}
        </div>
      )}

      {saved.length > 0 && (
        <section className="saved">
          <h2 className="list-title">Saved comparisons</h2>
          <ul className="list card">
            {saved.map((c) => (
              <li key={c.ComparisonID} className="list-row">
                <div>
                  <strong>{c.ResortNames}</strong>
                  <p className="muted small">{formatDate(c.DateCreated)}</p>
                </div>
                <button className="btn btn-secondary btn-small" onClick={() => openSaved(c)}>Open</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
