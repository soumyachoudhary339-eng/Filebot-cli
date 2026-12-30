#!/usr/bin/env node
import { ensureConfigFile, getApiKey } from "./utils/config.utils.js";
import http from "node:http";
import { config } from "dotenv";
import { connectWebSocket, broadcast } from "./utils/ws.utils.js";
import { initWhatsApp } from "./utils/whatsapp.utils.js";

config();

await ensureConfigFile();
await getApiKey();

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  res.writeHead(404);
  res.end();
});

connectWebSocket(server);

const PORT = Number(process.env.PORT || process.env.port || 8787);
process.on("unhandledRejection", (err) => {
  console.error("[UNHANDLED REJECTION]", err);
});
process.on("uncaughtException", (err) => {
  console.error("[UNCAUGHT EXCEPTION]", err);
});

server.listen(PORT, () => {
  console.log(`Server running on ws://localhost:${PORT}`);
  if (process.env.ENABLE_WHATSAPP !== "false") {
    initWhatsApp({ broadcast });
  }
});
