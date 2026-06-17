import type { Task } from '../../core/types.js'
import type { BaseAgent } from '../../agents/base.js'
import { CapabilityMatcher } from '../capability-matcher.js'
import { RoutingError } from '../../core/errors.js'

const matcher = new CapabilityMatcher()

export function bestFit(agents: BaseAgent[], task: Task): BaseAgent {
  const idle = agents.filter(a => a.getStatus() === 'idle')
  if (idle.length === 0) throw new RoutingError('No idle agents available', { taskId: task.id })

  const ranked = matcher.rankAgents(idle, task)
  if (ranked.length === 0) throw new RoutingError('No capable agents found', { taskId: task.id })

  return ranked[0]!.agent
}
