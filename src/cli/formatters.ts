import chalk from 'chalk'
import Table from 'cli-table3'

export const fmt = {
  success: (msg: string) => chalk.green('✓') + ' ' + msg,
  error: (msg: string) => chalk.red('✗') + ' ' + msg,
  info: (msg: string) => chalk.cyan('ℹ') + ' ' + msg,
  warn: (msg: string) => chalk.yellow('⚠') + ' ' + msg,
  dim: (msg: string) => chalk.dim(msg),
  bold: (msg: string) => chalk.bold(msg),
  heading: (msg: string) => chalk.bold.underline(msg),
}

export function agentTable(rows: Array<{
  id: string
  type: string
  status: string
  capabilities: string
}>): string {
  const table = new Table({
    head: [chalk.bold('ID'), chalk.bold('Type'), chalk.bold('Status'), chalk.bold('Capabilities')],
    style: { head: [], border: [] },
  })
  for (const r of rows) {
    const status = r.status === 'idle' ? chalk.green(r.status) : chalk.yellow(r.status)
    table.push([chalk.dim(r.id.slice(0, 8)), r.type, status, r.capabilities])
  }
  return table.toString()
}

export function historyTable(rows: Array<{
  id: string
  agentType: string
  taskType: string
  success: boolean
  tokensUsed: number
  durationMs: number
  timestamp: Date
}>): string {
  const table = new Table({
    head: [
      chalk.bold('Time'),
      chalk.bold('Agent'),
      chalk.bold('Task Type'),
      chalk.bold('Result'),
      chalk.bold('Tokens'),
      chalk.bold('Duration'),
    ],
    style: { head: [], border: [] },
  })
  for (const r of rows) {
    const ts = r.timestamp.toLocaleTimeString()
    const result = r.success ? chalk.green('ok') : chalk.red('fail')
    table.push([ts, r.agentType, r.taskType, result, String(r.tokensUsed), `${r.durationMs}ms`])
  }
  return table.toString()
}
