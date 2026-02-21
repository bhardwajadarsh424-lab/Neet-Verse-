import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("neetverse.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER,
    type TEXT NOT NULL, -- 'video' or 'document'
    title TEXT NOT NULL,
    description TEXT,
    url TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS progress (
    material_id INTEGER PRIMARY KEY,
    completed INTEGER DEFAULT 0,
    FOREIGN KEY(material_id) REFERENCES materials(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    material_id INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    answer_text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(material_id) REFERENCES materials(id) ON DELETE CASCADE
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/materials", (req, res) => {
    const materials = db.prepare("SELECT * FROM materials ORDER BY created_at DESC").all();
    res.json(materials);
  });

  app.post("/api/materials", (req, res) => {
    const { type, title, description, url, course_id } = req.body;
    if (!type || !title || !url) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const info = db.prepare("INSERT INTO materials (type, title, description, url, course_id) VALUES (?, ?, ?, ?, ?)").run(type, title, description, url, course_id || null);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/materials/:id", (req, res) => {
    db.prepare("DELETE FROM materials WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Course Endpoints
  app.get("/api/courses", (req, res) => {
    const courses = db.prepare("SELECT * FROM courses ORDER BY created_at DESC").all();
    res.json(courses);
  });

  app.post("/api/courses", (req, res) => {
    const { name, description } = req.body;
    const info = db.prepare("INSERT INTO courses (name, description) VALUES (?, ?)").run(name, description);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/courses/:id", (req, res) => {
    db.prepare("DELETE FROM courses WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Progress Endpoints
  app.get("/api/progress", (req, res) => {
    const progress = db.prepare("SELECT material_id FROM progress WHERE completed = 1").all();
    res.json(progress.map((p: any) => p.material_id));
  });

  app.post("/api/progress/:id/toggle", (req, res) => {
    const { id } = req.params;
    const exists = db.prepare("SELECT * FROM progress WHERE material_id = ?").get(id);
    
    if (exists) {
      db.prepare("UPDATE progress SET completed = 1 - completed WHERE material_id = ?").run(id);
    } else {
      db.prepare("INSERT INTO progress (material_id, completed) VALUES (?, 1)").run(id);
    }
    res.json({ success: true });
  });

  // Q&A Endpoints
  app.get("/api/questions/:materialId", (req, res) => {
    const questions = db.prepare("SELECT * FROM questions WHERE material_id = ? ORDER BY created_at DESC").all(req.params.materialId);
    res.json(questions);
  });

  app.post("/api/questions", (req, res) => {
    const { material_id, question_text } = req.body;
    const info = db.prepare("INSERT INTO questions (material_id, question_text) VALUES (?, ?)").run(material_id, question_text);
    res.json({ id: info.lastInsertRowid });
  });

  app.post("/api/questions/:id/answer", (req, res) => {
    const { answer_text } = req.body;
    db.prepare("UPDATE questions SET answer_text = ? WHERE id = ?").run(answer_text, req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
