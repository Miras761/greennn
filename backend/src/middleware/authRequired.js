import { verifyToken } from "../auth.js";

export function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const [kind, token] = header.split(" ");

  if (kind !== "Bearer" || !token) {
    return res.status(401).json({ error: "AUTH_REQUIRED" });
  }

  try {
    const secret = process.env.JWT_SECRET || "dev_secret_change_me";
    const decoded = verifyToken(token, secret);
    req.user = decoded; // { id, email, name, role }
    return next();
  } catch (e) {
    return res.status(401).json({ error: "INVALID_TOKEN" });
  }
}
