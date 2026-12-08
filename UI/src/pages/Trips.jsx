import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { formatDate, formatMoney, formatPlace, todayISO } from "../format.js";
import { EmptyState, ErrorState, Loading } from "../components/States.jsx";

export default function Trips() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setBookings(await api.getBookings(user.UserID));
    } catch (err) {
      setError(err.message);
    }
  }, [user.UserID]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (b) => {
    setCancellingId(b.BookingID);
    try {
      await api.cancelBooking(user.UserID, b.BookingID);
      setBookings((list) => list.map((x) => (x.BookingID === b.BookingID ? { ...x, Status: "Cancelled" } : x)));
      toast.success(`Cancelled your trip to ${b.ResortName}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancellingId(null);
      setConfirmingId(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (bookings === null) return <Loading label="Loading your trips…" />;

  const today = todayISO();
  const upcoming = bookings.filter((b) => String(b.BookingDate).slice(0, 10) >= today).reverse(); // soonest first
  const past = bookings.filter((b) => String(b.BookingDate).slice(0, 10) < today);

  const renderTrip = (b, canCancel) => (
    <li key={b.BookingID} className={`card trip ${b.Status === "Cancelled" ? "trip-cancelled" : ""}`}>
      <div className="trip-date">
        <span className="trip-month">{formatDate(b.BookingDate, { month: "short" })}</span>
        <span className="trip-day num">{formatDate(b.BookingDate, { day: "numeric" })}</span>
      </div>
      <div className="trip-info">
        <Link to={`/resorts/${b.ResortID}`} className="resort-name">{b.ResortName}</Link>
        <p className="muted small">
          {formatPlace(b)} · {formatDate(b.BookingDate)} · {b.GuestCount} {b.GuestCount === 1 ? "guest" : "guests"}
        </p>
      </div>
      <div className="trip-side">
        <span className={`status status-${b.Status.toLowerCase()}`}>{b.Status}</span>
        <span className="num">{formatMoney(b.TotalCost)}</span>
        {canCancel && b.Status !== "Cancelled" && (
          confirmingId === b.BookingID ? (
            <span className="row-gap">
              <button className="btn btn-small btn-danger" disabled={cancellingId === b.BookingID} onClick={() => handleCancel(b)}>
                {cancellingId === b.BookingID ? "Cancelling…" : "Yes, cancel"}
              </button>
              <button className="btn btn-small btn-ghost" onClick={() => setConfirmingId(null)}>Keep</button>
            </span>
          ) : (
            <button className="btn btn-small btn-ghost" onClick={() => setConfirmingId(b.BookingID)}>Cancel trip</button>
          )
        )}
      </div>
    </li>
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My trips</h1>
          <p className="muted">Your upcoming and past bookings.</p>
        </div>
      </div>

      {bookings.length === 0 ? (
        <EmptyState>
          <p>No trips booked yet.</p>
          <Link className="btn btn-primary" to="/">Find a resort →</Link>
        </EmptyState>
      ) : (
        <>
          <h2 className="list-title">Upcoming</h2>
          {upcoming.length === 0 ? <p className="muted">Nothing coming up.</p> : <ul className="trips">{upcoming.map((b) => renderTrip(b, true))}</ul>}
          {past.length > 0 && (
            <>
              <h2 className="list-title">Past</h2>
              <ul className="trips">{past.map((b) => renderTrip(b, false))}</ul>
            </>
          )}
        </>
      )}
    </>
  );
}
