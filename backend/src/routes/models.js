import express from "express";
import path from "node:path";
import fs from "node:fs";
import multer from "multer";
import { z } from "zod";
import { modelsDb, likesDb, usersDb } from "../db.js";
import { modelsDir, thumbsDir } from "../paths.js";
import { authRequired } from "../middleware/authRequired.js";
import { safeId, normalizeTags, isGlbFile, modelFormatFromFile, isImageFile } from "../util.js";

const router = express.Router();

const uploadsDir = path.join(process.cwd(), "uploads");
const modelsDir = path.join(uploadsDir, "models");
const thumbsDir = path.join(uploadsDir, "thumbs");
fs.mkdirSync(modelsDir, { recursive: true });
fs.mkdirSync(thumbsDir, { recursive: true });

const maxMb = Number(process.env.UPLOAD_MAX_MB || 50);
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      if (file.fieldname === "modelFile") return cb(null, modelsDir);
      return cb(null, thumbsDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || "").toLowerCase();
      cb(null, `${safeId(file.fieldname)}${ext}`);
    },
  }),
  limits: { fileSize: maxMb * 1024 * 1024 },
});

function publicModel(m, owner) {
  return {
    id: m._id,
    title: m.title,
    description: m.description,
    tags: m.tags || [],
    visibility: m.visibility,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
    owner: owner ? { id: owner._id, name: owner.name } : { id: m.ownerId, name: "Unknown" },
    stats: {
      views: m.views || 0,
      likes: m.likes || 0,
      downloads: m.downloads || 0,
    },
    thumbnailUrl: m.thumbnailPath ? `/uploads/thumbs/${path.basename(m.thumbnailPath)}` : null,
    modelUrl: m.modelPath ? `/uploads/models/${path.basename(m.modelPath)}` : null,
    modelFormat: m.modelFormat || null,
  };
}

async function canReadModel(req, model) {
  if (!model) return false;
  if (model.visibility === "public") return true;
  // owner
  const userId = req.user?.id;
  if (userId && model.ownerId === userId) return true;
  return false;
}

router.get("/", async (req, res) => {
  const search = String(req.query.search || "").trim().toLowerCase();
  const tag = String(req.query.tag || "").trim().toLowerCase();
  const sort = String(req.query.sort || "recent"); // recent | popular
  const limit = Math.min(Number(req.query.limit || 24), 60);
  const skip = Math.max(Number(req.query.skip || 0), 0);

  const q = { visibility: "public" };
  let items = await modelsDb.find(q);

  if (search) {
    items = items.filter(m =>
      (m.title || "").toLowerCase().includes(search) ||
      (m.description || "").toLowerCase().includes(search) ||
      (m.tags || []).some(t => String(t).toLowerCase().includes(search))
    );
  }

  if (tag) {
    items = items.filter(m => (m.tags || []).map(t => String(t).toLowerCase()).includes(tag));
  }

  if (sort === "popular") {
    items.sort((a, b) => ((b.likes || 0) + (b.views || 0) * 0.2) - ((a.likes || 0) + (a.views || 0) * 0.2));
  } else {
    items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  const page = items.slice(skip, skip + limit);
  const owners = await Promise.all(page.map(p => usersDb.findOne({ _id: p.ownerId })));
  const payload = page.map((m, i) => publicModel(m, owners[i]));

  res.json({ items: payload, total: items.length, skip, limit });
});

router.get("/:id", async (req, res) => {
  const model = await modelsDb.findOne({ _id: req.params.id });
  if (!model) return res.status(404).json({ error: "NOT_FOUND" });

  // Optional auth for private checks
  const header = req.headers.authorization || "";
  const [kind, token] = header.split(" ");
  if (kind === "Bearer" && token) {
    try {
      const jwt = await import("jsonwebtoken");
      const secret = process.env.JWT_SECRET || "dev_secret_change_me";
      req.user = jwt.default.verify(token, secret);
    } catch {}
  }

  const allowed = await canReadModel(req, model);
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  const owner = await usersDb.findOne({ _id: model.ownerId });
  res.json({ item: publicModel(model, owner) });
});

// increment view (public)
router.post("/:id/view", async (req, res) => {
  const model = await modelsDb.findOne({ _id: req.params.id });
  if (!model || model.visibility !== "public") return res.status(404).json({ error: "NOT_FOUND" });

  await modelsDb.update({ _id: model._id }, { $set: { views: (model.views || 0) + 1, updatedAt: new Date().toISOString() } });
  return res.json({ ok: true });
});

// like toggle
router.post("/:id/like", authRequired, async (req, res) => {
  const model = await modelsDb.findOne({ _id: req.params.id });
  if (!model) return res.status(404).json({ error: "NOT_FOUND" });

  const pair = `${req.user.id}:${model._id}`;
  const existing = await likesDb.findOne({ pair });

  if (existing) {
    await likesDb.remove({ pair }, { multi: false });
    await modelsDb.update({ _id: model._id }, { $set: { likes: Math.max((model.likes || 0) - 1, 0) } });
    return res.json({ liked: false });
  } else {
    await likesDb.insert({ pair, userId: req.user.id, modelId: model._id, createdAt: new Date().toISOString() });
    await modelsDb.update({ _id: model._id }, { $set: { likes: (model.likes || 0) + 1 } });
    return res.json({ liked: true });
  }
});

const CreateSchema = z.object({
  title: z.string().min(2).max(80),
  description: z.string().max(2000).optional().default(""),
  tags: z.string().optional().default(""),
  visibility: z.enum(["public", "private"]).optional().default("public"),
});

router.post(
  "/",
  authRequired,
  upload.fields([{ name: "modelFile", maxCount: 1 }, { name: "thumbnail", maxCount: 1 }]),
  async (req, res) => {
    const parsed = CreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "BAD_INPUT", details: parsed.error.flatten() });

    const modelFile = (req.files?.modelFile || [])[0];
    const thumbFile = (req.files?.thumbnail || [])[0];

    if (!modelFile) return res.status(400).json({ error: "MODEL_FILE_REQUIRED" });
    if (!isGlbFile(modelFile)) {
      fs.unlinkSync(modelFile.path);
      if (thumbFile) fs.unlinkSync(thumbFile.path);
      return res.status(400).json({ error: "ONLY_GLB_SUPPORTED" });
    }
    if (thumbFile && !isImageFile(thumbFile)) {
      fs.unlinkSync(modelFile.path);
      fs.unlinkSync(thumbFile.path);
      return res.status(400).json({ error: "THUMBNAIL_MUST_BE_IMAGE" });
    }

    const now = new Date().toISOString();
    const doc = await modelsDb.insert({
      ownerId: req.user.id,
      title: parsed.data.title,
      description: parsed.data.description || "",
      tags: normalizeTags(parsed.data.tags),
      visibility: parsed.data.visibility,
      modelPath: modelFile.path,
      modelFormat: modelFormatFromFile(modelFile),
      thumbnailPath: thumbFile?.path || null,
      views: 0,
      likes: 0,
      downloads: 0,
      createdAt: now,
      updatedAt: now,
    });

    const owner = await usersDb.findOne({ _id: doc.ownerId });
    res.status(201).json({ item: publicModel(doc, owner) });
  }
);

// update metadata
const UpdateSchema = z.object({
  title: z.string().min(2).max(80).optional(),
  description: z.string().max(2000).optional(),
  tags: z.string().optional(),
  visibility: z.enum(["public", "private"]).optional(),
});

router.put(
  "/:id",
  authRequired,
  upload.single("thumbnail"),
  async (req, res) => {
    const model = await modelsDb.findOne({ _id: req.params.id });
    if (!model) return res.status(404).json({ error: "NOT_FOUND" });
    if (model.ownerId !== req.user.id && req.user.role !== "admin") return res.status(403).json({ error: "FORBIDDEN" });

    const parsed = UpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "BAD_INPUT", details: parsed.error.flatten() });
    }

    if (req.file && !isImageFile(req.file)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "THUMBNAIL_MUST_BE_IMAGE" });
    }

    const patch = { ...parsed.data };
    if (patch.tags !== undefined) patch.tags = normalizeTags(patch.tags);
    if (req.file) {
      if (model.thumbnailPath && fs.existsSync(model.thumbnailPath)) fs.unlinkSync(model.thumbnailPath);
      patch.thumbnailPath = req.file.path;
    }
    patch.updatedAt = new Date().toISOString();

    await modelsDb.update({ _id: model._id }, { $set: patch });
    const updated = await modelsDb.findOne({ _id: model._id });
    const owner = await usersDb.findOne({ _id: updated.ownerId });
    return res.json({ item: publicModel(updated, owner) });
  }
);

router.delete("/:id", authRequired, async (req, res) => {
  const model = await modelsDb.findOne({ _id: req.params.id });
  if (!model) return res.status(404).json({ error: "NOT_FOUND" });
  if (model.ownerId !== req.user.id && req.user.role !== "admin") return res.status(403).json({ error: "FORBIDDEN" });

  if (model.modelPath && fs.existsSync(model.modelPath)) fs.unlinkSync(model.modelPath);
  if (model.thumbnailPath && fs.existsSync(model.thumbnailPath)) fs.unlinkSync(model.thumbnailPath);
  await likesDb.remove({ modelId: model._id }, { multi: true });
  await modelsDb.remove({ _id: model._id }, { multi: false });

  return res.json({ ok: true });
});

// my models
router.get("/_mine/list", authRequired, async (req, res) => {
  const items = await modelsDb.find({ ownerId: req.user.id }).sort({ createdAt: -1 });
  const owner = await usersDb.findOne({ _id: req.user.id });
  res.json({ items: items.map(m => publicModel(m, owner)) });
});

export default router;
