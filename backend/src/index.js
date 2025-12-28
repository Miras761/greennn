import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { uploadsDir } from "./paths.js";

dotenv.config();

import { usersDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import modelRoutes from "./routes/models.js";
import userRoutes from "./routes/users.js";
import collectionRoutes from "./routes/collections.js";
import adminRoutes from "./routes/admin.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.join(__dirname, "..");
const publicDir = path.join(backendRoot, "public");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow images/models for frontend
  })
);
app.use(morgan("dev"));

app.use(
  cors({
    origin: true, // dev-friendly
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "2mb" }));

// ensure dirs exist
const uploadsDir = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

// static for uploaded files
app.use("/uploads", express.static(uploadsDir));

// routes
app.get("/api/health", (req, res) => res.json({ ok: true, name: "greendev-backend" }));
app.use("/api/auth", authRoutes);
app.use("/api/models", modelRoutes);
app.use("/api/users", userRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api/admin", adminRoutes);

if (fsExists(publicDir)) {
  app.use(express.static(publicDir));
  // SPA fallback (keep after API routes)
  app.get("*", (req, res) => {
    // don't hijack API/uploads
    if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return res.status(404).end();
    return res.sendFile(path.join(publicDir, "index.html"));
  });
}

// error handler (multer etc)
app.use((err, req, res, next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ error: "FILE_TOO_LARGE", maxMb: Number(process.env.UPLOAD_MAX_MB || 50) });
  }
  console.error(err);
  return res.status(500).json({ error: "SERVER_ERROR" });
});

function fsExists(p) {
  try {
    return fs.existsSync(p) && fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function seedAdmin() {
  const name = "Мирас";
  const email = "miras@greendev.local";
  const password = "Админ1234";

  const existingByEmail = await usersDb.findOne({ email: email.toLowerCase() });
  const existingByName = await usersDb.findOne({ name: new RegExp(`^${escapeRegExp(name)}$`, "i") });
  const existing = existingByEmail || existingByName;

  const passwordHash = await bcrypt.hash(password, 10);

  if (!existing) {
    await usersDb.insert({
      name,
      email: email.toLowerCase(),
      role: "admin",
      passwordHash,
      createdAt: new Date().toISOString(),
    });
    console.log("[seed] Admin created:", name);
    return;
  }

  // Ensure role=admin and reset password for dev convenience.
  // Keep existing email to avoid uniqueness conflicts.
  await usersDb.update(
    { _id: existing._id },
    { $set: { role: "admin", name: name, passwordHash } }
  );
  console.log("[seed] Admin ensured:", name);
}

try {
  await seedAdmin();
} catch (e) {
  console.error("Admin seed failed", e);
}

app.listen(PORT, () => {
  console.log(`GreenDev backend running on http://localhost:${PORT}`);
});
