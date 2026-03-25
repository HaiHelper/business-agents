import dotenv from 'dotenv';
dotenv.config();

import axios from 'axios';
import * as cheerio from 'cheerio';
import { askClaude } from '../../integrations/claude';
import { ReviewDashboard } from '../../review/dashboard';
import chalk from 'chalk';

interface SEOAudit {
  url: string;
  title: string;
  metaDescription: string;
  headings: { h1: string[]; h2: string[]; h3: string[] };
  wordCount: number;
  imageAltTags: { src: string; alt: string }[];
  canonicalUrl: string;
  issues: string[];
}

async function scrapePage(url: string): Promise<SEOAudit> {
  const { data } = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HaiHelperBot/1.0)' },
  });
  const $ = cheerio.load(data);

  const title = $('title').text().trim();
  const metaDescription = $('meta[name="description"]').attr('content') ?? '';
  const canonicalUrl = $('link[rel="canonical"]').attr('href') ?? '';

  const h1s = $('h1').map((_, el) => $(el).text().trim()).get();
  const h2s = $('h2').map((_, el) => $(el).text().trim()).get();
  const h3s = $('h3').map((_, el) => $(el).text().trim()).get();

  const images = $('img').map((_, el) => ({
    src: $(el).attr('src') ?? '',
    alt: $(el).attr('alt') ?? '',
  })).get();

  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.split(' ').length;

  const issues: string[] = [];
  if (!title) issues.push('Missing page title');
  if (title.length > 60) issues.push(`Title too long (${title.length} chars, max 60)`);
  if (!metaDescription) issues.push('Missing meta description');
  if (metaDescription.length > 160) issues.push(`Meta description too long (${metaDescription.length} chars, max 160)`);
  if (h1s.length === 0) issues.push('Missing H1 tag');
  if (h1s.length > 1) issues.push(`Multiple H1 tags found (${h1s.length})`);
  if (wordCount < 300) issues.push(`Low word count (${wordCount} words, aim for 300+)`);
  const imagesWithoutAlt = images.filter(img => !img.alt);
  if (imagesWithoutAlt.length > 0) issues.push(`${imagesWithoutAlt.length} image(s) missing alt text`);

  return { url, title, metaDescription, headings: { h1: h1s, h2: h2s, h3: h3s }, wordCount, imageAltTags: images, canonicalUrl, issues };
}

async function runSEOAgent(urls: string[]) {
  const dashboard = new ReviewDashboard();
  console.log(chalk.bold.cyan('\n=== SEO Agent Running ===\n'));

  for (const url of urls) {
    console.log(chalk.gray(`Auditing: ${url}`));

    const audit = await scrapePage(url);

    const prompt = `
You are an SEO expert. Here is an audit of the page: ${url}

Title: ${audit.title}
Meta Description: ${audit.metaDescription}
H1 Tags: ${audit.headings.h1.join(', ')}
H2 Tags: ${audit.headings.h2.slice(0, 5).join(', ')}
Word Count: ${audit.wordCount}
Issues Found: ${audit.issues.join('; ')}

Please provide:
1. An improved page title (max 60 chars)
2. An improved meta description (max 155 chars)
3. 5 keyword suggestions for this page
4. 3 content improvement recommendations
5. Priority fixes (ordered by impact)

Format as JSON.`;

    const suggestions = await askClaude(prompt, 'You are an expert SEO strategist. Always respond with valid JSON.');

    const preview = `URL: ${url}\n\nIssues: ${audit.issues.join(', ')}\n\nClaude Suggestions:\n${suggestions}`;

    await dashboard.addToQueue({
      agent: 'seo',
      action: 'apply-seo-improvements',
      title: `SEO Audit: ${url}`,
      preview,
      payload: { url, audit, suggestions },
    });
  }

  console.log(chalk.green('\n✓ SEO audits complete. Run `npm run review` to approve changes.\n'));
}

// Default: audit a list of URLs from env or args
const urls = process.argv.slice(2).length > 0
  ? process.argv.slice(2)
  : (process.env.SEO_TARGET_URLS ?? 'https://haihelper.com.au').split(',');

runSEOAgent(urls).catch(console.error);
