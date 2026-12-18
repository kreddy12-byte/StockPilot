import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { connectDb } from "./config/db.js";
import { createApp } from "./app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const secret = process.env.JWT_SECRET;
if (!secret || secret === "replace-with-a-long-random-string" || secret.length < 32) {
  console.error("JWT_SECRET must be a random string of at least 32 characters.");
  process.exit(1);
}

const app = createApp();
const port = Number(process.env.PORT) || 5000;

await connectDb();

app.listen(port, () => {
  console.log(`StockPilot API listening on http://localhost:${port}`);
});
