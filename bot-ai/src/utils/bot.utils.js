const ALLOWED_MOODS = new Set([
  "idle",
  "listening",
  "thinking",
  "talking",
  "happy",
  "confused",
]);

function getMessageType(msg) {
  if (typeof msg?._getType === "function") return msg._getType();
  if (typeof msg?.type === "string") return msg.type;
  return "";
}

function contentToText(content) {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part?.type === "text") return part.text || "";
        return "";
      })
      .join(" ")
      .trim();
  }
  return "";
}

export function extractAssistantText(messages = []) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    const msgType = getMessageType(msg);
    if (msgType && msgType !== "ai" && msgType !== "assistant") continue;

    const text = contentToText(msg?.content);
    if (!text) continue;
    if (text.startsWith("MOOD:")) continue;
    return text;
  }
  return "";
}

export function extractMood(messages = [], replyText = "") {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    const text = contentToText(msg?.content);

    if (text.startsWith("MOOD:")) {
      const mood = text.replace(/^MOOD:/i, "").trim().toLowerCase();
      if (ALLOWED_MOODS.has(mood)) return mood;
    }

    const moodCall = msg?.tool_calls?.find((call) => call?.name === "set_mood");
    const argMood = String(moodCall?.args?.mood || "").trim().toLowerCase();
    if (ALLOWED_MOODS.has(argMood)) {
      return argMood;
    }
  }

  const lower = String(replyText).toLowerCase();
  if (lower.includes("error") || lower.includes("failed")) {
    return "confused";
  }
  return "idle";
}
