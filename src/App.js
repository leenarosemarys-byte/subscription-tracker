import { useState, useEffect } from "react";
import "./App.css";

const SERVICES = [
  { name: "Netflix", icon: "🎬", color: "#E50914" },
  { name: "Spotify", icon: "🎵", color: "#1DB954" },
  { name: "Amazon Prime", icon: "📦", color: "#00A8E1" },
  { name: "YouTube Premium", icon: "▶️", color: "#FF0000" },
  { name: "Disney+", icon: "✨", color: "#113CCF" },
  { name: "Apple Music", icon: "🎧", color: "#FC3C44" },
  { name: "Other", icon: "📱", color: "#8B5CF6" },
];

const CYCLES = ["Monthly", "Yearly", "Weekly"];

function daysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function getNextRenewal(dateStr, cycle) {
  const base = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  while (base < today) {
    if (cycle === "Monthly") base.setMonth(base.getMonth() + 1);
    else if (cycle === "Yearly") base.setFullYear(base.getFullYear() + 1);
    else base.setDate(base.getDate() + 7);
  }
  return base.toISOString().split("T")[0];
}

const emptyForm = {
  name: "",
  customName: "",
  icon: "📱",
  color: "#8B5CF6",
  amount: "",
  cycle: "Monthly",
  startDate: new Date().toISOString().split("T")[0],
  notes: "",
};

export default function App() {
  const [subs, setSubs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("subs") || "[]");
    } catch {
      return [];
    }
  });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    localStorage.setItem("subs", JSON.stringify(subs));
  }, [subs]);

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function handleServiceChange(name) {
    const svc = SERVICES.find((s) => s.name === name);
    if (svc) {
      setForm((f) => ({
        ...f,
        name,
        icon: svc.icon,
        color: svc.color,
        customName: "",
      }));
    }
  }

  function handleSubmit() {
    const displayName =
      form.name === "Other" ? form.customName : form.name;
    if (!displayName || !form.amount || !form.startDate) {
      showToast("Please fill all required fields.", "error");
      return;
    }
    const renewal = getNextRenewal(form.startDate, form.cycle);
    const sub = {
      id: editId || Date.now(),
      name: displayName,
      icon: form.icon,
      color: form.color,
      amount: parseFloat(form.amount),
      cycle: form.cycle,
      startDate: form.startDate,
      renewal,
      notes: form.notes,
      active: true,
    };
    if (editId) {
      setSubs((s) => s.map((x) => (x.id === editId ? sub : x)));
      showToast("Subscription updated!");
    } else {
      setSubs((s) => [...s, sub]);
      showToast("Subscription added!");
    }
    setForm(emptyForm);
    setShowForm(false);
    setEditId(null);
  }

  function handleEdit(sub) {
    setForm({
      name: SERVICES.find((s) => s.name === sub.name) ? sub.name : "Other",
      customName: SERVICES.find((s) => s.name === sub.name) ? "" : sub.name,
      icon: sub.icon,
      color: sub.color,
      amount: sub.amount,
      cycle: sub.cycle,
      startDate: sub.startDate,
      notes: sub.notes || "",
    });
    setEditId(sub.id);
    setShowForm(true);
  }

  function handleDelete(id) {
    setSubs((s) => s.filter((x) => x.id !== id));
    showToast("Subscription removed.", "error");
  }

  function toggleActive(id) {
    setSubs((s) =>
      s.map((x) => (x.id === id ? { ...x, active: !x.active } : x))
    );
  }

  const activeSubs = subs.filter((s) => s.active);
  const monthly = activeSubs.reduce((sum, s) => {
    if (s.cycle === "Monthly") return sum + s.amount;
    if (s.cycle === "Yearly") return sum + s.amount / 12;
    if (s.cycle === "Weekly") return sum + s.amount * 4.33;
    return sum;
  }, 0);
  const yearly = monthly * 12;

  const upcoming = [...subs]
    .filter((s) => s.active)
    .sort((a, b) => daysUntil(a.renewal) - daysUntil(b.renewal))
    .slice(0, 3);

  const filtered = subs
    .filter((s) => filter === "All" || (filter === "Active" ? s.active : !s.active))
    .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app">
      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
      )}

      {/* Header */}
      <header className="header">
        <div className="header-left">
          <span className="logo">💳</span>
          <div>
            <h1 className="brand">SubTrack</h1>
            <p className="tagline">All your subscriptions, one place</p>
          </div>
        </div>
        <button className="btn-add" onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); }}>
          + Add Subscription
        </button>
      </header>

      {/* Stats */}
      <section className="stats">
        <div className="stat-card">
          <span className="stat-label">Monthly Spend</span>
          <span className="stat-value">₹{monthly.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Yearly Spend</span>
          <span className="stat-value">₹{yearly.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Subs</span>
          <span className="stat-value">{activeSubs.length}</span>
        </div>
      </section>

      {/* Upcoming Renewals */}
      {upcoming.length > 0 && (
        <section className="upcoming">
          <h2 className="section-title">⏰ Upcoming Renewals</h2>
          <div className="upcoming-list">
            {upcoming.map((s) => {
              const days = daysUntil(s.renewal);
              return (
                <div
                  key={s.id}
                  className={`upcoming-card ${days <= 3 ? "urgent" : days <= 7 ? "soon" : ""}`}
                >
                  <span className="up-icon">{s.icon}</span>
                  <div className="up-info">
                    <span className="up-name">{s.name}</span>
                    <span className="up-date">{new Date(s.renewal).toDateString()}</span>
                  </div>
                  <div className="up-right">
                    <span className="up-days">
                      {days === 0 ? "Today!" : days === 1 ? "Tomorrow!" : `${days} days`}
                    </span>
                    <span className="up-amount">₹{s.amount}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Subscriptions List */}
      <section className="subs-section">
        <div className="subs-header">
          <h2 className="section-title">📋 My Subscriptions</h2>
          <div className="controls">
            <input
              className="search"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="filter-tabs">
              {["All", "Active", "Paused"].map((f) => (
                <button
                  key={f}
                  className={`filter-tab ${filter === f ? "active" : ""}`}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <span className="empty-icon">📭</span>
            <p>No subscriptions yet. Add one to get started!</p>
          </div>
        ) : (
          <div className="sub-list">
            {filtered.map((sub) => {
              const days = daysUntil(sub.renewal);
              return (
                <div key={sub.id} className={`sub-card ${!sub.active ? "paused" : ""}`}>
                  <div className="sub-icon" style={{ background: sub.color + "22", borderColor: sub.color }}>
                    <span>{sub.icon}</span>
                  </div>
                  <div className="sub-info">
                    <span className="sub-name">{sub.name}</span>
                    <span className="sub-meta">
                      {sub.cycle} · Renews {days === 0 ? "Today" : days < 0 ? "Overdue" : `in ${days}d`}
                    </span>
                    {sub.notes && <span className="sub-notes">{sub.notes}</span>}
                  </div>
                  <div className="sub-right">
                    <span className="sub-amount">₹{sub.amount}</span>
                    <div className="sub-actions">
                      <button className="icon-btn" title="Edit" onClick={() => handleEdit(sub)}>✏️</button>
                      <button className="icon-btn" title={sub.active ? "Pause" : "Resume"} onClick={() => toggleActive(sub.id)}>
                        {sub.active ? "⏸" : "▶️"}
                      </button>
                      <button className="icon-btn" title="Delete" onClick={() => handleDelete(sub.id)}>🗑️</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Form */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editId ? "Edit Subscription" : "Add Subscription"}</h2>
              <button className="close-btn" onClick={() => setShowForm(false)}>✕</button>
            </div>

            <div className="form-group">
              <label>Service *</label>
              <select value={form.name} onChange={(e) => handleServiceChange(e.target.value)}>
                <option value="">Select a service</option>
                {SERVICES.map((s) => (
                  <option key={s.name} value={s.name}>{s.icon} {s.name}</option>
                ))}
              </select>
            </div>

            {form.name === "Other" && (
              <div className="form-group">
                <label>Custom Name *</label>
                <input
                  placeholder="e.g. iCloud, Canva..."
                  value={form.customName}
                  onChange={(e) => setForm((f) => ({ ...f, customName: e.target.value }))}
                />
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label>Amount (₹) *</label>
                <input
                  type="number"
                  placeholder="199"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Billing Cycle</label>
                <select value={form.cycle} onChange={(e) => setForm((f) => ({ ...f, cycle: e.target.value }))}>
                  {CYCLES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Start / Last Billed Date *</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Notes (optional)</label>
              <input
                placeholder="e.g. Family plan, shared with friends..."
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>

            <div className="form-actions">
              <button className="btn-cancel" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn-submit" onClick={handleSubmit}>
                {editId ? "Save Changes" : "Add Subscription"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
