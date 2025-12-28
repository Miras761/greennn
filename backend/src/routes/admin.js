import express from "express";
import path from "node:path";
import fs from "node:fs";
import { adminRequired } from "../middleware/adminRequired.js";
import { modelsDb, usersDb } from "../db.js";

const router = express.Router();

function toThumbUrl(p) {
  if (!p) return null;
  return `/uploads/thumbs/${path.basename(p)}`;
}

function publicModelRow(m, owner) {
  return {
    id: m._id,
    title: m.title,
    visibility: m.visibility,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
    modelFormat: m.modelFormat || null,
    owner: owner ? { id: owner._id, name: owner.name } : { id: m.ownerId, name: "Unknown" },
    stats: { likes: m.likes || 0, views: m.views || 0, downloads: m.downloads || 0 },
    thumbnailUrl: toThumbUrl(m.thumbnailPath),
  };
}

router.get("/models", adminRequired, async (req, res) => {
  const search = String(req.query.search || "").trim().toLowerCase();
  const items = await modelsDb.find({}).sort({ createdAt: -1 });
  const filtered = search
    ? items.filter(
        (m) =>
          (m.title || "").toLowerCase().includes(search) ||
          (m.description || "").toLowerCase().includes(search) ||
          (m.tags || []).some((t) => String(t).toLowerCase().includes(search))
      )
    : items;

  const owners = await Promise.all(filtered.map((p) => usersDb.findOne({ _id: p.ownerId })));
  res.json({ items: filtered.map((m, i) => publicModelRow(m, owners[i])) });
});

router.delete("/models/:id", adminRequired, async (req, res) => {
  const model = await modelsDb.findOne({ _id: req.params.id });
  if (!model) return res.status(404).json({ error: "NOT_FOUND" });

  if (model.modelPath && fs.existsSync(model.modelPath)) fs.unlinkSync(model.modelPath);
  if (model.thumbnailPath && fs.existsSync(model.thumbnailPath)) fs.unlinkSync(model.thumbnailPath);

  await modelsDb.remove({ _id: model._id }, { multi: false });
  res.json({ ok: true });
});

export default router;
