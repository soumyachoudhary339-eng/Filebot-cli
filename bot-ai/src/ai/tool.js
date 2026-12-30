import { tool } from "langchain";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import * as z from "zod";
import {
  sendWhatsAppMessage,
  deleteWhatsAppMessage,
  findWhatsAppContact,
} from "../utils/whatsapp.utils.js";

const WORKSPACE_ROOT = path.resolve(process.cwd());

const phoneOrNumberSchema = z
  .union([z.string().trim().min(8), z.number().int().positive()])
  .describe("Phone number with country code, e.g. 918817933477");

const contactQuerySchema = z
  .union([z.string().trim().min(1), z.number().int().positive()])
  .describe("Contact name or phone number to look up");

const messageIdSchema = z
  .union([z.string().trim().min(1), z.number().int().positive()])
  .describe("Serialized or short WhatsApp message ID, or 'latest'");

function normalizeInputValue(value) {
  if (typeof value === "number") return String(value);
  if (value == null) return "";
  return String(value).trim();
}

function normalizeInputPath(rawPath) {
  let cleaned = String(rawPath ?? "").trim();
  if (cleaned.startsWith("file:///")) {
    cleaned = decodeURIComponent(cleaned.replace(/^file:\/\/\//, ""));
    if (/^[A-Za-z]\//.test(cleaned)) {
      cleaned = `${cleaned[0]}:/${cleaned.slice(2)}`;
    }
  }
  cleaned = cleaned.replace(/:\d+$/, "");

  const resolved = path.isAbsolute(cleaned)
    ? path.resolve(cleaned)
    : path.resolve(WORKSPACE_ROOT, cleaned);

  const relative = path.relative(WORKSPACE_ROOT, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Path outside workspace is not allowed: ${rawPath}`);
  }
  return resolved;
}

const readFileTool = tool(
  async ({ filePath }) => {
    try {
      const resolvedPath = normalizeInputPath(filePath);
      return await fs.readFile(resolvedPath, "utf-8");
    } catch (error) {
      return `Failed to read file at ${filePath}: ${error.message}`;
    }
  },
  {
    name: "read_file",
    description: "Reads the content of a file given its file path inside the workspace.",
    schema: z.object({
      filePath: z.string().describe("The path to the file to read"),
    }),
  }
);

const createFilesTool = tool(
  async ({ files }) => {
    const results = await Promise.all(
      files.map(async ({ filePath, content }) => {
        try {
          const resolvedPath = normalizeInputPath(filePath);
          await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
          await fs.writeFile(resolvedPath, content, "utf-8");
          return `Successfully created file at ${resolvedPath}`;
        } catch (error) {
          return `Failed to create file at ${filePath}: ${error.message}`;
        }
      })
    );
    return JSON.stringify(results);
  },
  {
    name: "create_files",
    description: "Write content to one or more files, creating parent directories automatically.",
    schema: z.object({
      files: z
        .array(
          z.object({
            filePath: z.string(),
            content: z.string(),
          })
        )
        .min(1),
    }),
  }
);

const listFilesTool = tool(
  async () => {
    const files = await fs.readdir(WORKSPACE_ROOT);
    return files.join("\n");
  },
  {
    name: "list_files",
    description: "List all files in the workspace directory.",
    schema: z.object({}),
  }
);

const updateFilesTool = tool(
  async ({ edit }) => {
    const results = await Promise.all(
      edit.map(async ({ filePath, oldContent, newContent }) => {
        try {
          const resolvedPath = normalizeInputPath(filePath);
          const fileContent = await fs.readFile(resolvedPath, "utf-8");
          if (!fileContent.includes(oldContent)) {
            return `Skipped ${filePath}: oldContent not found`;
          }
          const updatedContent = fileContent.replace(oldContent, newContent);
          await fs.writeFile(resolvedPath, updatedContent, "utf-8");
          return `Updated ${filePath}`;
        } catch (error) {
          return `Failed to update ${filePath}: ${error.message}`;
        }
      })
    );
    return results.join("\n");
  },
  {
    name: "update_files",
    description:
      "Replace an exact unique text snippet in an existing file inside the workspace.",
    schema: z.object({
      edit: z
        .array(
          z.object({
            filePath: z.string().describe("The path to the file to update"),
            oldContent: z
              .string()
              .describe("The old content of the file that should be replaced"),
            newContent: z
              .string()
              .describe("The new content to replace the old content with"),
          })
        )
        .min(1),
    }),
  }
);

const setMoodTool = tool(
  async ({ mood }) => `MOOD:${mood}`,
  {
    name: "set_mood",
    description:
      "Set the bot's face expression (idle, listening, thinking, talking, happy, confused).",
    schema: z.object({
      mood: z.enum(["idle", "listening", "thinking", "talking", "happy", "confused"]),
    }),
  }
);

function getAllowedRecipients() {
  const raw = process.env.WHATSAPP_ALLOWED_RECIPIENTS || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.replace(/\D/g, ""))
      .filter(Boolean)
  );
}

const sendWhatsAppTool = tool(
  async ({ to, message }) => {
    const rawTo = normalizeInputValue(to);
    const digits = rawTo.replace(/\D/g, "");
    if (!digits || digits.length > 13) {
      return "Failed to send WhatsApp message: invalid or LID recipient number.";
    }

    const allowed = getAllowedRecipients();
    if (allowed.size === 0 || !allowed.has(digits)) {
      return `Blocked WhatsApp send to ${rawTo}: recipient is not in WHATSAPP_ALLOWED_RECIPIENTS.`;
    }

    const cleanMessage = String(message ?? "").trim();
    if (!cleanMessage) {
      return "Failed to send WhatsApp message: empty message.";
    }

    try {
      await sendWhatsAppMessage(`${digits}@c.us`, cleanMessage);
      return `Sent WhatsApp message to ${digits}.`;
    } catch (error) {
      return `Failed to send WhatsApp message: ${error.message}`;
    }
  },
  {
    name: "send_whatsapp",
    description:
      "Send a WhatsApp message ONLY when explicitly asked by the user and only to an allowlisted recipient number.",
    schema: z.object({
      to: phoneOrNumberSchema.describe("Recipient phone number with country code, e.g. 9198XXXXXXXX"),
      message: z.string().min(1).max(1000).describe("Short message text to send"),
    }),
  }
);

const deleteWhatsAppTool = tool(
  async ({ to, messageId = "latest", forEveryone = false }) => {
    const rawTo = normalizeInputValue(to);
    const digits = rawTo.replace(/\D/g, "");
    if (!digits || digits.length > 13) {
      return "Failed to delete WhatsApp message: invalid recipient/chat number.";
    }

    const allowed = getAllowedRecipients();
    if (allowed.size === 0 || !allowed.has(digits)) {
      return `Blocked WhatsApp delete for ${rawTo}: not in WHATSAPP_ALLOWED_RECIPIENTS.`;
    }

    const resolvedMessageId = normalizeInputValue(messageId) || "latest";

    try {
      const res = await deleteWhatsAppMessage(`${digits}@c.us`, resolvedMessageId, forEveryone);
      return `Deleted WhatsApp message (${res.messageId}, forEveryone=${res.forEveryone}).`;
    } catch (error) {
      return `Failed to delete WhatsApp message: ${error.message}`;
    }
  },
  {
    name: "delete_whatsapp",
    description:
      "Delete a specific WhatsApp message (or 'latest' if omitted) in an allowlisted chat. Use forEveryone=true only for your own sent messages when explicitly requested.",
    schema: z.object({
      to: phoneOrNumberSchema.describe("Chat phone number with country code, e.g. 918817933477"),
      messageId: messageIdSchema
        .optional()
        .default("latest")
        .describe("Serialized or short WhatsApp message ID, or 'latest'"),
      forEveryone: z.boolean().optional().default(false),
    }),
  }
);

const lookupContactTool = tool(
  async ({ name }) => {
    const query = normalizeInputValue(name);
    if (!query) {
      return "Please provide a contact name or phone number.";
    }

    const digits = query.replace(/\D/g, "");
    if (digits.length >= 8 && digits.length <= 13) {
      return JSON.stringify({ found: true, name: query, phone: digits, source: "direct" });
    }

    try {
      const contactsPath = path.resolve(WORKSPACE_ROOT, "contacts.json");
      if (fsSync.existsSync(contactsPath)) {
        const map = JSON.parse(fsSync.readFileSync(contactsPath, "utf-8"));
        const entry = Object.entries(map).find(
          ([k]) =>
            k.toLowerCase() === query.toLowerCase() ||
            k.toLowerCase().includes(query.toLowerCase())
        );
        if (entry) {
          const mappedDigits = String(entry[1] ?? "").replace(/\D/g, "");
          if (mappedDigits.length >= 8 && mappedDigits.length <= 13) {
            return JSON.stringify({
              found: true,
              name: entry[0],
              phone: mappedDigits,
              source: "contacts.json",
            });
          }
        }
      }
    } catch (err) {
      return `Failed to read contacts.json: ${err.message}`;
    }

    try {
      const waMatch = await findWhatsAppContact(query);
      if (waMatch) {
        return JSON.stringify({ found: true, ...waMatch });
      }
    } catch {
      // Ignore WA contact lookup error and fall through
    }

    return JSON.stringify({ found: false, query });
  },
  {
    name: "lookup_contact",
    description:
      "Resolve a person's name to a WhatsApp phone number using workspace contacts.json first, then WhatsApp contacts if available.",
    schema: z.object({
      name: contactQuerySchema,
    }),
  }
);

const tools = [
  readFileTool,
  createFilesTool,
  listFilesTool,
  updateFilesTool,
  setMoodTool,
  sendWhatsAppTool,
  deleteWhatsAppTool,
  lookupContactTool,
].filter((t) => t && typeof t.name === "string" && t.name.trim().length > 0);

export default tools;
