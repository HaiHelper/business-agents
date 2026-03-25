import Anthropic from '@anthropic-ai/sdk';

let client: Anthropic | null = null;

export function getClaudeClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      'ANTHROPIC_API_KEY not set. Add it to your .env file.\n' +
      'Get yours at: https://console.anthropic.com'
    );
  }
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export async function askClaude(prompt: string, systemPrompt?: string): Promise<string> {
  const claude = getClaudeClient();
  const message = await claude.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 4096,
    system: systemPrompt ?? 'You are a business operations assistant helping with marketing, SEO, and content tasks.',
    messages: [{ role: 'user', content: prompt }],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude');
  return content.text;
}
