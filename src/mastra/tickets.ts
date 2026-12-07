import { createTool } from '@mastra/core/tools';
import { Workspace } from '@mastra/core/workspace';
import { RailwaySandbox } from '@mastra/railway';
import { z } from 'zod';
import { triageScript } from './triage-script.js';

export const inspectTickets = createTool({
  id: 'inspect-ticket-export',
  description: 'Parse a support-ticket CSV, group open issues, and identify tickets marked urgent.',
  inputSchema: z.object({ csv: z.string().min(1).max(16_000) }),
  outputSchema: z.object({ report: z.string() }),
  execute: async ({ csv }) => {
    const sandbox = new RailwaySandbox({ idleTimeoutMinutes: 5 });
    const workspace = new Workspace({ sandbox });
    try {
      await workspace.init();
      const setup = await sandbox.executeCommand('npm', [
        'install', '--prefix', '/tmp/ticket-parser', '--no-audit', '--no-fund', 'csv-parse@7.0.3',
      ], { timeout: 60_000 });
      if (setup.exitCode !== 0) throw new Error('Could not prepare the CSV parser');
      const result = await sandbox.executeCommand('node', ['-e', triageScript], {
        env: { TICKETS_CSV: csv },
        timeout: 15_000,
        maxRetainedBytes: 128 * 1024,
      });
      if (result.exitCode !== 0) throw new Error(`Ticket analysis failed: ${result.stderr}`);
      return { report: result.stdout.trim() };
    } finally {
      await workspace.destroy();
    }
  },
});
