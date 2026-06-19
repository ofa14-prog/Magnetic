import { Command } from 'commander'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { existsSync } from 'node:fs'
import { initDatabase } from '../../memory/schema.js'
import { OutcomeRepository } from '../../memory/repositories/outcome.repo.js'
import { fmt, historyTable } from '../formatters.js'

const DEFAULT_DB = join(homedir(), '.magnetic', 'outcomes.db')

export function makeHistoryCommand(): Command {
  return new Command('history')
    .description('Show recent task outcomes')
    .option('-l, --limit <n>', 'max rows to show', '20')
    .option('--db <path>', 'path to outcomes database', DEFAULT_DB)
    .option('--agent <type>', 'filter by agent type', 'coder')
    .option('--task-type <type>', 'filter by task type', 'code_gen')
    .action((opts: { limit: string; db: string; agent: string; taskType: string }) => {
      if (!existsSync(opts.db)) {
        console.log(fmt.info(`No history database at ${opts.db}`))
        console.log(fmt.dim('History is recorded automatically when tasks run.'))
        return
      }

      const db = initDatabase(opts.db)
      const repo = new OutcomeRepository(db)
      const limit = parseInt(opts.limit, 10)
      const outcomes = repo.findByAgentAndTaskType(opts.agent, opts.taskType).slice(0, limit)
      db.close()

      if (outcomes.length === 0) {
        console.log(fmt.info(`No outcomes for agent=${opts.agent} task=${opts.taskType}`))
        return
      }

      console.log('\n' + fmt.heading(`History  ${opts.agent}/${opts.taskType}`))
      console.log(historyTable(outcomes))
      console.log()
    })
}
