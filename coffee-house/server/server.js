import express from "express";
import cors from "cors";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const menu = JSON.parse(readFileSync(new URL("./menu.json", import.meta.url), "utf8"));

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000,http://127.0.0.1:5500")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

// This demo intentionally keeps orders in RAM. They disappear when the server restarts.
const orders = [];
const MAX_ORDERS_IN_MEMORY = 100;

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "20kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "mono-coffee-api", timestamp: new Date().toISOString() });
});

app.get("/api/menu", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ items: menu });
});

app.post("/api/orders", (req, res) => {
  const submittedItems = req.body?.items;
  if (!Array.isArray(submittedItems) || submittedItems.length === 0 || submittedItems.length > 20) {
    return res.status(400).json({ error: "Добавь от 1 до 20 позиций в заказ." });
  }

  const normalized = [];
  for (const submitted of submittedItems) {
    const product = menu.find((item) => item.id === submitted?.id);
    const quantity = Number(submitted?.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return res.status(400).json({ error: "В заказе есть неизвестный товар или недопустимое количество." });
    }
    const existing = normalized.find((item) => item.id === product.id);
    if (existing) existing.quantity += quantity;
    else normalized.push({ id: product.id, name: product.name, price: product.price, quantity });
  }

  const totalQuantity = normalized.reduce((sum, item) => sum + item.quantity, 0);
  if (totalQuantity > 50) {
    return res.status(400).json({ error: "В одном заказе можно оформить не более 50 товаров." });
  }

  const total = normalized.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = {
    id: randomUUID(),
    status: "demo_received",
    createdAt: new Date().toISOString(),
    items: normalized,
    total
  };

  orders.push(order);
  if (orders.length > MAX_ORDERS_IN_MEMORY) orders.shift();

  return res.status(201).json({
    message: "Демонстрационный заказ принят сервером.",
    order: { id: order.id, status: order.status, createdAt: order.createdAt, items: order.items, total: order.total }
  });
});

app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден." });
});

app.use((error, _req, res, _next) => {
  if (error.message === "Origin is not allowed by CORS") {
    return res.status(403).json({ error: "Этот источник не разрешён." });
  }
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ error: "Некорректный JSON." });
  }
  console.error(error);
  return res.status(500).json({ error: "Внутренняя ошибка сервера." });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MONO API is listening on port ${PORT}`);
});
