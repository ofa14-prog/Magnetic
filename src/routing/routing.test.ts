import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CapabilityMatcher } from './capability-matcher.js'
import { bestFit } from './strategies/best-fit.js'
import { roundRobin, resetCounter } from './strategies/round-robin.js'
import { costOptimized } from './strategies/cost-optimized.js'
import { TaskRouter } from './task-router.js'
import { AgentRegistry } from '../agents/registry.js'
import { CoderAgent } from '../agents/coder.js'
import { ReviewerAgent } from '../agents/reviewer.js'
import { RoutingError } from '../core/errors.js'
import type { LLMProvider } from '../providers/base.js'
import type { Task, Pattern } from '../core/types.js'

function mockProvider(): LLMProvider {
  return {
    name: 'mock', defaultModel: 'mock',
    isAvailable: vi.fn().mockResolvedValue(true),
    complete: vi.fn().mockResolvedValue({ content: 'ok', tokensUsed: 1, model: 'mock', provider: 'mock' }),
  }
}

function makeTask(type = 'code_gen', caps: string[] = []): Task {
  return {
    id: 'task-1', type, description: 'test', priority: 'medium',
    requiredCapabilities: caps, context: {}, metadata: {},
    createdAt: new Date(), timeoutMs: 5000,
  }
}

describe('CapabilityMatcher', () => {
  it('scores 0 for agent that cannot handle task', () => {
    const matcher = new CapabilityMatcher()
    const agent = new ReviewerAgent(mockProvider())
    const task = makeTask('code_gen', ['code_generation'])
    const result = matcher.score(agent, task)
    expect(result.score).toBe(0)
  })

  it('scores > 0 for agent that can handle task', () => {
    const matcher = new CapabilityMatcher()
    const agent = new CoderAgent(mockProvider())
    const task = makeTask('code_gen', ['code_generation'])
    const result = matcher.score(agent, task)
    expect(result.score).toBeGreaterThan(0)
  })

  it('rankAgents returns sorted list', () => {
    const matcher = new CapabilityMatcher()
    const coder = new CoderAgent(mockProvider())
    const reviewer = new ReviewerAgent(mockProvider())
    const task = makeTask('code_gen', ['code_generation'])
    const ranked = matcher.rankAgents([coder, reviewer], task)
    expect(ranked[0]?.agent.type).toBe('coder')
  })
})

describe('bestFit strategy', () => {
  it('selects best matching idle agent', () => {
    const coder = new CoderAgent(mockProvider())
    const reviewer = new ReviewerAgent(mockProvider())
    const result = bestFit([coder, reviewer], makeTask('code_gen', ['code_generation']))
    expect(result.type).toBe('coder')
  })

  it('throws RoutingError when no idle agents', () => {
    expect(() => bestFit([], makeTask('code_gen'))).toThrow(RoutingError)
  })
})

describe('roundRobin strategy', () => {
  beforeEach(() => resetCounter('test'))

  it('cycles through agents', () => {
    const a1 = new CoderAgent(mockProvider())
    const a2 = new CoderAgent(mockProvider())
    const task = makeTask('code_gen')
    const first = roundRobin([a1, a2], task, 'test')
    const second = roundRobin([a1, a2], task, 'test')
    expect(first).not.toBe(second)
  })

  it('throws RoutingError when no idle agents', () => {
    expect(() => roundRobin([], makeTask('code_gen'), 'test')).toThrow(RoutingError)
  })
})

describe('costOptimized strategy', () => {
  it('falls back to best-fit when no patterns', () => {
    const coder = new CoderAgent(mockProvider())
    const result = costOptimized([coder], makeTask('code_gen'), [])
    expect(result.type).toBe('coder')
  })

  it('prefers agent with high success rate pattern', () => {
    const coder = new CoderAgent(mockProvider())
    const patterns: Pattern[] = [{
      id: 'p1', agentType: 'coder', taskType: 'code_gen',
      successRate: 0.95, avgTokens: 100, avgDurationMs: 500,
      sampleCount: 20, lastUpdated: new Date(),
    }]
    const result = costOptimized([coder], makeTask('code_gen'), patterns)
    expect(result.type).toBe('coder')
  })
})

describe('TaskRouter', () => {
  let registry: AgentRegistry
  let router: TaskRouter

  beforeEach(() => {
    registry = new AgentRegistry()
    registry.register(new CoderAgent(mockProvider()))
    registry.register(new ReviewerAgent(mockProvider()))
    router = new TaskRouter(registry, 'best_fit')
  })

  it('routes to best agent by default', () => {
    const agent = router.route(makeTask('code_gen', ['code_generation']))
    expect(agent.type).toBe('coder')
  })

  it('throws RoutingError when no agents match', () => {
    const emptyRegistry = new AgentRegistry()
    const r = new TaskRouter(emptyRegistry)
    expect(() => r.route(makeTask('unknown_task'))).toThrow(RoutingError)
  })

  it('switches strategy', () => {
    router.setStrategy('round_robin')
    const agent = router.route(makeTask('code_gen'))
    expect(agent).toBeDefined()
  })

  it('updates patterns for cost_optimized', () => {
    router.setStrategy('cost_optimized')
    router.updatePatterns([])
    const agent = router.route(makeTask('code_gen'))
    expect(agent).toBeDefined()
  })

  it('rankCandidates returns ordered list', () => {
    const ranked = router.rankCandidates(makeTask('code_gen', ['code_generation']))
    expect(ranked.length).toBeGreaterThan(0)
  })
})
