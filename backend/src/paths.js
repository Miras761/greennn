import path from "node:path";
import fs from "node:fs";

/**
 * Render note:
 * - Without a disk, filesystem is ephemeral (data/uploads reset on redeploy/restart).
 * - With a disk mounted at e.g. /var/data, set PERSIST_DIR=/var/data/greendev to persist.
 */
const base = process.env.PERSIST_DIR ? String(process.env.PERSIST_DIR) : process.cwd();

export const dataDir = path.join(base, "data");
export const uploadsDir = path.join(base, "uploads");
export const modelsDir = path.join(uploadsDir, "models");
export const thumbsDir = path.join(uploadsDir, "thumbs");

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(modelsDir, { recursive: true });
fs.mkdirSync(thumbsDir, { recursive: true });
