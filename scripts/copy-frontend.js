import fs from "node:fs";
import path from "node:path";

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

const repoRoot = process.cwd();
const src = path.join(repoRoot, "frontend", "dist");
const dest = path.join(repoRoot, "backend", "public");

if (!fs.existsSync(src)) {
  console.error("[copy-frontend] frontend/dist not found. Did you run 'npm --prefix frontend run build' ?");
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
copyDir(src, dest);
console.log("[copy-frontend] Copied", src, "->", dest);
