import type { Task, AgentCapability } from '../core/types.js'
import type { BaseAgent } from '../agents/base.js'

export interface MatchScore {
  agent: BaseAgent
  score: number
  matchedCapabilities: AgentCapability[]
}

export class CapabilityMatcher {
  score(agent: BaseAgent, task: Task): MatchScore {
    const agentCaps = agent.getCapabilities()
    const required = task.requiredCapabilities as AgentCapability[]

    const matched = required.filter(cap => agentCaps.includes(cap))
    const canHandleBonus = agent.canHandle(task) ? 1 : 0
    const score = required.length === 0
      ? canHandleBonus
      : (matched.length / required.length) + canHandleBonus

    return { agent, score, matchedCapabilities: matched }
  }

  rankAgents(agents: BaseAgent[], task: Task): MatchScore[] {
    return agents
      .map(a => this.score(a, task))
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
  }
}
