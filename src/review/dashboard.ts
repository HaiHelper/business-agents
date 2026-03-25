import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';

export interface QueueItem {
  id: string;
  agent: string;
  action: string;
  title: string;
  preview: string;
  payload: unknown;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

const QUEUE_DIR = process.env.APPROVAL_QUEUE_DIR ?? './queue';

export class ReviewDashboard {
  private queueDir: string;

  constructor() {
    this.queueDir = path.resolve(QUEUE_DIR);
    fs.ensureDirSync(this.queueDir);
  }

  async addToQueue(item: Omit<QueueItem, 'id' | 'createdAt' | 'status'>): Promise<string> {
    const id = `${item.agent}-${Date.now()}`;
    const entry: QueueItem = {
      ...item,
      id,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    await fs.writeJson(path.join(this.queueDir, `${id}.json`), entry, { spaces: 2 });
    console.log(chalk.green(`\n✓ Queued for your review: ${item.title}`));
    return id;
  }

  async getPending(): Promise<QueueItem[]> {
    const files = await fs.readdir(this.queueDir);
    const items: QueueItem[] = [];
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      const item: QueueItem = await fs.readJson(path.join(this.queueDir, file));
      if (item.status === 'pending') items.push(item);
    }
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async showPendingCount() {
    const pending = await this.getPending();
    if (pending.length === 0) {
      console.log(chalk.gray('No items pending review.\n'));
    } else {
      console.log(chalk.yellow(`\n${pending.length} item(s) pending your approval.`));
      console.log(chalk.gray('Run: npm run review\n'));
    }
  }

  async runInteractiveReview() {
    const pending = await this.getPending();

    if (pending.length === 0) {
      console.log(chalk.green('\nAll clear! No pending items.\n'));
      return;
    }

    console.log(chalk.bold.cyan(`\n=== Review Queue (${pending.length} items) ===\n`));

    for (const item of pending) {
      console.log(chalk.bold(`[${item.agent.toUpperCase()}] ${item.title}`));
      console.log(chalk.gray(`Action: ${item.action}`));
      console.log(chalk.gray(`Created: ${new Date(item.createdAt).toLocaleString()}`));
      console.log(chalk.white('\n--- Preview ---'));
      console.log(item.preview);
      console.log(chalk.gray('---------------\n'));

      const { decision } = await inquirer.prompt([
        {
          type: 'list',
          name: 'decision',
          message: 'What would you like to do?',
          choices: [
            { name: 'Approve & Execute', value: 'approve' },
            { name: 'Reject', value: 'reject' },
            { name: 'Skip (decide later)', value: 'skip' },
          ],
        },
      ]);

      if (decision === 'approve') {
        await this.updateStatus(item.id, 'approved');
        await this.execute(item);
        console.log(chalk.green('✓ Approved and executed.\n'));
      } else if (decision === 'reject') {
        await this.updateStatus(item.id, 'rejected');
        console.log(chalk.red('✗ Rejected.\n'));
      } else {
        console.log(chalk.gray('Skipped.\n'));
      }
    }
  }

  private async updateStatus(id: string, status: 'approved' | 'rejected') {
    const file = path.join(this.queueDir, `${id}.json`);
    const item: QueueItem = await fs.readJson(file);
    item.status = status;
    await fs.writeJson(file, item, { spaces: 2 });
  }

  private async execute(item: QueueItem) {
    // Dynamically load the agent's executor
    try {
      const mod = await import(`../agents/${item.agent}/executor`);
      await mod.execute(item.payload);
    } catch {
      console.log(chalk.yellow(`Note: No executor found for ${item.agent} — payload saved to queue.`));
    }
  }
}
