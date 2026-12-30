import { WebSocketServer } from "ws";
import { HumanMessage } from "@langchain/core/messages";
import graph from "../ai/graph.js";
import { extractAssistantText, extractMood } from "./bot.utils.js";
import { getWhatsAppStatus } from "./whatsapp.utils.js";

let wssInstance = null;

function toSpeechText(text = "") {
  return String(text)
    .replace(/```[\s\S]*?```/g, " code block ")
    .replace(/[#*`_~>-]+/g, " ")
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function broadcast(payload) {
  if (!wssInstance) return;
  const raw = JSON.stringify(payload);
  for (const client of wssInstance.clients) {
    if (client.readyState === 1) {
      client.send(raw);
    }
  }
}

export function connectWebSocket(server) {
  const wss = new WebSocketServer({ server });
  wssInstance = wss;

  wss.on("connection", (ws) => {
    let messages = [];
    let busy = false;

    const send = (payload) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    send({ type: "mood", mood: "idle" });
    send({ type: "whatsapp_status", ...getWhatsAppStatus() });

    ws.on("message", async (raw) => {
      let data;
      try {
        data = JSON.parse(String(raw));
      } catch {
        send({ type: "error", message: "Invalid JSON" });
        return;
      }

      if (data.type === "reset") {
        messages = [];
        busy = false;
        send({ type: "mood", mood: "idle" });
        return;
      }

      if (data.type === "listening") {
        if (!busy) {
          send({ type: "mood", mood: data.active ? "listening" : "idle" });
        }
        return;
      }

      if (data.type === "interrupt") {
        if (!busy) {
          send({ type: "mood", mood: "listening" });
        }
        return;
      }

      if (data.type !== "user_text") return;
      const text = String(data.text ?? "").trim();
      if (!text) return;

      if (busy) {
        send({ type: "error", message: "Busy processing previous message" });
        return;
      }

      busy = true;
      send({ type: "mood", mood: "thinking" });

      try {
        const result = await graph.invoke(
          { messages: [...messages, new HumanMessage(text)] },
          { recursionLimit: 14 }
        );

        messages = result.messages ?? messages;
        const reply = extractAssistantText(messages) || "Done.";
        const mood = extractMood(messages, reply);

        send({ type: "mood", mood });
        send({
          type: "reply",
          text: reply,
          speechText: toSpeechText(reply) || "Done.",
        });
      } catch (err) {
        send({ type: "mood", mood: "confused" });
        send({ type: "error", message: err?.message || "Graph error" });
      } finally {
        busy = false;
      }
    });
  });

  return wss;
}
