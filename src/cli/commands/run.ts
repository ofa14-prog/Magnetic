import { Command } from 'commander'
import { randomUUID } from 'node:crypto'
import { CoderAgent } from '../../agents/coder.js'
import { ReviewerAgent } from '../../agents/reviewer.js'
import { globalAgentRegistry } from '../../agents/registry.js'
import { ClaudeProvider } from '../../providers/claude.js'
import { OpenAIProvider } from '../../providers/openai.js'
import { OllamaProvider } from '../../providers/ollama.js'
import { globalRegistry } from '../../providers/registry.js'
import { TaskRouter } from '../../routing/task-router.js'
import { fmt } from '../formatters.js'
import { TaskSchema } from '../../core/types.js'
import type { TaskPriority } from '../../core/types.js'

function registerDefaultProviders(): void {
  if (process.env['ANTHROPIC_API_KEY']) globalRegistry.register('claude', new ClaudeProvider())
  if (process.env['OPENAI_API_KEY']) globalRegistry.register('openai', new OpenAIProvider())
  if (process.env['OLLAMA_HOST'] || process.env['OLLAMA_BASE_URL']) globalRegistry.register('ollama', new OllamaProvider())
}

export function makeRunCommand(): Command {
  return new Command('run')
    .description('Run a single task with the best available agent')
    .argument('<description>', 'task description')
    .option('-t, --type <type>', 'task type (code_gen|review|test|security)', 'code_gen')
    .option('-p, --priority <level>', 'priority (low|normal|high)', 'normal')
    .option('--dry-run', 'print task without executing', false)
    .action(async (description: string, opts: { type: string; priority: string; dryRun: boolean }) => {
      registerDefaultProviders()

      const provider = await globalRegistry.getAvailable()
      if (!provider) {
        console.error(fmt.error('No LLM provider available. Set ANTHROPIC_API_KEY, OPENAI_API_KEY, or OLLAMA_HOST.'))
        process.exit(1)
      }

      globalAgentRegistry.register(new CoderAgent(provider))
      globalAgentRegistry.register(new ReviewerAgent(provider))

      const task = TaskSchema.parse({
        id: randomUUID(),
        type: opts.type,
        description,
        priority: (opts.priority === 'normal' ? 'medium' : opts.priority) as TaskPriority,
      })

      if (opts.dryRun) {
        console.log(fmt.info(`[dry-run] task ${task.id.slice(0, 8)} type=${task.type}`))
        console.log(fmt.dim(`  ${description}`))
        return
      }

      const router = new TaskRouter(globalAgentRegistry)
      let agent
      try {
        agent = router.route(task)
      } catch {
        console.error(fmt.error('No agent can handle this task type.'))
        process.exit(1)
      }

      console.log(fmt.info(`Routing to ${agent.type} (${agent.id.slice(0, 8)})`))

      let result
      try {
        result = await agent.execute(task)
      } catch (err) {
        console.error(fmt.error(`Agent error: ${err instanceof Error ? err.message : String(err)}`))
        process.exit(1)
      }

      if (result.success) {
        console.log(fmt.success(`Done  tokens=${result.tokensUsed}  duration=${result.durationMs}ms`))
        console.log()
        console.log(result.output)
      } else {
        console.error(fmt.error(`Task failed: ${result.error ?? 'unknown'}`))
        process.exit(1)
      }
    })
}
