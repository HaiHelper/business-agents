import dotenv from 'dotenv';
dotenv.config();

import { askClaude } from '../../integrations/claude';
import { ReviewDashboard } from '../../review/dashboard';
import chalk from 'chalk';
import { addDays, format } from 'date-fns';

interface SocialPost {
  platform: 'facebook' | 'instagram' | 'both';
  caption: string;
  hashtags: string[];
  scheduledFor: Date;
  imagePrompt?: string; // Prompt for Canva/image generation
  type: 'post' | 'story' | 'reel';
}

async function generateSocialCalendar(weekStartDate: Date): Promise<SocialPost[]> {
  const weekStr = format(weekStartDate, 'MMMM d, yyyy');

  const prompt = `Create a 7-day social media content calendar for HaiHelper (an AI business automation platform) starting ${weekStr}.

Generate 7 posts (one per day) across Facebook and Instagram.
Mix of: educational tips, product highlights, customer pain points, behind-the-scenes, calls to action.

For each post provide:
- platform: "facebook", "instagram", or "both"
- caption: engaging caption text
- hashtags: array of relevant hashtags (max 15 for Instagram, 3-5 for Facebook)
- dayOffset: 0-6 (days from start date)
- type: "post", "story", or "reel"
- imagePrompt: brief description of ideal image/visual for Canva

Return as a JSON array.`;

  const response = await askClaude(
    prompt,
    'You are a social media strategist specializing in B2B SaaS and AI products. Always return valid JSON.'
  );

  // Parse JSON from Claude response
  const jsonMatch = response.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('Could not parse social calendar from Claude response');

  const raw = JSON.parse(jsonMatch[0]);

  return raw.map((item: { dayOffset?: number; platform?: string; caption?: string; hashtags?: string[]; type?: string; imagePrompt?: string }) => ({
    platform: item.platform ?? 'both',
    caption: item.caption ?? '',
    hashtags: item.hashtags ?? [],
    scheduledFor: addDays(weekStartDate, item.dayOffset ?? 0),
    imagePrompt: item.imagePrompt,
    type: item.type ?? 'post',
  }));
}

async function runSocialAgent() {
  const dashboard = new ReviewDashboard();
  console.log(chalk.bold.cyan('\n=== Social Media Agent ===\n'));

  const weekStart = new Date();
  const posts = await generateSocialCalendar(weekStart);

  console.log(chalk.gray(`Generated ${posts.length} posts for the week.\n`));

  for (const post of posts) {
    const dateStr = format(post.scheduledFor, 'EEE MMM d');
    const preview = [
      `Platform: ${post.platform.toUpperCase()}`,
      `Type: ${post.type}`,
      `Date: ${dateStr}`,
      `\nCaption:\n${post.caption}`,
      `\nHashtags: ${post.hashtags.join(' ')}`,
      post.imagePrompt ? `\nImage: ${post.imagePrompt}` : '',
    ].join('\n');

    await dashboard.addToQueue({
      agent: 'social',
      action: 'schedule-post',
      title: `${post.platform.toUpperCase()} ${post.type} — ${dateStr}`,
      preview,
      payload: post,
    });
  }

  console.log(chalk.green('\n✓ Social calendar ready. Run `npm run review` to approve posts.\n'));
}

runSocialAgent().catch(console.error);
