// "2026-12-20T00:00:00" -> "Sun, Dec 20, 2026"
export function formatDate(value, options = { weekday: "short", month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, options);
}

export function formatNumber(value, suffix = "") {
  if (value === null || value === undefined || value === "") return "—";
  return `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}${suffix}`;
}

export function formatMoney(value) {
  if (value === null || value === undefined) return null;
  return Number(value).toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function formatPlace(resort) {
  return [resort.ResortCity, resort.ResortState].filter(Boolean).join(", ") || "Location unknown";
}

// Today's date as YYYY-MM-DD in the user's own time zone (for <input type="date" min=...>)
export function todayISO() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Pick an emoji for a NOAA short forecast like "Snow Showers Likely"
export function forecastIcon(text = "") {
  const t = text.toLowerCase();
  if (t.includes("snow") || t.includes("flurr") || t.includes("blizzard")) return "❄️";
  if (t.includes("rain") || t.includes("shower") || t.includes("drizzle")) return "🌧️";
  if (t.includes("thunder")) return "⛈️";
  if (t.includes("fog")) return "🌫️";
  if (t.includes("cloud") || t.includes("overcast")) return "☁️";
  if (t.includes("wind")) return "💨";
  if (t.includes("sun") || t.includes("clear")) return "☀️";
  return "🌤️";
}
