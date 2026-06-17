import type { AgentCapability } from '../core/types.js'
import type { Task } from '../core/types.js'
import type { LLMProvider } from '../providers/base.js'
import { BaseAgent } from './base.js'

export class CoderAgent extends BaseAgent {
  constructor(provider: LLMProvider, id?: string) {
    super('coder', provider, id)
  }

  getCapabilities(): AgentCapability[] {
    return ['code_generation', 'debugging', 'documentation']
  }

  canHandle(task: Task): boolean {
    const codeTypes = ['code_gen', 'code_generation', 'debug', 'debugging', 'implement', 'refactor']
    return codeTypes.some(t => task.type.toLowerCase().includes(t))
  }

  protected buildPrompt(task: Task): string {
    return `Task: ${task.description}\n\nContext: ${JSON.stringify(task.context)}\n\nProvide clean, working code with brief explanation.`
  }

  protected getSystemPrompt(): string {
    return 'You are an expert software engineer. Write clean, efficient, well-typed code. Follow best practices. Be concise.'
  }
}
