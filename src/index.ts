import "dotenv/config";
import { WhiteboardTutorApp } from "./app.js";

// Validate required env vars
const required = ["MENTRAOS_API_KEY", "GEMINI_API_KEY", "PACKAGE_NAME"] as const;
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const port = parseInt(process.env.PORT || "7010", 10);

const app = new WhiteboardTutorApp({
  packageName: process.env.PACKAGE_NAME!,
  apiKey: process.env.MENTRAOS_API_KEY!,
  port,
});

app.start();
console.log(`Whiteboard Tutor running on port ${port}`);
