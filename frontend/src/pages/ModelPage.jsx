import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch, apiUrl } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { GlbViewer } from "../components/GlbViewer.jsx";
import { ErrorBox, Page } from "../components/Layout.jsx";

export default function ModelPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [err, setErr] = useState(null);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);

  const [collections, setCollections] = useState([]);
  const [colErr, setColErr] = useState(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const data = await apiFetch(`/api/collections?ownerId=${user.id}&visibility=all`);
        // backend returns public by default; for "my collections" we will fetch via /api/collections?ownerId=... and we'll also show private if user owns by using auth token.
        // For simplicity: fetch all via /api/collections?ownerId=... and rely on auth token; backend currently only filters public if visibility===public, otherwise returns all.
        setCollections(data.items || []);
      } catch (e) {
        setColErr(e.data?.error || e.message);
      }
    })();
  }, [user]);

  const modelUrl = useMemo(() => (item?.modelUrl ? apiUrl(item.modelUrl) : null), [item]);
  const thumbUrl = useMemo(() => (item?.thumbnailUrl ? apiUrl(item.thumbnailUrl) : null), [item]);

  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        const data = await apiFetch(`/api/models/${id}`);
        const it = data.item;
        it.thumbnailUrl = it.thumbnailUrl;
        it.modelUrl = it.modelUrl;
        setItem(it);
        // fire & forget view
        apiFetch(`/api/models/${id}/view`, { method: "POST" }).catch(() => {});
      } catch (e) {
        setErr(e.data?.error || e.message);
      }
    })();
  }, [id]);

  if (err) {
    return (
      <Page title="Model">
        <ErrorBox>Ошибка: {err}</ErrorBox>
        <div style={{ marginTop: 12 }}><Link className="btn" to="/">Back</Link></div>
      </Page>
    );
  }

  if (!item) return <Page title="Model"><div className="muted">Loading…</div></Page>;

  return (
    <Page title={item.title}>
      <div className="row muted" style={{ marginBottom: 10 }}>
        by <b style={{ color: "var(--text)" }}>{item.owner?.name || "Unknown"}</b>
        <span className="pill">❤ {item.stats?.likes ?? 0}</span>
        <span className="pill">👁 {item.stats?.views ?? 0}</span>
              </div>

      <div className="row" style={{ marginBottom: 12 }}>
        {(item.tags || []).map(t => <span key={t} className="pill">#{t}</span>)}
      </div>

      {modelUrl ? <GlbViewer url={modelUrl} /> : <div className="err">No model file</div>}

      <div style={{ height: 14 }} />

      <div className="card" style={{ padding: 16 }}>
        <div className="spread">
          <div>
            <div className="h2">About</div>
            <div className="muted" style={{ whiteSpace: "pre-wrap" }}>{item.description || "—"}</div>
          </div>

          <div className="row">
            <button
              className="btn primary"
              disabled={!user || busy}
              title={!user ? "Login to like" : "Like"}
              onClick={async () => {
                setBusy(true);
                try {
                  const data = await apiFetch(`/api/models/${id}/like`, { method: "POST" });
                  setLiked(data.liked);
                  // optimistic update
                  setItem(prev => ({
                    ...prev,
                    stats: { ...prev.stats, likes: Math.max(0, (prev.stats?.likes ?? 0) + (data.liked ? 1 : -1)) }
                  }));
                } catch (e) {
                  alert(e.data?.error || e.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {liked ? "Liked" : "Like"}
            </button>

            {thumbUrl ? <a className="btn" href={thumbUrl} target="_blank" rel="noreferrer">Thumbnail</a> : null}
            {modelUrl ? <a className="btn" href={modelUrl} target="_blank" rel="noreferrer">Download .glb</a> : null}

            {user ? (
              <select
                className="input"
                style={{ maxWidth: 260 }}
                defaultValue=""
                onChange={async (e) => {
                  const colId = e.target.value;
                  if (!colId) return;
                  try {
                    await apiFetch(`/api/collections/${colId}/items`, { method: "POST", body: JSON.stringify({ modelId: id }) });
                    alert("Added to collection");
                    e.target.value = "";
                  } catch (err) {
                    alert(err.data?.error || err.message);
                  }
                }}
              >
                <option value="">Add to collection…</option>
                {collections.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            ) : null}

          </div>
        </div>
      </div>

      <div style={{ marginTop: 14 }} className="row">
        <Link className="btn" to="/">Back</Link>

      {(user && (user.id === item.owner?.id || user.role === "admin")) ? (
        <button className="btn" style={{ borderColor: "rgba(255,120,120,.45)" }} onClick={async () => {
          const ok = confirm("Delete this model?");
          if (!ok) return;
          try {
            await apiFetch(`/api/models/${id}`, { method: "DELETE" });
            alert("Deleted");
            window.location.href = "/";
          } catch (e) {
            alert(e.data?.error || e.message);
          }
        }}>Delete</button>
      ) : null}
      </div>
    </Page>
  );
}
