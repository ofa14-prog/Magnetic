import type { AgentCapability, Task } from '../core/types.js'
import type { LLMProvider } from '../providers/base.js'
import { BaseAgent } from './base.js'

export class TesterAgent extends BaseAgent {
  constructor(provider: LLMProvider, id?: string) {
    super('tester', provider, id)
  }

  getCapabilities(): AgentCapability[] {
    return ['test_generation']
  }

  canHandle(task: Task): boolean {
    const testTypes = ['test', 'testing', 'test_gen', 'coverage', 'spec']
    return testTypes.some(t => task.type.toLowerCase().includes(t))
  }

  protected buildPrompt(task: Task): string {
    return `Generate tests for:\n\nTask: ${task.description}\n\nContext: ${JSON.stringify(task.context)}\n\nWrite comprehensive unit tests covering happy path, edge cases, and error conditions.`
  }

  protected getSystemPrompt(): string {
    return 'You are a QA engineer expert in test-driven development. Write thorough, meaningful tests using modern testing frameworks.'
  }
}
