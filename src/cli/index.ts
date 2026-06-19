import { program } from 'commander'
import { makeRunCommand } from './commands/run.js'
import { makeSwarmCommand } from './commands/swarm.js'
import { makeStatusCommand } from './commands/status.js'
import { makeHistoryCommand } from './commands/history.js'

program
  .name('magnetic')
  .description('Enterprise AI agent orchestration platform')
  .version('0.1.0')

program.addCommand(makeRunCommand())
program.addCommand(makeSwarmCommand())
program.addCommand(makeStatusCommand())
program.addCommand(makeHistoryCommand())

program.parse()
