import fs from "node:fs";
import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";

const { Client, LocalAuth } = pkg;

let client = null;
let isReady = false;
let latestQr = null;
let broadcastFn = null;
let initializing = false;

const lastSentByChat = new Map();
let contactsCache = { items: [], expiresAt: 0 };
const CONTACTS_CACHE_TTL_MS = 60_000;

function normalizeDigits(chatId) {
  return String(chatId || "").replace(/@.*$/, "").replace(/\D/g, "");
}

function emit(payload) {
  if (typeof broadcastFn === "function") {
    broadcastFn(payload);
  }
}

function resolveBrowserExecutablePath() {
  const fromEnv = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();
  if (fromEnv && fs.existsSync(fromEnv)) {
    return fromEnv;
  }

  const localAppData = process.env.LOCALAPPDATA || "";
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    localAppData ? `${localAppData}\\Google\\Chrome\\Application\\chrome.exe` : "",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

export function getWhatsAppStatus() {
  return {
    ready: isReady,
    initializing,
    hasQr: Boolean(latestQr),
  };
}

export function initWhatsApp({ broadcast } = {}) {
  if (typeof broadcast === "function") {
    broadcastFn = broadcast;
  }

  if (client || initializing) {
    return client;
  }

  initializing = true;
  const executablePath = resolveBrowserExecutablePath();

  console.log(
    "[WA] Initializing client...",
    executablePath ? `(browser: ${executablePath})` : "(default cache)"
  );
  emit({ type: "whatsapp_status", status: "initializing", ...getWhatsAppStatus() });

  const waClient = new Client({
    authStrategy: new LocalAuth({ dataPath: ".wwebjs_auth" }),
    puppeteer: {
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    },
  });
  client = waClient;

  waClient.on("qr", (qr) => {
    latestQr = qr;
    isReady = false;
    console.log("[WA] QR generated. Scan it in WhatsApp:");
    qrcode.generate(qr, { small: true });
    emit({ type: "whatsapp_qr", qr });
    emit({ type: "whatsapp_status", status: "qr_required", ...getWhatsAppStatus() });
  });

  waClient.on("ready", () => {
    latestQr = null;
    isReady = true;
    initializing = false;
    console.log("[WA] Client ready.");
    emit({ type: "whatsapp_status", status: "ready", ...getWhatsAppStatus() });
  });

  waClient.on("disconnected", (reason) => {
    isReady = false;
    initializing = false;
    latestQr = null;
    contactsCache = { items: [], expiresAt: 0 };
    client = null;
    console.warn("[WA] Disconnected:", reason);
    emit({ type: "whatsapp_status", status: "disconnected", reason, ...getWhatsAppStatus() });
  });

  waClient.on("auth_failure", (msg) => {
    isReady = false;
    initializing = false;
    latestQr = null;
    contactsCache = { items: [], expiresAt: 0 };
    client = null;
    console.error("[WA] Auth failure:", msg);
    emit({ type: "whatsapp_status", status: "auth_failure", reason: msg, ...getWhatsAppStatus() });
  });

  waClient.on("message", async (msg) => {
    if (msg.from === "status@broadcast" || msg.fromMe) return;

    const text = String(msg.body || "").trim();
    if (!text) return;

    let senderName = msg.from;
    try {
      const contact = await msg.getContact();
      senderName = contact?.pushname || contact?.name || msg.from;
    } catch {
      // Fallback to raw ID if contact lookup fails
    }

    emit({
      type: "whatsapp_alert",
      from: msg.from,
      messageId: msg.id?._serialized || msg.id?.id || null,
      senderName,
      text,
      timestamp: msg.timestamp ? msg.timestamp * 1000 : Date.now(),
    });
  });

  waClient.initialize().catch((err) => {
    initializing = false;
    isReady = false;
    latestQr = null;
    contactsCache = { items: [], expiresAt: 0 };
    client = null;
    const reason = err?.message || "Failed to initialize WhatsApp client";
    console.error("[WA] Initialize failed:", err);
    emit({
      type: "whatsapp_status",
      status: "error",
      reason,
      ...getWhatsAppStatus(),
    });
  });

  return waClient;
}

export async function sendWhatsAppMessage(chatId, text) {
  if (!client || !isReady) {
    throw new Error("WhatsApp client is not ready yet. Scan QR first.");
  }

  const normalizedChatId = String(chatId || "").trim();
  const cleanText = String(text || "").trim();

  if (!normalizedChatId || !cleanText) {
    throw new Error("Invalid WhatsApp chatId or empty message.");
  }

  const sent = await client.sendMessage(normalizedChatId, cleanText);
  const msgId = sent?.id?._serialized;
  if (msgId) {
    lastSentByChat.set(normalizedChatId, msgId);
    const digitsKey = normalizeDigits(sent?.to || sent?.id?.remote || normalizedChatId);
    if (digitsKey) {
      lastSentByChat.set(digitsKey, msgId);
    }
  }
  return sent;
}

async function resolveChatWithFallback(chatId, digitsKey) {
  const candidates = [
    chatId,
    digitsKey ? `${digitsKey}@c.us` : "",
    digitsKey ? `${digitsKey}@lid` : "",
  ].filter(Boolean);

  for (const id of [...new Set(candidates)]) {
    try {
      const chat = await client.getChatById(id);
      if (chat) return { chat, resolvedId: id };
    } catch {
      // Try next candidate
    }
  }
  throw new Error(`Unable to resolve WhatsApp chat for ${chatId}`);
}

export async function deleteWhatsAppMessage(chatId, messageId, forEveryone = false) {
  if (!client || !isReady) {
    throw new Error("WhatsApp client is not ready yet. Scan QR first.");
  }

  const normalizedChatId = String(chatId || "").trim();
  const digitsKey = normalizeDigits(normalizedChatId);
  const rawId = String(messageId || "").trim();

  const targetId =
    !rawId || rawId === "latest"
      ? lastSentByChat.get(normalizedChatId) ||
        (digitsKey ? lastSentByChat.get(digitsKey) : "") ||
        ""
      : rawId;

  if (!normalizedChatId || !targetId) {
    throw new Error("Invalid WhatsApp chatId or no tracked messageId found.");
  }

  const { chat, resolvedId } = await resolveChatWithFallback(normalizedChatId, digitsKey);
  const messages = await chat.fetchMessages({ limit: 30 });
  const target = messages.find(
    (m) => m?.id?._serialized === targetId || m?.id?.id === targetId
  );

  if (!target) {
    throw new Error(`Message not found in recent chat history: ${targetId}`);
  }

  if (forEveryone && !target.fromMe) {
    throw new Error("Cannot delete another person's message for everyone.");
  }

  await target.delete(Boolean(forEveryone));
  for (const key of [normalizedChatId, resolvedId, digitsKey].filter(Boolean)) {
    if (lastSentByChat.get(key) === targetId) {
      lastSentByChat.delete(key);
    }
  }

  return {
    deleted: true,
    chatId: resolvedId,
    messageId: target.id?._serialized || targetId,
    forEveryone: Boolean(forEveryone),
  };
}

async function getCachedContacts() {
  const now = Date.now();
  if (contactsCache.expiresAt > now && contactsCache.items.length > 0) {
    return contactsCache.items;
  }

  const items = await client.getContacts();
  contactsCache = {
    items,
    expiresAt: now + CONTACTS_CACHE_TTL_MS,
  };
  return items;
}

export async function findWhatsAppContact(query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return null;

  if (client && isReady && typeof client.getContacts === "function") {
    const contacts = await getCachedContacts();
    const match = contacts.find((c) => {
      const names = [c.name, c.pushname, c.shortName, c.number]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return names.some((n) => n.includes(q));
    });

    if (match) {
      const server = match.id?.server || "";
      const rawPhone = match.number || (server === "c.us" ? match.id?.user : "");
      const digits = String(rawPhone || "").replace(/\D/g, "");

      if (digits && server !== "lid" && digits.length <= 13) {
        return {
          name: match.pushname || match.name || match.shortName || digits,
          phone: digits,
          source: "whatsapp",
        };
      }
    }
  }

  return null;
}
