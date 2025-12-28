import Datastore from "nedb-promises";
import path from "node:path";

import { dataDir } from "./paths.js";


export const usersDb = Datastore.create({
  filename: path.join(dataDir, "users.db"),
  autoload: true,
});

export const modelsDb = Datastore.create({
  filename: path.join(dataDir, "models.db"),
  autoload: true,
});

export const collectionsDb = Datastore.create({
  filename: path.join(dataDir, "collections.db"),
  autoload: true,
});

export const likesDb = Datastore.create({
  filename: path.join(dataDir, "likes.db"),
  autoload: true,
});

// Indexes (best-effort)
await usersDb.ensureIndex({ fieldName: "email", unique: true });
await modelsDb.ensureIndex({ fieldName: "createdAt" });
await modelsDb.ensureIndex({ fieldName: "ownerId" });
await likesDb.ensureIndex({ fieldName: "modelId" });
await likesDb.ensureIndex({ fieldName: "userId" });
await likesDb.ensureIndex({ fieldName: "pair", unique: true });


// Collections indexes (best-effort)
await collectionsDb.ensureIndex({ fieldName: "ownerId" });
await collectionsDb.ensureIndex({ fieldName: "createdAt" });
await collectionsDb.ensureIndex({ fieldName: "visibility" });
