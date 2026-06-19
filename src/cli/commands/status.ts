import { Command } from 'commander'
import chalk from 'chalk'
import { globalAgentRegistry } from '../../agents/registry.js'
import { globalRegistry } from '../../providers/registry.js'
import { fmt, agentTable } from '../formatters.js'

export function makeStatusCommand(): Command {
  return new Command('status')
    .description('Show current agent and provider status')
    .action(async () => {
      const providerNames = globalRegistry.list()

      console.log('\n' + fmt.heading('Providers'))
      if (providerNames.length === 0) {
        console.log(fmt.warn('No providers registered. Set ANTHROPIC_API_KEY, OPENAI_API_KEY, or OLLAMA_HOST.'))
      } else {
        for (const name of providerNames) {
          try {
            const provider = globalRegistry.get(name)
            const avail = await provider.isAvailable()
            const tag = avail ? chalk.green('available') : chalk.red('unavailable')
            console.log(`  ${fmt.bold(name)}  ${tag}`)
          } catch {
            console.log(`  ${fmt.bold(name)}  ${chalk.red('error')}`)
          }
        }
      }

      const agents = globalAgentRegistry.list()

      console.log('\n' + fmt.heading('Agents'))
      if (agents.length === 0) {
        console.log(fmt.info('No agents registered. Run a task first to register agents.'))
      } else {
        const rows = agents.map(a => ({
          id: a.id,
          type: a.type,
          status: a.getStatus(),
          capabilities: a.getCapabilities().join(', '),
        }))
        console.log(agentTable(rows))
      }
      console.log()
    })
}
