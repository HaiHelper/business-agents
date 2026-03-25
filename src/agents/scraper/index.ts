import dotenv from 'dotenv';
dotenv.config();

import axios from 'axios';
import * as cheerio from 'cheerio';
import { askClaude } from '../../integrations/claude';
import { ReviewDashboard } from '../../review/dashboard';
import { pushFile } from '../../integrations/github';
import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';

const TRAINING_DIR = process.env.TRAINING_DOCS_DIR ?? './output/training-docs';

interface ScrapedPage {
  url: string;
  title: string;
  content: string;
  scrapedAt: string;
}

async function scrapePage(url: string): Promise<ScrapedPage> {
  const { data } = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HaiHelperBot/1.0)' },
    timeout: 15000,
  });
  const $ = cheerio.load(data);

  // Remove nav, footer, scripts, styles
  $('nav, footer, script, style, .cookie-banner, #cookie-notice').remove();

  const title = $('title').text().trim();
  const content = $('main, article, .content, body')
    .first()
    .text()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 5000);

  return { url, title, content, scrapedAt: new Date().toISOString() };
}

async function processIntoTrainingDoc(scraped: ScrapedPage): Promise<string> {
  const prompt = `You are preparing training data for an AI business assistant.

Extract and structure the following web content into a clean, factual training document.
Include: key facts, services/products mentioned, value propositions, and any business-relevant information.
Remove any navigation text, promotional fluff, or irrelevant UI text.

Source URL: ${scraped.url}
Content:
${scraped.content}

Output as a well-structured markdown document.`;

  return await askClaude(prompt, 'You create concise, high-quality training documents for AI systems.');
}

async function runScraperAgent() {
  const dashboard = new ReviewDashboard();
  await fs.ensureDir(TRAINING_DIR);

  console.log(chalk.bold.cyan('\n=== Web Scraper + Training Doc Agent ===\n'));

  // Add competitor/source URLs to scrape
  const targetUrls: string[] = (process.env.SCRAPE_TARGET_URLS ?? '').split(',').filter(Boolean);

  if (targetUrls.length === 0) {
    console.log(chalk.yellow('No SCRAPE_TARGET_URLS set in .env. Add comma-separated URLs.'));
    return;
  }

  for (const url of targetUrls) {
    console.log(chalk.gray(`Scraping: ${url}`));

    const scraped = await scrapePage(url);
    const trainingDoc = await processIntoTrainingDoc(scraped);

    const slug = url.replace(/https?:\/\//, '').replace(/[^a-z0-9]/gi, '-').slice(0, 50);
    const fileName = `training-${slug}-${Date.now()}.md`;

    await fs.writeFile(
      path.join(TRAINING_DIR, fileName),
      `---\nsource: ${url}\nscraped: ${scraped.scrapedAt}\ntype: training-doc\n---\n\n${trainingDoc}`
    );

    await dashboard.addToQueue({
      agent: 'scraper',
      action: 'push-training-doc',
      title: `Training Doc: ${scraped.title}`,
      preview: trainingDoc.slice(0, 400) + '...',
      payload: {
        url,
        trainingDoc,
        githubPath: `training-docs/${fileName}`,
        fileName,
      },
    });
  }

  console.log(chalk.green('\n✓ Scraping complete. Run `npm run review` to approve training docs.\n'));
}

runScraperAgent().catch(console.error);
