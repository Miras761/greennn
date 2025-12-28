import express from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { usersDb } from "../db.js";
import { signToken } from "../auth.js";
import { publicUser } from "../util.js";
import { authRequired } from "../middleware/authRequired.js";

const router = express.Router();

const RegisterSchema = z.object({
  name: z.string().min(2).max(40),
  email: z.string().email().max(120),
  password: z.string().min(6).max(200),
});

router.post("/register", async (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "BAD_INPUT", details: parsed.error.flatten() });
  }

  const { name, email, password } = parsed.data;

  const existing = await usersDb.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ error: "EMAIL_TAKEN" });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await usersDb.insert({
    name,
    email: email.toLowerCase(),
    role: "user",
    passwordHash,
    createdAt: new Date().toISOString(),
  });

  const secret = process.env.JWT_SECRET || "dev_secret_change_me";
  const token = signToken({ id: user._id, email: user.email, name: user.name, role: user.role || "user" }, secret);
  return res.json({ token, user: publicUser(user) });
});

const LoginSchema = z.object({
  identifier: z.string().min(1).max(120), // email or nickname
  password: z.string().min(1).max(200),
});

router.post("/login", async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "BAD_INPUT", details: parsed.error.flatten() });
  }

  const { identifier, password } = parsed.data;
  const id = identifier.trim();
  const isEmail = id.includes("@");
  const user = isEmail
    ? await usersDb.findOne({ email: id.toLowerCase() })
    : await usersDb.findOne({ name: new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
  if (!user) return res.status(401).json({ error: "BAD_CREDENTIALS" });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "BAD_CREDENTIALS" });

  const secret = process.env.JWT_SECRET || "dev_secret_change_me";
  const token = signToken({ id: user._id, email: user.email, name: user.name, role: user.role || "user" }, secret);
  return res.json({ token, user: publicUser(user) });
});

router.get("/me", authRequired, async (req, res) => {
  const user = await usersDb.findOne({ _id: req.user.id });
  if (!user) return res.status(404).json({ error: "NOT_FOUND" });
  return res.json({ user: publicUser(user) });
});

export default router;
