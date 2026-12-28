import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt, type Mode } from "@/lib/persona";
import { supabase } from "@/lib/supabase";

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  if (!supabase) return new Response("Add the Supabase settings to .env.local, then restart.", { status: 500 });
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const user = token ? (await supabase.auth.getUser(token)).data.user : null;
  if (!user) return new Response("Please log in again.", { status: 401 });
  const allowed = (process.env.ALLOWED_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!allowed.length && process.env.NODE_ENV === "production")
    return new Response("Set ALLOWED_EMAILS before going live.", { status: 500 });
  if (allowed.length && (!user.email_confirmed_at || !allowed.includes((user.email ?? "").toLowerCase())))
    return new Response("Your account doesn't have chat access yet.", { status: 403 });
  if (!process.env.ANTHROPIC_API_KEY)
    return new Response("Add ANTHROPIC_API_KEY to .env.local, then restart.", { status: 500 });

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.messages))
    return new Response("Bad request.", { status: 400 });

  // Limits keep each message cheap
  let messages: Msg[] = body.messages
    .filter((m: Msg) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-20)
    .map((m: Msg) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (messages.length && messages[0].role !== "user") messages = messages.slice(1);
  if (!messages.length) return new Response("No message.", { status: 400 });

  const mode: Mode = body.mode === "work" ? "work" : "gist";
  const memory = String(body.memory ?? "").slice(0, 2000);

  try {
    const stream = await new Anthropic().messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1024,
      system: systemPrompt(mode, memory, body.prefs && typeof body.prefs === "object" ? body.prefs : {}),
      messages,
      stream: true,
    });
    const encoder = new TextEncoder();
    return new Response(
      new ReadableStream({
        async start(controller) {
          try {
            for await (const e of stream)
              if (e.type === "content_block_delta" && e.delta.type === "text_delta")
                controller.enqueue(encoder.encode(e.delta.text));
            controller.close();
          } catch (err) {
            console.error(err);
            controller.error(err);
          }
        },
        cancel() {
          stream.controller.abort();
        },
      }),
      { headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  } catch (err) {
    console.error(err);
    return new Response("Baeboo couldn't reply. Check your API key and credit.", { status: 502 });
  }
}
