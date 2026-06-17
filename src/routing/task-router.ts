import { createLogger } from '../core/logger.js'
import { RoutingError } from '../core/errors.js'
import { CapabilityMatcher } from './capability-matcher.js'
import { bestFit } from './strategies/best-fit.js'
import { roundRobin } from './strategies/round-robin.js'
import { costOptimized } from './strategies/cost-optimized.js'
import type { Task, RoutingStrategy, Pattern } from '../core/types.js'
import type { BaseAgent } from '../agents/base.js'
import type { AgentRegistry } from '../agents/registry.js'

const logger = createLogger('routing:router')

export class TaskRouter {
  private strategy: RoutingStrategy
  private patterns: Pattern[] = []
  private matcher = new CapabilityMatcher()

  constructor(
    private registry: AgentRegistry,
    strategy: RoutingStrategy = 'best_fit',
  ) {
    this.strategy = strategy
  }

  setStrategy(strategy: RoutingStrategy): void {
    this.strategy = strategy
    logger.info(`Routing strategy changed to: ${strategy}`)
  }

  updatePatterns(patterns: Pattern[]): void {
    this.patterns = patterns
    logger.debug(`Patterns updated: ${patterns.length} patterns loaded`)
  }

  route(task: Task): BaseAgent {
    const candidates = this.registry.findForTask(task)
    if (candidates.length === 0) {
      throw new RoutingError('No agents found for task', { taskId: task.id, taskType: task.type })
    }

    logger.debug(`Routing task ${task.id} via ${this.strategy}`, { candidates: candidates.length })

    switch (this.strategy) {
      case 'best_fit':
        return bestFit(candidates, task)
      case 'round_robin':
        return roundRobin(candidates, task)
      case 'cost_optimized':
        return costOptimized(candidates, task, this.patterns)
      default:
        throw new RoutingError(`Unknown strategy: ${this.strategy}`)
    }
  }

  rankCandidates(task: Task) {
    const candidates = this.registry.findForTask(task)
    return this.matcher.rankAgents(candidates, task)
  }
}
