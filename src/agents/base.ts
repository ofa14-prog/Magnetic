import { randomUUID } from 'node:crypto'
import { createLogger } from '../core/logger.js'
import { AgentError } from '../core/errors.js'
import type { Task, AgentResult, AgentCapability, AgentStatus } from '../core/types.js'
import type { LLMProvider } from '../providers/base.js'

export abstract class BaseAgent {
  readonly id: string
  protected status: AgentStatus = 'idle'
  protected logger

  constructor(
    public readonly type: string,
    protected provider: LLMProvider,
    id?: string,
  ) {
    this.id = id ?? randomUUID()
    this.logger = createLogger(`agent:${type}:${this.id.slice(0, 8)}`)
  }

  abstract getCapabilities(): AgentCapability[]
  abstract canHandle(task: Task): boolean
  protected abstract buildPrompt(task: Task): string

  getStatus(): AgentStatus {
    return this.status
  }

  async execute(task: Task): Promise<AgentResult> {
    if (this.status === 'busy') {
      throw new AgentError(`Agent ${this.id} is busy`, this.id)
    }

    this.status = 'busy'
    const start = Date.now()
    this.logger.info(`Executing task ${task.id}`, { type: task.type })

    try {
      const prompt = this.buildPrompt(task)
      const response = await this.provider.complete({
        model: this.provider.defaultModel,
        systemPrompt: this.getSystemPrompt(),
        messages: [{ role: 'user', content: prompt }],
        maxTokens: 4096,
      })

      const result: AgentResult = {
        taskId: task.id,
        agentId: this.id,
        success: true,
        output: response.content,
        tokensUsed: response.tokensUsed,
        durationMs: Date.now() - start,
        metadata: { model: response.model, provider: response.provider },
      }

      this.logger.info(`Task ${task.id} completed`, { tokensUsed: result.tokensUsed })
      this.status = 'idle'
      return result
    } catch (error) {
      this.status = 'error'
      this.logger.error(`Task ${task.id} failed`, { error: String(error) })
      throw new AgentError(`Task execution failed: ${String(error)}`, this.id, { taskId: task.id })
    }
  }

  protected getSystemPrompt(): string {
    return `You are a specialized AI agent of type "${this.type}". Complete the given task precisely and concisely.`
  }
}
