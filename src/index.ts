import dotenv from 'dotenv';
dotenv.config();

import chalk from 'chalk';
import { ReviewDashboard } from './review/dashboard';

async function main() {
  console.log(chalk.bold.cyan('\n========================================'));
  console.log(chalk.bold.cyan('   HaiHelper Business Agents'));
  console.log(chalk.bold.cyan('========================================\n'));

  console.log(chalk.yellow('Available commands:'));
  console.log('  npm run agent:seo        → Run SEO audit + meta tag analysis');
  console.log('  npm run agent:content    → Generate content drafts');
  console.log('  npm run agent:scraper    → Scrape web for updates + training docs');
  console.log('  npm run agent:analytics  → Pull analytics report');
  console.log('  npm run agent:social     → Draft + queue social posts');
  console.log('  npm run agent:email      → Draft email campaigns');
  console.log('  npm run scheduler        → Start all agents on schedule');
  console.log('  npm run review           → Open approval dashboard\n');

  const dashboard = new ReviewDashboard();
  await dashboard.showPendingCount();
}

main().catch(console.error);
