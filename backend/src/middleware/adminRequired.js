import { verifyToken } from "../auth.js";
import { usersDb } from "../db.js";

export async function adminRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const [kind, token] = header.split(" ");

  if (kind !== "Bearer" || !token) {
    return res.status(401).json({ error: "AUTH_REQUIRED" });
  }

  try {
    const secret = process.env.JWT_SECRET || "dev_secret_change_me";
    const decoded = verifyToken(token, secret);
    const user = await usersDb.findOne({ _id: decoded.id });
    if (!user) return res.status(401).json({ error: "INVALID_TOKEN" });
    if (user.role !== "admin") return res.status(403).json({ error: "ADMIN_REQUIRED" });
    req.user = { id: user._id, email: user.email, name: user.name, role: user.role };
    return next();
  } catch (e) {
    return res.status(401).json({ error: "INVALID_TOKEN" });
  }
}
