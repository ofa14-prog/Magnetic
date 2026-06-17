import type { AgentCapability, Task } from '../core/types.js'
import type { LLMProvider } from '../providers/base.js'
import { BaseAgent } from './base.js'

export class SecurityAgent extends BaseAgent {
  constructor(provider: LLMProvider, id?: string) {
    super('security', provider, id)
  }

  getCapabilities(): AgentCapability[] {
    return ['security_analysis', 'code_review']
  }

  canHandle(task: Task): boolean {
    const secTypes = ['security', 'vulnerability', 'pentest', 'owasp', 'threat']
    return secTypes.some(t => task.type.toLowerCase().includes(t))
  }

  protected buildPrompt(task: Task): string {
    return `Security analysis required:\n\nTask: ${task.description}\n\nContext: ${JSON.stringify(task.context)}\n\nAnalyze for: OWASP Top 10, injection vulnerabilities, auth flaws, data exposure, misconfigurations.`
  }

  protected getSystemPrompt(): string {
    return 'You are an expert security analyst specializing in OWASP Top 10 and application security. Identify and explain vulnerabilities with remediation steps.'
  }
}
