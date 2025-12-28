import React from "react";
import { Link } from "react-router-dom";

export function ModelCard({ item }) {
  return (
    <Link to={`/m/${item.id}`} className="card">
      <div className="thumb">
        {item.thumbnailUrl ? <img alt={item.title} src={item.thumbnailUrl} /> : <span className="muted">No thumbnail</span>}
      </div>
      <div className="cardBody">
        <div className="spread">
          <div>
            <div className="h2">{item.title}</div>
            <div className="muted">by {item.owner?.name || "Unknown"}</div>
          </div>
          <div className="pill">❤ {item.stats?.likes ?? 0}</div>
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          {(item.tags || []).slice(0, 4).map(t => <span key={t} className="pill">#{t}</span>)}
        </div>
      </div>
    </Link>
  );
}
