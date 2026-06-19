import { Command } from 'commander'
import { randomUUID } from 'node:crypto'
import { CoderAgent } from '../../agents/coder.js'
import { ReviewerAgent } from '../../agents/reviewer.js'
import { SecurityAgent } from '../../agents/security.js'
import { TesterAgent } from '../../agents/tester.js'
import { globalAgentRegistry } from '../../agents/registry.js'
import { ClaudeProvider } from '../../providers/claude.js'
import { OpenAIProvider } from '../../providers/openai.js'
import { OllamaProvider } from '../../providers/ollama.js'
import { globalRegistry } from '../../providers/registry.js'
import { SwarmManager } from '../../swarm/swarm-manager.js'
import { fmt } from '../formatters.js'
import { TaskSchema } from '../../core/types.js'
import type { LLMProvider } from '../../providers/base.js'
import type { BaseAgent } from '../../agents/base.js'

function registerDefaultProviders(): void {
  if (process.env['ANTHROPIC_API_KEY']) globalRegistry.register('claude', new ClaudeProvider())
  if (process.env['OPENAI_API_KEY']) globalRegistry.register('openai', new OpenAIProvider())
  if (process.env['OLLAMA_HOST'] || process.env['OLLAMA_BASE_URL']) globalRegistry.register('ollama', new OllamaProvider())
}

type AgentFactory = (p: LLMProvider) => BaseAgent
const AGENT_FACTORIES: Record<string, AgentFactory> = {
  coder: p => new CoderAgent(p),
  reviewer: p => new ReviewerAgent(p),
  security: p => new SecurityAgent(p),
  tester: p => new TesterAgent(p),
}

export function makeSwarmCommand(): Command {
  return new Command('swarm')
    .description('Launch a swarm to complete a goal with multiple agents')
    .argument('<goal>', 'goal description')
    .option('-a, --agents <types>', 'comma-separated agent types', 'coder,reviewer')
    .option('-s, --strategy <name>', 'routing strategy (best_fit|round_robin|cost_optimized)', 'best_fit')
    .action(async (goal: string, opts: { agents: string; strategy: string }) => {
      registerDefaultProviders()

      const provider = await globalRegistry.getAvailable()
      if (!provider) {
        console.error(fmt.error('No LLM provider available. Set ANTHROPIC_API_KEY, OPENAI_API_KEY, or OLLAMA_HOST.'))
        process.exit(1)
      }

      const types = opts.agents.split(',').map(s => s.trim())
      for (const t of types) {
        const factory = AGENT_FACTORIES[t]
        if (!factory) {
          console.error(fmt.error(`Unknown agent type: ${t}. Valid: ${Object.keys(AGENT_FACTORIES).join(', ')}`))
          process.exit(1)
        }
        globalAgentRegistry.register(factory(provider))
      }

      const swarmId = randomUUID()
      const manager = new SwarmManager({
        id: swarmId,
        name: 'cli-swarm',
        agents: [],
        routingStrategy: (opts.strategy as 'best_fit' | 'round_robin' | 'cost_optimized') ?? 'best_fit',
        maxConcurrentTasks: types.length,
        timeoutMs: 120_000,
      }, globalAgentRegistry)
      await manager.start()
      console.log(fmt.info(`Swarm ${swarmId.slice(0, 8)} started  agents: ${types.join(', ')}`))

      const task = TaskSchema.parse({
        id: randomUUID(),
        type: 'code_gen',
        description: goal,
        priority: 'medium',
      })

      manager.submitTask(task)
      console.log(fmt.info(`Task ${task.id.slice(0, 8)} queued`))

      let result
      try {
        result = await manager.processNext()
      } catch (err) {
        manager.stop()
        console.error(fmt.error(`Swarm error: ${err instanceof Error ? err.message : String(err)}`))
        process.exit(1)
      }
      manager.stop()

      if (!result) {
        console.error(fmt.error('No result returned from swarm.'))
        process.exit(1)
      }

      if (result.success) {
        console.log(fmt.success(`Done  tokens=${result.tokensUsed}  duration=${result.durationMs}ms`))
        console.log()
        console.log(result.output)
      } else {
        console.error(fmt.error(`Swarm task failed: ${result.error ?? 'unknown'}`))
        process.exit(1)
      }
    })
}
