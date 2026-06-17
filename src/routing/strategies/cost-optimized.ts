import type { Task } from '../../core/types.js'
import type { BaseAgent } from '../../agents/base.js'
import type { Pattern } from '../../core/types.js'
import { CapabilityMatcher } from '../capability-matcher.js'
import { RoutingError } from '../../core/errors.js'

const matcher = new CapabilityMatcher()

export function costOptimized(
  agents: BaseAgent[],
  task: Task,
  patterns: Pattern[],
): BaseAgent {
  const idle = agents.filter(a => a.getStatus() === 'idle')
  if (idle.length === 0) throw new RoutingError('No idle agents available', { taskId: task.id })

  const ranked = idle.map(agent => {
    const capScore = matcher.score(agent, task).score
    const pattern = patterns.find(p => p.agentType === agent.type && p.taskType === task.type)
    const successRate = pattern?.successRate ?? 0.5
    const costFactor = pattern ? 1 / (pattern.avgTokens + 1) : 0.001
    const combined = capScore * successRate * costFactor * 1000
    return { agent, combined }
  })

  ranked.sort((a, b) => b.combined - a.combined)
  const best = ranked[0]
  if (!best || best.combined === 0) {
    // Fall back to best-fit if no pattern data
    const capRanked = matcher.rankAgents(idle, task)
    if (capRanked.length === 0) throw new RoutingError('No capable agents found', { taskId: task.id })
    return capRanked[0]!.agent
  }
  return best.agent
}
