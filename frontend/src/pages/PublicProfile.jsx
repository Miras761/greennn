import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch, apiUrl } from "../lib/api.js";
import { ModelCard } from "../components/ModelCard.jsx";
import { CollectionCard } from "../components/CollectionCard.jsx";
import { ErrorBox, Page } from "../components/Layout.jsx";

export default function PublicProfile() {
  const { id } = useParams();
  const [u, setU] = useState(null);
  const [models, setModels] = useState([]);
  const [collections, setCollections] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        const data = await apiFetch(`/api/users/${id}`);
        setU(data.user);
        setModels((data.models || []).map(m => ({
          id: m.id,
          title: m.title,
          tags: m.tags || [],
          owner: { id, name: data.user?.name || "User" },
          stats: { likes: m.likes || 0, views: m.views || 0 },
          thumbnailUrl: m.thumbnailPath ? apiUrl(`/uploads/thumbs/${m.thumbnailPath.split("/").pop()}`) : null,
          modelFormat: m.modelFormat || null,
        })));
        setCollections((data.collections || []).map(c => ({
          id: c.id,
          title: c.title,
          description: c.description,
          owner: { id, name: data.user?.name || "User" },
          itemCount: c.itemCount,
        })));
      } catch (e) {
        setErr(e.data?.error || e.message);
      }
    })();
  }, [id]);

  if (err) return <Page title="Profile"><ErrorBox>Ошибка: {err}</ErrorBox><div style={{ marginTop: 12 }}><Link className="btn" to="/">Back</Link></div></Page>;
  if (!u) return <Page title="Profile"><div className="muted">Loading…</div></Page>;

  return (
    <Page title={`Profile: ${u.name}`}>
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="pill">User</span>
        <span className="muted">Joined: {String(u.createdAt || "").slice(0, 10)}</span>
      </div>

      <h2 className="h2" style={{ marginTop: 16 }}>Models</h2>
      <div className="grid" style={{ marginTop: 14 }}>
        {models.map(m => <ModelCard key={m.id} item={m} />)}
      </div>
      {models.length === 0 ? <div className="muted" style={{ marginTop: 12 }}>No public models.</div> : null}

      <h2 className="h2" style={{ marginTop: 22 }}>Collections</h2>
      <div className="grid" style={{ marginTop: 14 }}>
        {collections.map(c => <CollectionCard key={c.id} item={c} />)}
      </div>
      {collections.length === 0 ? <div className="muted" style={{ marginTop: 12 }}>No public collections.</div> : null}

      <div style={{ marginTop: 14 }}>
        <Link className="btn" to="/">Back</Link>
      </div>
    </Page>
  );
}
