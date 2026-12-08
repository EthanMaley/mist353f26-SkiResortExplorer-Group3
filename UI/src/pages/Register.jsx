import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, US_STATES } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", state: "", street: "", zipCode: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const user = await api.registerUser(form);
      login(user);
      toast.success(`Account created. Welcome, ${user.UserFirstName}!`);
      navigate("/for-you");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <h1>Create an account</h1>

        <div className="field-row">
          <label className="field">
            <span>First name</span>
            <input required maxLength={50} autoComplete="given-name" value={form.firstName} onChange={update("firstName")} />
          </label>
          <label className="field">
            <span>Last name</span>
            <input required maxLength={50} autoComplete="family-name" value={form.lastName} onChange={update("lastName")} />
          </label>
        </div>
        <label className="field">
          <span>Email</span>
          <input type="email" required maxLength={100} autoComplete="email" value={form.email} onChange={update("email")} />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" required autoComplete="new-password" value={form.password} onChange={update("password")} />
        </label>

        <label className="field">
          <span>Home state <em className="muted">(optional, helps recommend resorts near you)</em></span>
          <select value={form.state} onChange={update("state")}>
            <option value="">Select a state…</option>
            {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <div className="field-row">
          <label className="field">
            <span>Street <em className="muted">(optional)</em></span>
            <input maxLength={150} autoComplete="street-address" value={form.street} onChange={update("street")} />
          </label>
          <label className="field field-narrow">
            <span>ZIP <em className="muted">(optional)</em></span>
            <input maxLength={10} inputMode="numeric" autoComplete="postal-code" value={form.zipCode} onChange={update("zipCode")} />
          </label>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
        <p className="muted center">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
