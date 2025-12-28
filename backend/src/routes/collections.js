import express from "express";
import path from "node:path";
import { z } from "zod";
import { collectionsDb, modelsDb, usersDb } from "../db.js";
import { authRequired } from "../middleware/authRequired.js";
import { verifyToken } from "../auth.js";

const router = express.Router();

function toThumbUrl(p) {
  if (!p) return null;
  return `/uploads/thumbs/${path.basename(p)}`;
}
function toModelUrl(p) {
  if (!p) return null;
  return `/uploads/models/${path.basename(p)}`;
}

function canReadCollection(req, col) {
  if (col.visibility === "public") return true;
  const uid = req.user?.id;
  if (uid && col.ownerId === uid) return true;
  if (uid && req.user?.role === "admin") return true;
  return false;
}

function canEditCollection(req, col) {
  const uid = req.user?.id;
  if (!uid) return false;
  if (col.ownerId === uid) return true;
  if (req.user?.role === "admin") return true;
  return false;
}

async function publicCollection(col) {
  const owner = await usersDb.findOne({ _id: col.ownerId });
  return {
    id: col._id,
    title: col.title,
    description: col.description || "",
    visibility: col.visibility,
    createdAt: col.createdAt,
    updatedAt: col.updatedAt,
    owner: owner ? { id: owner._id, name: owner.name } : { id: col.ownerId, name: "Unknown" },
    modelIds: col.modelIds || [],
  };
}

// Optional auth helper
function attachUserIfToken(req) {
  const header = req.headers.authorization || "";
  const [kind, token] = header.split(" ");
  if (kind !== "Bearer" || !token) return;
  try {
    const secret = process.env.JWT_SECRET || "dev_secret_change_me";
    req.user = verifyToken(token, secret);
  } catch {}
}

const CreateSchema = z.object({
  title: z.string().min(2).max(80),
  description: z.string().max(2000).optional().default(""),
  visibility: z.enum(["public", "private"]).optional().default("public"),
});

router.get("/", async (req, res) => {
  attachUserIfToken(req);

  const ownerId = String(req.query.ownerId || "").trim();
  const visibility = String(req.query.visibility || "public").toLowerCase(); // public | all

  // Default: only public collections
  const q = { visibility: "public" };

  // If caller asks for all and is authenticated, allow returning their own private collections too
  if (visibility === "all") {
    if (!req.user) return res.status(401).json({ error: "AUTH_REQUIRED" });

    // If ownerId specified: allow owner to see their own; admin can see any owner's all
    if (ownerId) {
      if (req.user.role !== "admin" && req.user.id !== ownerId) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      delete q.visibility;
      q.ownerId = ownerId;
    } else {
      // no ownerId => return only my collections for safety
      delete q.visibility;
      q.ownerId = req.user.id;
    }
  } else {
    // public listing
    if (ownerId) q.ownerId = ownerId;
  }

  const items = await collectionsDb.find(q).sort({ createdAt: -1 });
  const payload = await Promise.all(items.map(publicCollection));
  res.json({ items: payload });
});

router.post("/", authRequired, async (req, res) => {
  const parsed = CreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_INPUT", details: parsed.error.flatten() });

  const now = new Date().toISOString();
  const col = await collectionsDb.insert({
    ownerId: req.user.id,
    title: parsed.data.title,
    description: parsed.data.description || "",
    visibility: parsed.data.visibility,
    modelIds: [],
    createdAt: now,
    updatedAt: now,
  });

  res.status(201).json({ item: await publicCollection(col) });
});

router.get("/:id", async (req, res) => {
  attachUserIfToken(req);

  const col = await collectionsDb.findOne({ _id: req.params.id });
  if (!col) return res.status(404).json({ error: "NOT_FOUND" });

  if (!canReadCollection(req, col)) return res.status(403).json({ error: "FORBIDDEN" });

  const item = await publicCollection(col);
  const models = await modelsDb.find({ _id: { $in: item.modelIds } });

  // keep order
  const map = new Map(models.map((m) => [m._id, m]));
  const ordered = item.modelIds.map((id) => map.get(id)).filter(Boolean);

  res.json({
    item,
    models: ordered.map((m) => ({
      id: m._id,
      title: m.title,
      tags: m.tags || [],
      createdAt: m.createdAt,
      likes: m.likes || 0,
      views: m.views || 0,
      modelFormat: m.modelFormat || null,
      ownerId: m.ownerId,
      visibility: m.visibility,
      thumbnailUrl: toThumbUrl(m.thumbnailPath),
      modelUrl: toModelUrl(m.modelPath),
    })),
  });
});

const UpdateSchema = z.object({
  title: z.string().min(2).max(80).optional(),
  description: z.string().max(2000).optional(),
  visibility: z.enum(["public", "private"]).optional(),
});

router.put("/:id", authRequired, async (req, res) => {
  const col = await collectionsDb.findOne({ _id: req.params.id });
  if (!col) return res.status(404).json({ error: "NOT_FOUND" });
  if (!canEditCollection(req, col)) return res.status(403).json({ error: "FORBIDDEN" });

  const parsed = UpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_INPUT", details: parsed.error.flatten() });

  const patch = { ...parsed.data, updatedAt: new Date().toISOString() };
  await collectionsDb.update({ _id: col._id }, { $set: patch });
  const updated = await collectionsDb.findOne({ _id: col._id });
  res.json({ item: await publicCollection(updated) });
});

router.delete("/:id", authRequired, async (req, res) => {
  const col = await collectionsDb.findOne({ _id: req.params.id });
  if (!col) return res.status(404).json({ error: "NOT_FOUND" });
  if (!canEditCollection(req, col)) return res.status(403).json({ error: "FORBIDDEN" });

  await collectionsDb.remove({ _id: col._id }, { multi: false });
  res.json({ ok: true });
});

router.post("/:id/items", authRequired, async (req, res) => {
  const col = await collectionsDb.findOne({ _id: req.params.id });
  if (!col) return res.status(404).json({ error: "NOT_FOUND" });
  if (!canEditCollection(req, col)) return res.status(403).json({ error: "FORBIDDEN" });

  const modelId = String(req.body?.modelId || "").trim();
  if (!modelId) return res.status(400).json({ error: "BAD_INPUT" });

  const model = await modelsDb.findOne({ _id: modelId });
  if (!model) return res.status(404).json({ error: "MODEL_NOT_FOUND" });

  const ids = new Set(col.modelIds || []);
  ids.add(modelId);

  await collectionsDb.update(
    { _id: col._id },
    { $set: { modelIds: [...ids], updatedAt: new Date().toISOString() } }
  );
  const updated = await collectionsDb.findOne({ _id: col._id });
  res.json({ item: await publicCollection(updated) });
});

router.delete("/:id/items/:modelId", authRequired, async (req, res) => {
  const col = await collectionsDb.findOne({ _id: req.params.id });
  if (!col) return res.status(404).json({ error: "NOT_FOUND" });
  if (!canEditCollection(req, col)) return res.status(403).json({ error: "FORBIDDEN" });

  const modelId = String(req.params.modelId || "").trim();
  const ids = (col.modelIds || []).filter((x) => x !== modelId);

  await collectionsDb.update({ _id: col._id }, { $set: { modelIds: ids, updatedAt: new Date().toISOString() } });
  const updated = await collectionsDb.findOne({ _id: col._id });
  res.json({ item: await publicCollection(updated) });
});

export default router;
