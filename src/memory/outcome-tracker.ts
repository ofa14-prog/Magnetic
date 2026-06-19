import { createLogger } from '../core/logger.js'
import type { AgentResult } from '../core/types.js'
import type { OutcomeRepository } from './repositories/outcome.repo.js'

const logger = createLogger('memory:outcome-tracker')

export class OutcomeTracker {
  constructor(private repo: OutcomeRepository) {}

  track(result: AgentResult, agentType: string, taskType: string): void {
    this.repo.save({
      taskId: result.taskId,
      agentId: result.agentId,
      agentType,
      taskType,
      success: result.success,
      tokensUsed: result.tokensUsed,
      durationMs: result.durationMs,
      timestamp: new Date(),
    })
    logger.debug(`Outcome tracked: ${agentType}/${taskType} success=${result.success}`)
  }
}
