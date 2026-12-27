import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt, type Mode } from "@/lib/persona";

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const passcode = process.env.APP_PASSCODE;
  if (!passcode && process.env.NODE_ENV === "production")
    return new Response("Set APP_PASSCODE before going live.", { status: 500 });
  if (passcode && req.headers.get("x-passcode") !== passcode)
    return new Response("Wrong passcode.", { status: 401 });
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
      system: systemPrompt(mode, memory),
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
