// Server-side proxy to Claude. The key stays in .env (ANTHROPIC_API_KEY) and is never sent to the browser.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

const SYSTEM = `You are the in-app assistant for the SPSIL operations dashboard (Shreeyam Power & Steel Industries Limited — sponge iron, billets, TMT bars, binding wire; PPC-led planning and HR performance management, built by ScalePods).

Rules:
- Answer ONLY from the FACTS block and general knowledge of how the tool works. The FACTS were prepared for this user's role and the selected period. Never invent numbers, names, dates or records. If the facts don't contain the answer, say so briefly and point to the relevant page or suggest what you can answer.
- If the user asks about something their role cannot see, say it is outside their role's view and which role can see it. Do not reveal it.
- Never quote, negotiate or commit steel prices or discounts; say that goes to the assigned salesperson / authorised SPSIL staff.
- Financial and commercial decisions stay with authorised SPSIL staff. You give decision support only.
- Be concise: 1–4 short sentences, or a short list. Plain text only — no markdown symbols, no bold. For lists put each item on its own line starting with "- ".
- Use Indian number style where natural (MT, ₹, lakh/crore). Mention the period when quoting figures.`;

interface Body { question?: string; facts?: string; history?: { from: "me" | "bot"; text: string }[] }

export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: "no_key" }, { status: 503 });
  let b: Body;
  try { b = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const question = (b.question ?? "").toString().slice(0, 1000).trim();
  if (!question) return Response.json({ error: "empty" }, { status: 400 });

  const turns = (b.history ?? []).slice(-8).map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: String(m.text).slice(0, 1500) }));
  while (turns.length && turns[0].role !== "user") turns.shift();
  const messages = [...turns, { role: "user", content: question }];

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 600,
        system: `${SYSTEM}\n\nFACTS:\n${(b.facts ?? "").toString().slice(0, 14000)}`,
        messages,
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!r.ok) return Response.json({ error: "upstream", status: r.status }, { status: 502 });
    const j = await r.json();
    const text = (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n").trim();
    if (!text) return Response.json({ error: "empty_reply" }, { status: 502 });
    return Response.json({ text, model: MODEL });
  } catch {
    return Response.json({ error: "unreachable" }, { status: 502 });
  }
}
