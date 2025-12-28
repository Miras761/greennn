import React, { useEffect, useState } from "react";
import { apiFetch, apiUrl } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { ModelCard } from "../components/ModelCard.jsx";
import { CollectionCard } from "../components/CollectionCard.jsx";
import { ErrorBox, InfoBox, Page } from "../components/Layout.jsx";
import { Link } from "react-router-dom";

export default function Me() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState([]);
  const [collections, setCollections] = useState([]);
  const [err, setErr] = useState(null);
  const [name, setName] = useState("");
  const [colTitle, setColTitle] = useState("");
  const [colDesc, setColDesc] = useState("");
  const [colVis, setColVis] = useState("public");

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    (async () => {
      try {
        const data = await apiFetch("/api/models/_mine/list");
        setItems((data.items || []).map(it => ({
          ...it,
          thumbnailUrl: it.thumbnailUrl ? apiUrl(it.thumbnailUrl) : null,
        })));
      } catch (e) {
        setErr(e.data?.error || e.message);
      }
    })();

    (async () => {
      try {
        const data = await apiFetch(`/api/collections?ownerId=${user.id}&visibility=all`);
        setCollections(data.items || []);
      } catch (e) {
        // ignore
      }
    })();
  }, [user]);

  if (ready && !user) {
    return (
      <Page title="Profile">
        <InfoBox>Нужно войти.</InfoBox>
      </Page>
    );
  }

  return (
    <Page title="Profile">
      {err ? <ErrorBox>{err}</ErrorBox> : null}

      <div className="card" style={{ padding: 16, maxWidth: 720 }}>
        <div className="h2">My profile</div>
        <div className="row" style={{ marginTop: 10 }}>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nickname" />
          <button className="btn primary" onClick={async () => {
            try {
              const data = await apiFetch("/api/users/me/profile", { method: "PUT", body: JSON.stringify({ name }) });
              alert("Saved");
              // refresh page
              window.location.reload();
            } catch (e) {
              alert(e.data?.error || e.message);
            }
          }}>Save</button>
        </div>
        <div className="row muted" style={{ marginTop: 10 }}>
          <span className="pill">{user?.role || "user"}</span>
          <Link className="btn" to={`/u/${user?.id}`}>Public profile</Link>
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="spread" style={{ alignItems: "baseline" }}>
        <h2 className="h2">My collections</h2>
        <Link className="btn" to="/collections">All public collections</Link>
      </div>

      <div className="card" style={{ padding: 16, maxWidth: 720, marginTop: 12 }}>
        <div className="row">
          <input className="input" placeholder="Collection title" value={colTitle} onChange={(e) => setColTitle(e.target.value)} />
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <textarea className="input" style={{ minHeight: 90 }} placeholder="Description" value={colDesc} onChange={(e) => setColDesc(e.target.value)} />
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <select className="input" value={colVis} onChange={(e) => setColVis(e.target.value)}>
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
          <button className="btn primary" onClick={async () => {
            if (!colTitle.trim()) { alert("Title required"); return; }
            try {
              const data = await apiFetch("/api/collections", { method: "POST", body: JSON.stringify({ title: colTitle.trim(), description: colDesc, visibility: colVis }) });
              setCollections([data.item, ...collections]);
              setColTitle(""); setColDesc(""); setColVis("public");
            } catch (e) {
              alert(e.data?.error || e.message);
            }
          }}>Create</button>
        </div>
      </div>

      <div className="grid" style={{ marginTop: 14 }}>
        {collections.map(c => <CollectionCard key={c.id} item={c} />)}
      </div>
      {collections.length === 0 ? <div className="muted" style={{ marginTop: 10 }}>No collections yet.</div> : null}

      <h2 className="h2" style={{ marginTop: 22 }}>My models</h2>
      <div className="grid" style={{ marginTop: 14 }}>
        {items.map(it => <ModelCard key={it.id} item={it} />)}
      </div>
      {items.length === 0 ? <div className="muted" style={{ marginTop: 18 }}>Пока пусто. Загрузи первую модель.</div> : null}
    </Page>
  );
}
