import express from "express";
import path from "node:path";
import { usersDb, modelsDb, collectionsDb } from "../db.js";
import { authRequired } from "../middleware/authRequired.js";

const router = express.Router();

function publicUser(u) {
  return { id: u._id, name: u.name, createdAt: u.createdAt };
}

function toThumbUrl(p) {
  if (!p) return null;
  return `/uploads/thumbs/${path.basename(p)}`;
}

function toModelUrl(p) {
  if (!p) return null;
  return `/uploads/models/${path.basename(p)}`;
}

// Get public profile
router.get("/:id", async (req, res) => {
  const u = await usersDb.findOne({ _id: req.params.id });
  if (!u) return res.status(404).json({ error: "NOT_FOUND" });

  const models = (await modelsDb.find({ ownerId: u._id, visibility: "public" }).sort({ createdAt: -1 })) || [];
  const cols =
    (await collectionsDb.find({ ownerId: u._id, visibility: "public" }).sort({ createdAt: -1 })) || [];

  return res.json({
    user: publicUser(u),
    models: models.map((m) => ({
      id: m._id,
      title: m.title,
      tags: m.tags || [],
      createdAt: m.createdAt,
      likes: m.likes || 0,
      views: m.views || 0,
      modelFormat: m.modelFormat || null,
      ownerId: m.ownerId,
      thumbnailUrl: toThumbUrl(m.thumbnailPath),
      modelUrl: toModelUrl(m.modelPath),
    })),
    collections: cols.map((c) => ({
      id: c._id,
      title: c.title,
      description: c.description || "",
      visibility: c.visibility,
      createdAt: c.createdAt,
      itemCount: (c.modelIds || []).length,
      ownerId: c.ownerId,
    })),
  });
});

// Update my profile (nickname)
router.put("/me/profile", authRequired, async (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2 || name.length > 40) return res.status(400).json({ error: "BAD_INPUT" });

  await usersDb.update({ _id: req.user.id }, { $set: { name } });
  const u = await usersDb.findOne({ _id: req.user.id });
  return res.json({
    user: { id: u._id, name: u.name, email: u.email, role: u.role || "user", createdAt: u.createdAt },
  });
});

export default router;
