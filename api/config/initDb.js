import pool from "./db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");

const statements = sql.split(";").filter((s) => s.trim().length > 0);

console.log(`Found ${statements.length} statements`);

for (const statement of statements) {
  try {
    console.log("Running:", statement.trim().slice(0, 80));
    await pool.query(statement);
    console.log("✅ OK");
  } catch (err) {
    console.error("❌ Failed:", err.message);
  }
}

process.exit(0);
