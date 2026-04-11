import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Lazy singleton — only created when ANTHROPIC_API_KEY is set.
 * Consumers must call `isLlmEnabled()` to check before invoking.
 */
let client: Anthropic | null = null;

export function isLlmEnabled(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

function getClient(): Anthropic {
  if (!isLlmEnabled()) {
    throw new Error("ANTHROPIC_API_KEY is not configured");
  }
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  }
  return client;
}

export interface GenerateOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  model?: string;
}

export async function generateText(opts: GenerateOptions): Promise<string> {
  const anthropic = getClient();
  const msg = await anthropic.messages.create({
    model: opts.model ?? "claude-sonnet-4-5",
    max_tokens: opts.maxTokens ?? 1024,
    temperature: opts.temperature ?? 0.7,
    system: opts.systemPrompt,
    messages: [{ role: "user", content: opts.userPrompt }],
  });
  const textBlock = msg.content.find((b) => b.type === "text");
  return textBlock && "text" in textBlock ? textBlock.text : "";
}
