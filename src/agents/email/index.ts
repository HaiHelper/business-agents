import dotenv from 'dotenv';
dotenv.config();

import { askClaude } from '../../integrations/claude';
import { ReviewDashboard } from '../../review/dashboard';
import { getLists } from '../../integrations/emailoctopus';
import chalk from 'chalk';

interface EmailCampaign {
  name: string;
  subject: string;
  previewText: string;
  htmlContent: string;
  plainTextContent: string;
  fromName: string;
  fromEmail: string;
}

async function generateEmailCampaign(params: {
  topic: string;
  campaignType: 'newsletter' | 'promotional' | 'onboarding' | 're-engagement';
  audience: string;
}): Promise<EmailCampaign> {
  const prompt = `Write a ${params.campaignType} email campaign for HaiHelper about: ${params.topic}

Target audience: ${params.audience}

Provide:
1. Subject line (max 50 chars, compelling, avoid spam words)
2. Preview text (max 100 chars)
3. Full HTML email body (clean, mobile-responsive, inline styles)
4. Plain text version

HaiHelper is an AI automation platform helping businesses save time and grow.
Include a clear CTA button.

Return as JSON with keys: name, subject, previewText, htmlContent, plainTextContent`;

  const response = await askClaude(
    prompt,
    'You are an expert email marketer specializing in SaaS products. Return valid JSON only.'
  );

  const jsonMatch = response.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not parse email content from Claude');

  const parsed = JSON.parse(jsonMatch[0]);
  return {
    ...parsed,
    fromName: 'Sam from HaiHelper',
    fromEmail: 'sam@haihelper.com.au',
  };
}

async function runEmailAgent() {
  const dashboard = new ReviewDashboard();
  console.log(chalk.bold.cyan('\n=== Email Campaign Agent ===\n'));

  // Check available lists
  try {
    const lists = await getLists();
    console.log(chalk.gray(`Found ${lists.length} EmailOctopus list(s).\n`));
  } catch {
    console.log(chalk.yellow('Could not connect to EmailOctopus — check API key in .env\n'));
  }

  const campaigns = [
    {
      topic: 'Monthly product update — new AI features',
      campaignType: 'newsletter' as const,
      audience: 'all subscribers',
    },
    {
      topic: 'Special offer: Upgrade to Pro this week only',
      campaignType: 'promotional' as const,
      audience: 'free tier users',
    },
  ];

  for (const params of campaigns) {
    console.log(chalk.gray(`Drafting: ${params.topic}`));
    const campaign = await generateEmailCampaign(params);

    const preview = [
      `Subject: ${campaign.subject}`,
      `Preview: ${campaign.previewText}`,
      `\n--- Email Body (excerpt) ---`,
      campaign.plainTextContent.slice(0, 400),
    ].join('\n');

    await dashboard.addToQueue({
      agent: 'email',
      action: 'send-campaign',
      title: `Email: ${campaign.subject}`,
      preview,
      payload: campaign,
    });
  }

  console.log(chalk.green('\n✓ Email campaigns drafted. Run `npm run review` to approve.\n'));
}

runEmailAgent().catch(console.error);
