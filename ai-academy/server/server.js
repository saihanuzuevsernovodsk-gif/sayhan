const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 10000;
const JWT_SECRET = process.env.JWT_SECRET;
const DATABASE_URL = process.env.DATABASE_URL;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "https://saihanuzuevsernovodsk-gif.github.io";
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be set and at least 32 characters long.");
if (!DATABASE_URL) throw new Error("DATABASE_URL is required.");

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000
});
const allowedCourses = {
  "ai-start": ["Знакомство с искусственным интеллектом", "Основы промптинга", "AI в повседневных задачах", "Практический мини-проект"],
  "ai-visual": ["Визуальный язык", "Промпты для изображений", "Итерации и редактирование", "Итоговая серия"],
  "ai-code": ["Как работает веб", "Постановка задач для AI", "Создание интерфейса", "Отладка и улучшение", "Git и GitHub", "Публикация проекта"],
  "ai-auto": ["Основы автоматизации", "Карта рабочего процесса", "AI внутри процесса", "Сборка и тестирование"]
};
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: FRONTEND_ORIGIN, methods: ["GET", "POST", "PUT"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use(express.json({ limit: "20kb" }));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Слишком много попыток. Подожди 15 минут." } });

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS academy_users (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS academy_enrollments (
      user_id BIGINT NOT NULL REFERENCES academy_users(id) ON DELETE CASCADE,
      course_id VARCHAR(40) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, course_id)
    );
    CREATE TABLE IF NOT EXISTS academy_progress (
      user_id BIGINT NOT NULL REFERENCES academy_users(id) ON DELETE CASCADE,
      course_id VARCHAR(40) NOT NULL,
      lesson_index SMALLINT NOT NULL CHECK (lesson_index >= 0 AND lesson_index < 6),
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, course_id, lesson_index),
      FOREIGN KEY (user_id, course_id) REFERENCES academy_enrollments(user_id, course_id) ON DELETE CASCADE
    );
  `);
  // Миграция старого ограничения: курс разработки содержит 6 модулей.
  await pool.query(`
    ALTER TABLE academy_progress DROP CONSTRAINT IF EXISTS academy_progress_lesson_index_check;
    ALTER TABLE academy_progress ADD CONSTRAINT academy_progress_lesson_index_check
      CHECK (lesson_index >= 0 AND lesson_index < 6);
  `);
}
function makeToken(user) {
  return jwt.sign({ sub: String(user.id) }, JWT_SECRET, { expiresIn: "12h", issuer: "neural-academy" });
}
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Войди в аккаунт, чтобы продолжить." });
  try {
    const payload = jwt.verify(token, JWT_SECRET, { issuer: "neural-academy" });
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: "Сессия истекла. Войди снова." });
  }
}
function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
app.get("/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ ok: true, service: "neural-academy-api" }); }
  catch { res.status(503).json({ ok: false }); }
});
app.post("/api/auth/register", authLimiter, async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: "Имя должно содержать от 2 до 60 символов." });
  if (!validEmail(email)) return res.status(400).json({ error: "Укажи корректный email." });
  if (password.length < 8 || password.length > 72) return res.status(400).json({ error: "Пароль должен содержать от 8 до 72 символов." });
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query("INSERT INTO academy_users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email", [name, email, passwordHash]);
    const user = result.rows[0];
    res.status(201).json({ token: makeToken(user), user: { id: String(user.id), name: user.name, email: user.email } });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Аккаунт с таким email уже существует. Попробуй войти." });
    console.error("Registration error:", error.message);
    res.status(500).json({ error: "Не удалось создать аккаунт." });
  }
});
app.post("/api/auth/login", authLimiter, async (req, res) => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!validEmail(email) || !password || password.length > 72) return res.status(400).json({ error: "Проверь email и пароль." });
  try {
    const result = await pool.query("SELECT id,name,email,password_hash FROM academy_users WHERE email=$1", [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: "Неверный email или пароль." });
    res.json({ token: makeToken(user), user: { id: String(user.id), name: user.name, email: user.email } });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ error: "Не удалось выполнить вход." });
  }
});
app.get("/api/account", requireAuth, async (req, res) => {
  try {
    const userResult = await pool.query("SELECT id,name,email FROM academy_users WHERE id=$1", [req.userId]);
    if (!userResult.rows[0]) return res.status(401).json({ error: "Аккаунт не найден. Войди снова." });
    const enrolled = await pool.query("SELECT course_id FROM academy_enrollments WHERE user_id=$1", [req.userId]);
    const progressRows = await pool.query("SELECT course_id,lesson_index FROM academy_progress WHERE user_id=$1 AND completed=TRUE", [req.userId]);
    const progress = {};
    for (const row of progressRows.rows) (progress[row.course_id] ||= []).push(Number(row.lesson_index));
    const user = userResult.rows[0];
    res.json({ user: { id: String(user.id), name: user.name, email: user.email, courseIds: enrolled.rows.map(row => row.course_id) }, progress });
  } catch (error) {
    console.error("Account error:", error.message);
    res.status(500).json({ error: "Не удалось загрузить личный кабинет." });
  }
});
app.put("/api/progress", requireAuth, async (req, res) => {
  const { courseId, lessonIndex, completed } = req.body || {};
  if (!Object.hasOwn(allowedCourses, courseId) || !Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= allowedCourses[courseId].length || typeof completed !== "boolean") {
    return res.status(400).json({ error: "Некорректные данные урока." });
  }
  try {
    const enrollment = await pool.query("SELECT 1 FROM academy_enrollments WHERE user_id=$1 AND course_id=$2", [req.userId, courseId]);
    if (!enrollment.rowCount) return res.status(403).json({ error: "У тебя пока нет доступа к этому курсу." });
    await pool.query(`INSERT INTO academy_progress(user_id,course_id,lesson_index,completed,updated_at)
      VALUES($1,$2,$3,$4,NOW())
      ON CONFLICT(user_id,course_id,lesson_index)
      DO UPDATE SET completed=EXCLUDED.completed,updated_at=NOW()`, [req.userId, courseId, lessonIndex, completed]);
    const rows = await pool.query("SELECT course_id,lesson_index FROM academy_progress WHERE user_id=$1 AND completed=TRUE", [req.userId]);
    const progress = {};
    for (const row of rows.rows) (progress[row.course_id] ||= []).push(Number(row.lesson_index));
    res.json({ progress });
  } catch (error) {
    console.error("Progress error:", error.message);
    res.status(500).json({ error: "Не удалось сохранить прогресс." });
  }
});
app.use((_req, res) => res.status(404).json({ error: "Маршрут не найден." }));
app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError) return res.status(400).json({ error: "Некорректный JSON." });
  console.error("Unhandled error:", error.message);
  res.status(500).json({ error: "Внутренняя ошибка сервера." });
});
initDb().then(() => app.listen(PORT, () => console.log("NEURAL ACADEMY API listening on", PORT))).catch(error => {
  console.error("Database initialization failed:", error);
  process.exit(1);
});
