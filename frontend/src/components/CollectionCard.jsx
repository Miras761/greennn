import React from "react";
import { Link } from "react-router-dom";

export function CollectionCard({ item }) {
  return (
    <Link to={`/c/${item.id}`} className="card">
      <div className="thumb">
        <span className="muted">Collection</span>
      </div>
      <div className="cardBody">
        <div className="spread">
          <div>
            <div className="h2">{item.title}</div>
            <div className="muted">by {item.owner?.name || "Unknown"}</div>
          </div>
          <div className="pill">🗂 {item.modelIds?.length ?? item.itemCount ?? 0}</div>
        </div>
        {item.description ? <div className="muted" style={{ marginTop: 8 }}>{item.description}</div> : null}
      </div>
    </Link>
  );
}
