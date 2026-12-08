import { Link } from "react-router-dom";
import { useCollections } from "../collections.jsx";
import { formatMoney, formatNumber, formatPlace } from "../format.js";

// One resort as a card: key stats + favorite and compare buttons
export default function ResortCard({ resort, matchScore }) {
  const { favoriteIds, toggleFavorite, compareIds, toggleCompare } = useCollections();
  const isFavorite = favoriteIds.has(resort.ResortID);
  const inCompare = compareIds.includes(resort.ResortID);
  const price = formatMoney(resort.ResortPrice);

  return (
    <li className="card resort-card">
      <div className="resort-card-head">
        <div className="resort-card-title">
          <Link to={`/resorts/${resort.ResortID}`} className="resort-name">{resort.ResortName}</Link>
          <p className="muted small">{formatPlace(resort)}</p>
        </div>
        <button
          className={`icon-btn ${isFavorite ? "is-on" : ""}`}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `Remove ${resort.ResortName} from favorites` : `Save ${resort.ResortName} to favorites`}
          onClick={() => toggleFavorite(resort)}
        >
          {isFavorite ? "♥" : "♡"}
        </button>
      </div>

      {matchScore !== undefined && (
        <div className="match">
          <div className="match-bar"><span style={{ width: `${matchScore}%` }} /></div>
          <span className="match-label num">{matchScore}% match</span>
        </div>
      )}

      <dl className="stats">
        <div><dt>Vertical</dt><dd className="num">{formatNumber(resort.ResortVerticalDrop, " ft")}</dd></div>
        <div><dt>Trails</dt><dd className="num">{formatNumber(resort.ResortTrailCount)}</dd></div>
        <div><dt>Acres</dt><dd className="num">{formatNumber(resort.ResortSkiableAcres)}</dd></div>
        <div><dt>Snowfall</dt><dd className="num">{formatNumber(resort.ResortAverageSnowFall, "″")}</dd></div>
      </dl>

      <div className="resort-card-foot">
        <span className={price ? "price num" : "muted small"}>{price ? `${price}/day` : "Price not listed"}</span>
        <div className="row-gap">
          <button className={`btn btn-small ${inCompare ? "btn-on" : "btn-secondary"}`} aria-pressed={inCompare} onClick={() => toggleCompare(resort)}>
            {inCompare ? "✓ Comparing" : "+ Compare"}
          </button>
          <Link className="btn btn-small btn-primary" to={`/resorts/${resort.ResortID}`}>Details</Link>
        </div>
      </div>
    </li>
  );
}
