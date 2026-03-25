import dotenv from 'dotenv';
dotenv.config();

import { fetchTrafficReport, fetchTopPages } from '../../integrations/google-analytics';
import { askClaude } from '../../integrations/claude';
import { ReviewDashboard } from '../../review/dashboard';
import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';

const OUTPUT_DIR = process.env.CONTENT_OUTPUT_DIR ?? './output/reports';

async function runAnalyticsAgent() {
  const dashboard = new ReviewDashboard();
  await fs.ensureDir(OUTPUT_DIR);

  console.log(chalk.bold.cyan('\n=== Analytics Report Agent ===\n'));
  console.log(chalk.gray('Fetching Google Analytics data...'));

  const [trafficData, topPages] = await Promise.all([
    fetchTrafficReport(),
    fetchTopPages(),
  ]);

  // Summarise raw data for Claude
  const rows = trafficData.rows?.slice(0, 20) ?? [];
  const summary = rows.map(row => ({
    path: row.dimensionValues?.[0]?.value,
    source: row.dimensionValues?.[1]?.value,
    country: row.dimensionValues?.[2]?.value,
    sessions: row.metricValues?.[0]?.value,
    users: row.metricValues?.[1]?.value,
    bounceRate: row.metricValues?.[2]?.value,
  }));

  const topPagesSummary = (topPages.rows ?? []).slice(0, 10).map(row => ({
    path: row.dimensionValues?.[0]?.value,
    title: row.dimensionValues?.[1]?.value,
    views: row.metricValues?.[0]?.value,
    avgDuration: row.metricValues?.[1]?.value,
  }));

  const prompt = `You are a digital marketing analyst. Analyze this Google Analytics data for HaiHelper and produce a weekly business report.

Traffic Data (last 30 days):
${JSON.stringify(summary, null, 2)}

Top Pages:
${JSON.stringify(topPagesSummary, null, 2)}

Please provide:
1. Executive summary (3-4 bullet points)
2. Top performing content/pages
3. Traffic source breakdown and insights
4. Concerning trends or drops
5. 3 specific actionable recommendations
6. Suggested content topics based on high-traffic pages

Format as a clean markdown report.`;

  const report = await askClaude(prompt, 'You are an expert digital marketing analyst. Be specific and data-driven.');

  const fileName = `analytics-report-${new Date().toISOString().split('T')[0]}.md`;
  const localPath = path.join(OUTPUT_DIR, fileName);
  await fs.writeFile(localPath, report);

  await dashboard.addToQueue({
    agent: 'analytics',
    action: 'save-report',
    title: `Analytics Report — ${new Date().toLocaleDateString()}`,
    preview: report.slice(0, 600) + '...',
    payload: { report, fileName, localPath },
  });

  console.log(chalk.green('\n✓ Analytics report ready. Run `npm run review` to view.\n'));
}

runAnalyticsAgent().catch(console.error);
