// lib/llm.ts
export interface AskLlmOptions {
  json?: boolean; // default true
}

const GEMINI_TIMEOUT_MS = 12_000;
const GROQ_TIMEOUT_MS = 15_000;

type LlmReply = { text: string; model: string };

async function tryGemini(prompt: string, json: boolean): Promise<LlmReply | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: json ? "application/json" : "text/plain",
          temperature: 0.3,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const data = await res.json();
    const text = String(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "").trim();
    if (!text) return null;
    return { text, model };
  } catch {
    // timeout, network error or bad JSON: caller falls back to Groq.
    // Never log the URL here: it contains the API key.
    return null;
  }
}

async function tryGroq(prompt: string, json: boolean): Promise<LlmReply | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const model = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";

  const body: Record<string, unknown> = {
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
  };
  if (json) body.response_format = { type: "json_object" };

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content ?? "").trim();
    if (!text) return null;
    return { text, model };
  } catch {
    return null;
  }
}

export async function askLlm(
  prompt: string,
  opts?: AskLlmOptions
): Promise<LlmReply> {
  const json = opts?.json ?? true;

  const gemini = await tryGemini(prompt, json);
  if (gemini) return gemini;

  const groq = await tryGroq(prompt, json);
  if (groq) return groq;

  throw new Error("LLM unavailable");
}
