import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import billsRouter from "./routes/bills.js";
import pool from "./config/db.js";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.get("/health", (_, res) => res.json({ ok: true }));
app.use("/api/bills", billsRouter);
app.use("/bills-pdf", express.static(path.join(__dirname, "public/bills")));

app.get("/test-db", async (req, res) => {
  const [tables] = await pool.query("SHOW TABLES");
  res.json(tables);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
