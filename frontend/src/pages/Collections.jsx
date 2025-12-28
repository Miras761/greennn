import React, { useEffect, useState } from "react";
import { apiFetch } from "../lib/api.js";
import { CollectionCard } from "../components/CollectionCard.jsx";
import { ErrorBox, Page } from "../components/Layout.jsx";

export default function Collections() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiFetch("/api/collections");
        setItems(data.items || []);
      } catch (e) {
        setErr(e.data?.error || e.message);
      }
    })();
  }, []);

  return (
    <Page title="Collections">
      {err ? <ErrorBox>{err}</ErrorBox> : null}
      <div className="grid" style={{ marginTop: 14 }}>
        {items.map(it => <CollectionCard key={it.id} item={it} />)}
      </div>
      {items.length === 0 ? <div className="muted" style={{ marginTop: 18 }}>No public collections yet.</div> : null}
    </Page>
  );
}
