import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch, apiUrl } from "../lib/api.js";
import { ModelCard } from "../components/ModelCard.jsx";
import { ErrorBox, Page } from "../components/Layout.jsx";
import { useAuth } from "../lib/auth.jsx";

export default function CollectionPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [models, setModels] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        const data = await apiFetch(`/api/collections/${id}`);
        setItem(data.item);
        setModels((data.models || []).map(m => ({
          id: m.id,
          title: m.title,
          tags: m.tags || [],
          createdAt: m.createdAt,
          owner: { id: m.ownerId, name: data.item?.owner?.name || "Unknown" },
          stats: { likes: m.likes || 0, views: m.views || 0 },
          thumbnailUrl: m.thumbnailPath ? apiUrl(`/uploads/thumbs/${m.thumbnailPath.split("/").pop()}`) : null,
          modelFormat: m.modelFormat || null,
        })));
      } catch (e) {
        setErr(e.data?.error || e.message);
      }
    })();
  }, [id]);

  if (err) return <Page title="Collection"><ErrorBox>Ошибка: {err}</ErrorBox><div style={{ marginTop: 12 }}><Link className="btn" to="/">Back</Link></div></Page>;
  if (!item) return <Page title="Collection"><div className="muted">Loading…</div></Page>;

  const canEdit = user && (user.id === item.owner?.id || user.role === "admin");

  return (
    <Page title={item.title}>
      <div className="row muted" style={{ marginBottom: 10 }}>
        by <b style={{ color: "var(--text)" }}>{item.owner?.name || "Unknown"}</b>
        <span className="pill">{item.visibility}</span>
        <span className="pill">🗂 {item.modelIds?.length ?? 0}</span>
      </div>

      {item.description ? <div className="card" style={{ padding: 16, marginBottom: 14 }}><div className="muted" style={{ whiteSpace: "pre-wrap" }}>{item.description}</div></div> : null}

      <div className="grid" style={{ marginTop: 14 }}>
        {models.map(m => <ModelCard key={m.id} item={m} />)}
      </div>

      <div style={{ marginTop: 14 }} className="row">
        <Link className="btn" to="/">Back</Link>
        {canEdit ? (
          <button className="btn" style={{ borderColor: "rgba(255,120,120,.45)" }} onClick={async () => {
            const ok = confirm("Delete this collection?");
            if (!ok) return;
            try {
              await apiFetch(`/api/collections/${id}`, { method: "DELETE" });
              alert("Deleted");
              window.location.href = "/collections";
            } catch (e) {
              alert(e.data?.error || e.message);
            }
          }}>Delete collection</button>
        ) : null}
      </div>
    </Page>
  );
}
