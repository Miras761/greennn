import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { ErrorBox, InfoBox, Page } from "../components/Layout.jsx";

function bytesToSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export default function Upload() {
  const { user, ready } = useAuth();
  const nav = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [visibility, setVisibility] = useState("public");

  const [modelFile, setModelFile] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);

  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const thumbPreview = useMemo(() => {
    if (!thumbnail) return null;
    return URL.createObjectURL(thumbnail);
  }, [thumbnail]);

  if (ready && !user) {
    return (
      <Page title="Upload">
        <InfoBox>Нужно войти, чтобы загружать модели.</InfoBox>
      </Page>
    );
  }

  return (
    <Page title="Upload model">
      <div className="kicker">GreenDev • 3D gallery</div>
      <div style={{ height: 10 }} />

      <InfoBox>
        Поддерживается <b>.glb</b>. Для превью — PNG/JPG/WebP.
        <div className="small" style={{ marginTop: 6 }}>
          Совет: если модель тяжёлая — упростить полигоны/текстуры, чтобы избежать WebGL “Context Lost”.
        </div>
      </InfoBox>

      <div style={{ height: 14 }} />

      {err ? <ErrorBox>Ошибка: {err}</ErrorBox> : null}

      <div className="formGrid">
        {/* Left: metadata */}
        <div className="card" style={{ padding: 16 }}>
          <div className="sectionTitle">Details</div>

          <div className="row">
            <input
              className="input"
              placeholder="Title (например: Lowpoly Robot)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <textarea
              className="input"
              style={{ minHeight: 130 }}
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <input
              className="input"
              placeholder="Tags: robot, sci-fi, lowpoly"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <select className="input" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="public">Public</option>
              <option value="private">Private (only you)</option>
            </select>
          </div>

          <div className="row" style={{ marginTop: 12 }}>
            <button
              className="btn primary"
              disabled={loading}
              onClick={async () => {
                setErr(null);
                if (!modelFile) { setErr("Выбери .glb файл"); return; }
                if (!title.trim()) { setErr("Введи title"); return; }

                const fd = new FormData();
                fd.append("title", title.trim());
                fd.append("description", description);
                fd.append("tags", tags);
                fd.append("visibility", visibility);
                fd.append("modelFile", modelFile);
                if (thumbnail) fd.append("thumbnail", thumbnail);

                setLoading(true);
                try {
                  const data = await apiFetch("/api/models", { method: "POST", body: fd });
                  nav(`/m/${data.item.id}`);
                } catch (e) {
                  setErr(e.data?.error || e.message);
                } finally {
                  setLoading(false);
                }
              }}
            >
              {loading ? "Uploading…" : "Upload"}
            </button>

            <button
              className="btn"
              disabled={loading}
              onClick={() => { setTitle(""); setDescription(""); setTags(""); setVisibility("public"); setModelFile(null); setThumbnail(null); setErr(null); }}
            >
              Reset
            </button>
          </div>
        </div>

        {/* Right: files */}
        <div className="card" style={{ padding: 16 }}>
          <div className="sectionTitle">Files</div>

          <div className="dropzone">
            <div className="fileRow">
              <div className="fileMeta">
                <div className="fileName">3D model (.glb)</div>
                <div className="fileHint">Один файл .glb • желательно до 50–80 MB</div>
              </div>
              <label className="btn" style={{ cursor: "pointer" }}>
                Choose
                <input
                  style={{ display: "none" }}
                  type="file"
                  accept=".glb"
                  onChange={(e) => setModelFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="small" style={{ marginTop: 10 }}>
              {modelFile ? <>Выбран: <b>{modelFile.name}</b> • {bytesToSize(modelFile.size)}</> : "Файл не выбран."}
            </div>
          </div>

          <div style={{ height: 12 }} />

          <div className="dropzone">
            <div className="fileRow">
              <div className="fileMeta">
                <div className="fileName">Thumbnail (image)</div>
                <div className="fileHint">PNG/JPG/WebP • опционально</div>
              </div>
              <label className="btn" style={{ cursor: "pointer" }}>
                Choose
                <input
                  style={{ display: "none" }}
                  type="file"
                  accept="image/*"
                  onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="small" style={{ marginTop: 10 }}>
              {thumbnail ? <>Выбран: <b>{thumbnail.name}</b> • {bytesToSize(thumbnail.size)}</> : "Картинка не выбрана."}
            </div>

            {thumbPreview ? (
              <div style={{ marginTop: 12 }}>
                <img className="previewImg" alt="thumbnail preview" src={thumbPreview} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Page>
  );
}
