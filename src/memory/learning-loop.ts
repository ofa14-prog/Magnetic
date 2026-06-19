import { createLogger } from '../core/logger.js'
import type { PatternExtractor } from './pattern-extractor.js'
import type { PatternRepository } from './repositories/pattern.repo.js'
import type { TaskRouter } from '../routing/task-router.js'

const logger = createLogger('memory:learning-loop')

export interface LearningLoopConfig {
  intervalMs: number
  agentTaskPairs: Array<{ agentType: string; taskType: string }>
}

export class LearningLoop {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false

  constructor(
    private extractor: PatternExtractor,
    private patternRepo: PatternRepository,
    private router: TaskRouter,
    private config: LearningLoopConfig,
  ) {}

  start(): void {
    if (this.running) return
    this.running = true
    this.timer = setInterval(() => this.runCycle(), this.config.intervalMs)
    logger.info(`Learning loop started (interval: ${this.config.intervalMs}ms)`)
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.running = false
    logger.info('Learning loop stopped')
  }

  runCycle(): void {
    logger.debug('Learning cycle started')
    try {
      const patterns = this.extractor.extractAll(this.config.agentTaskPairs)
      if (patterns.length > 0) {
        const allPatterns = this.patternRepo.findAll()
        this.router.updatePatterns(allPatterns)
        logger.info(`Learning cycle: ${patterns.length} patterns updated`)
      }
    } catch (err) {
      logger.error('Learning cycle failed', { err })
    }
  }

  isRunning(): boolean {
    return this.running
  }
}
