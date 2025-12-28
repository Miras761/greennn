import React, { useEffect, useState } from "react";
import { apiFetch, apiUrl } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { ErrorBox, InfoBox, Page } from "../components/Layout.jsx";
import { Link } from "react-router-dom";

export default function Admin() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);
  const [search, setSearch] = useState("");

  async function load() {
    try {
      const data = await apiFetch(`/api/admin/models?search=${encodeURIComponent(search)}`);
      setItems((data.items || []).map(m => ({
        ...m,
        thumbUrl: m.thumbnailUrl ? apiUrl(m.thumbnailUrl) : null,
      })));
    } catch (e) {
      setErr(e.data?.error || e.message);
    }
  }

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    load();
    // eslint-disable-next-line
  }, [user]);

  if (ready && (!user || user.role !== "admin")) {
    return (
      <Page title="Admin">
        <InfoBox>Admin only. Login as <b>Мирас</b> / <b>Админ1234</b>.</InfoBox>
      </Page>
    );
  }

  return (
    <Page title="Admin panel">
      {err ? <ErrorBox>{err}</ErrorBox> : null}

      <div className="row" style={{ marginBottom: 14 }}>
        <input className="input" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn primary" onClick={load}>Refresh</button>
        <Link className="btn" to="/">Home</Link>
      </div>

      <div className="card" style={{ padding: 14 }}>
        <div className="muted">Models: {items.length}</div>
      </div>

      <div style={{ height: 12 }} />

      <div className="grid">
        {items.map(m => (
          <div key={m.id} className="card">
            <div className="thumb">
              {m.thumbUrl ? <img alt={m.title} src={m.thumbUrl} /> : <span className="muted">No thumbnail</span>}
            </div>
            <div className="cardBody">
              <div className="h2">{m.title}</div>
              <div className="muted">Owner: {m.owner?.name || "Unknown"} • {m.visibility}</div>
              <div className="row" style={{ marginTop: 10 }}>
                <Link className="btn" to={`/m/${m.id}`}>Open</Link>
                <button className="btn" style={{ borderColor: "rgba(255,120,120,.45)" }} onClick={async () => {
                  const ok = confirm("Delete model?");
                  if (!ok) return;
                  try {
                    await apiFetch(`/api/admin/models/${m.id}`, { method: "DELETE" });
                    setItems(items.filter(x => x.id !== m.id));
                  } catch (e) {
                    alert(e.data?.error || e.message);
                  }
                }}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {items.length === 0 ? <div className="muted" style={{ marginTop: 18 }}>No models.</div> : null}
    </Page>
  );
}
