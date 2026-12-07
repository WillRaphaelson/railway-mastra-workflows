export const triageScript = String.raw`
const fs = require('node:fs');
const { createRequire } = require('node:module');
const load = createRequire('/tmp/ticket-parser/package.json');
const { parse } = load('csv-parse/sync');
fs.writeFileSync('/tmp/tickets.csv', process.env.TICKETS_CSV, 'utf8');
const rows = parse(fs.readFileSync('/tmp/tickets.csv'), {
  columns: true,
  skip_empty_lines: true,
  bom: true,
});
const fields = ['id', 'customer', 'topic', 'status', 'priority', 'summary'];
if (rows.some(row => fields.some(key => typeof row[key] !== 'string'))) {
  throw new Error('The export must include id, customer, topic, status, priority, and summary');
}
const open = rows.filter(row => !['closed', 'resolved'].includes(row.status.toLowerCase()));
const topics = new Map();
for (const row of open) {
  const group = topics.get(row.topic) || { topic: row.topic, count: 0, ticketIds: [] };
  group.count++;
  group.ticketIds.push(row.id);
  topics.set(row.topic, group);
}
const report = {
  totalTickets: rows.length,
  openTickets: open.length,
  urgentTicketIds: open.filter(row => row.priority.toLowerCase() === 'urgent').map(row => row.id),
  recurringIssues: [...topics.values()].sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic)),
  tickets: open,
};
fs.writeFileSync('/tmp/triage-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
`;
