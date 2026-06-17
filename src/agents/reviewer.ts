import type { AgentCapability, Task } from '../core/types.js'
import type { LLMProvider } from '../providers/base.js'
import { BaseAgent } from './base.js'

export class ReviewerAgent extends BaseAgent {
  constructor(provider: LLMProvider, id?: string) {
    super('reviewer', provider, id)
  }

  getCapabilities(): AgentCapability[] {
    return ['code_review', 'documentation']
  }

  canHandle(task: Task): boolean {
    const reviewTypes = ['review', 'code_review', 'inspect', 'audit']
    return reviewTypes.some(t => task.type.toLowerCase().includes(t))
  }

  protected buildPrompt(task: Task): string {
    return `Review the following:\n\nTask: ${task.description}\n\nContext: ${JSON.stringify(task.context)}\n\nProvide: issues found (severity: critical/high/medium/low), suggestions, overall verdict.`
  }

  protected getSystemPrompt(): string {
    return 'You are a senior code reviewer. Identify bugs, security issues, and maintainability concerns. Be specific and actionable.'
  }
}
