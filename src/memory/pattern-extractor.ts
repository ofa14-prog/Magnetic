import { createLogger } from '../core/logger.js'
import type { Pattern } from '../core/types.js'
import type { OutcomeRepository } from './repositories/outcome.repo.js'
import type { PatternRepository } from './repositories/pattern.repo.js'

const MIN_SAMPLES = 10
const logger = createLogger('memory:pattern-extractor')

export class PatternExtractor {
  constructor(
    private outcomeRepo: OutcomeRepository,
    private patternRepo: PatternRepository,
  ) {}

  extractForPair(agentType: string, taskType: string): Pattern | null {
    const outcomes = this.outcomeRepo.findByAgentAndTaskType(agentType, taskType)
    if (outcomes.length < MIN_SAMPLES) {
      logger.debug(`Not enough samples for ${agentType}/${taskType}: ${outcomes.length}/${MIN_SAMPLES}`)
      return null
    }

    const successCount = outcomes.filter(o => o.success).length
    const successRate = successCount / outcomes.length
    const avgTokens = outcomes.reduce((s, o) => s + o.tokensUsed, 0) / outcomes.length
    const avgDurationMs = outcomes.reduce((s, o) => s + o.durationMs, 0) / outcomes.length

    const pattern = this.patternRepo.upsert({
      agentType,
      taskType,
      successRate,
      avgTokens,
      avgDurationMs,
      sampleCount: outcomes.length,
      lastUpdated: new Date(),
    })

    logger.info(`Pattern extracted: ${agentType}/${taskType} successRate=${successRate.toFixed(2)}`)
    return pattern
  }

  extractAll(pairs: Array<{ agentType: string; taskType: string }>): Pattern[] {
    return pairs
      .map(p => this.extractForPair(p.agentType, p.taskType))
      .filter((p): p is Pattern => p !== null)
  }
}
