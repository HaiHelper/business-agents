import dotenv from 'dotenv';
dotenv.config();

import { askClaude } from '../../integrations/claude';
import { ReviewDashboard } from '../../review/dashboard';
import { pushFile } from '../../integrations/github';
import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';

const OUTPUT_DIR = process.env.CONTENT_OUTPUT_DIR ?? './output/content';
const TRAINING_DIR = process.env.TRAINING_DOCS_DIR ?? './output/training-docs';

interface ContentRequest {
  type: 'blog' | 'social' | 'email' | 'ad';
  topic: string;
  keywords?: string[];
  tone?: string;
  audience?: string;
  wordCount?: number;
}

async function generateContent(request: ContentRequest): Promise<string> {
  const systemPrompt = `You are a professional content writer for HaiHelper — an AI-powered platform helping businesses with AI automation.
Tone: ${request.tone ?? 'professional yet friendly'}.
Audience: ${request.audience ?? 'small to medium business owners'}.`;

  const prompt = `Write a ${request.type} about: ${request.topic}
${request.keywords ? `Target keywords: ${request.keywords.join(', ')}` : ''}
${request.wordCount ? `Target length: ~${request.wordCount} words` : ''}

Include:
- Compelling headline/title
- Engaging introduction
- Main content with subheadings
- Clear call to action
- SEO-friendly structure`;

  return await askClaude(prompt, systemPrompt);
}

async function runContentAgent() {
  const dashboard = new ReviewDashboard();
  await fs.ensureDir(OUTPUT_DIR);
  await fs.ensureDir(TRAINING_DIR);

  console.log(chalk.bold.cyan('\n=== Content Generation Agent ===\n'));

  // Content calendar — customize these topics
  const contentRequests: ContentRequest[] = [
    {
      type: 'blog',
      topic: 'How AI automation saves small businesses 10+ hours per week',
      keywords: ['AI automation', 'small business', 'productivity', 'time saving'],
      wordCount: 800,
    },
    {
      type: 'social',
      topic: 'Quick tip: Using AI to automate your social media presence',
      tone: 'casual and engaging',
      wordCount: 150,
    },
    {
      type: 'email',
      topic: 'Introducing our new AI features for business automation',
      audience: 'existing HaiHelper users',
      wordCount: 300,
    },
  ];

  for (const request of contentRequests) {
    console.log(chalk.gray(`Generating ${request.type}: ${request.topic}`));

    const content = await generateContent(request);
    const fileName = `${request.type}-${Date.now()}.md`;
    const localPath = path.join(OUTPUT_DIR, fileName);

    // Save locally
    await fs.writeFile(localPath, `# ${request.topic}\n\n${content}`);

    // Also save to training docs for the GenAI bot
    await fs.writeFile(
      path.join(TRAINING_DIR, fileName),
      `---\ntype: ${request.type}\ntopic: ${request.topic}\ngenerated: ${new Date().toISOString()}\n---\n\n${content}`
    );

    // Queue for approval + GitHub push
    await dashboard.addToQueue({
      agent: 'content',
      action: 'publish-content',
      title: `${request.type.toUpperCase()}: ${request.topic}`,
      preview: content.slice(0, 500) + '...',
      payload: {
        request,
        content,
        fileName,
        githubPath: `content/${fileName}`,
      },
    });
  }

  console.log(chalk.green('\n✓ Content drafts ready. Run `npm run review` to approve.\n'));
}

runContentAgent().catch(console.error);
