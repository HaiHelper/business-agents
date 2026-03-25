import dotenv from 'dotenv';
dotenv.config();

import cron from 'node-cron';
import chalk from 'chalk';
import { execSync } from 'child_process';

function run(script: string) {
  try {
    execSync(`npx ts-node ${script}`, { stdio: 'inherit', cwd: process.cwd() });
  } catch (err) {
    console.error(chalk.red(`Error running ${script}:`), err);
  }
}

console.log(chalk.bold.cyan('\n=== Business Agent Scheduler Started ===\n'));
console.log(chalk.gray('All agents will queue items for your review — nothing posts automatically.\n'));

// Monday 8am — Weekly social calendar
cron.schedule('0 8 * * 1', () => {
  console.log(chalk.blue('[CRON] Generating weekly social calendar...'));
  run('src/agents/social/index.ts');
});

// Monday 8:30am — Weekly content drafts
cron.schedule('30 8 * * 1', () => {
  console.log(chalk.blue('[CRON] Generating content drafts...'));
  run('src/agents/content/index.ts');
});

// Every Tuesday 9am — SEO audit
cron.schedule('0 9 * * 2', () => {
  console.log(chalk.blue('[CRON] Running SEO audit...'));
  run('src/agents/seo/index.ts');
});

// Wednesday 9am — Email campaigns
cron.schedule('0 9 * * 3', () => {
  console.log(chalk.blue('[CRON] Drafting email campaigns...'));
  run('src/agents/email/index.ts');
});

// Friday 9am — Analytics report
cron.schedule('0 9 * * 5', () => {
  console.log(chalk.blue('[CRON] Pulling analytics report...'));
  run('src/agents/analytics/index.ts');
});

// Daily 2am — Web scraping + training docs
cron.schedule('0 2 * * *', () => {
  console.log(chalk.blue('[CRON] Scraping web content...'));
  run('src/agents/scraper/index.ts');
});

console.log(chalk.green('Scheduler active. Schedule:'));
console.log('  Mon 8:00am  → Social calendar');
console.log('  Mon 8:30am  → Content drafts');
console.log('  Tue 9:00am  → SEO audit');
console.log('  Wed 9:00am  → Email campaigns');
console.log('  Fri 9:00am  → Analytics report');
console.log('  Daily 2am   → Web scraping\n');
