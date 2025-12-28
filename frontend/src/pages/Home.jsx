import React, { useEffect, useMemo, useState } from "react";
import { apiFetch, apiUrl } from "../lib/api.js";
import { ModelCard } from "../components/ModelCard.jsx";
import { ErrorBox, InfoBox, Page } from "../components/Layout.jsx";

export default function Home() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [loading, setLoading] = useState(true);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (sort) p.set("sort", sort);
    return p.toString() ? `?${p.toString()}` : "";
  }, [search, sort]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const data = await apiFetch(`/api/models${query}`);
        setItems((data.items || []).map(it => ({
          ...it,
          thumbnailUrl: it.thumbnailUrl ? apiUrl(it.thumbnailUrl) : null,
        })));
      } catch (e) {
        setErr(e.data?.error || e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [query]);

  return (
    <Page title="Discover">
      <div className="row" style={{ marginBottom: 14 }}>
        <input
          className="input"
          placeholder="Search models, tags…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input" style={{ maxWidth: 220 }} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Recent</option>
          <option value="popular">Popular</option>
        </select>
      </div>

      <InfoBox>
        Это учебный проект GreenDev (не связан с Sketchfab). Загрузи свой <b>.glb</b> и превью — и он появится в ленте.
      </InfoBox>

      <div style={{ height: 14 }} />

      {err ? <ErrorBox>Ошибка: {err}</ErrorBox> : null}
      {loading ? <div className="muted">Loading…</div> : null}

      <div className="grid" style={{ marginTop: 14 }}>
        {items.map(it => <ModelCard key={it.id} item={it} />)}
      </div>

      {!loading && items.length === 0 ? (
        <div className="muted" style={{ marginTop: 18 }}>
          Пока нет публичных моделей. Будь первым — нажми <b>Upload</b>.
        </div>
      ) : null}
    </Page>
  );
}
