import crypto from "node:crypto";
import path from "node:path";

export function safeId(prefix = "") {
  const id = crypto.randomBytes(12).toString("hex");
  return prefix ? `${prefix}_${id}` : id;
}

export function normalizeTags(tagsInput) {
  if (!tagsInput) return [];
  const arr = Array.isArray(tagsInput) ? tagsInput : String(tagsInput).split(",");
  return [...new Set(arr.map(t => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 12);
}

export function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role || "user", createdAt: user.createdAt };
}

export function isGlbFile(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  return ext === ".glb";
}

export function modelFormatFromFile(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  return ext === ".glb" ? "glb" : "unknown";
}

export function isImageFile(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  return [".png", ".jpg", ".jpeg", ".webp"].includes(ext);
}
