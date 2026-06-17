import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TaskQueue } from './task-queue.js'
import { SwarmContext } from './context.js'
import { SwarmManager } from './swarm-manager.js'
import { SwarmError } from '../core/errors.js'
import { AgentRegistry } from '../agents/registry.js'
import { CoderAgent } from '../agents/coder.js'
import type { Task } from '../core/types.js'
import type { LLMProvider } from '../providers/base.js'

function mockProvider(): LLMProvider {
  return {
    name: 'mock',
    defaultModel: 'mock',
    isAvailable: vi.fn().mockResolvedValue(true),
    complete: vi.fn().mockResolvedValue({
      content: 'done',
      tokensUsed: 1,
      model: 'mock',
      provider: 'mock',
    }),
  }
}

function makeTask(id: string, priority: Task['priority'] = 'medium'): Task {
  return {
    id,
    type: 'code_gen',
    description: 'test',
    priority,
    requiredCapabilities: [],
    context: {},
    metadata: {},
    createdAt: new Date(),
    timeoutMs: 5000,
  }
}

function makeSwarmConfig() {
  return {
    id: 'swarm-1',
    name: 'Test Swarm',
    agents: [],
    routingStrategy: 'best_fit' as const,
    maxConcurrentTasks: 1,
    timeoutMs: 10000,
  }
}

describe('TaskQueue', () => {
  it('enqueues and dequeues tasks', () => {
    const q = new TaskQueue()
    q.enqueue(makeTask('t1'))
    expect(q.size()).toBe(1)
    expect(q.dequeue()?.id).toBe('t1')
    expect(q.isEmpty()).toBe(true)
  })

  it('orders by priority (critical first)', () => {
    const q = new TaskQueue()
    q.enqueue(makeTask('low', 'low'))
    q.enqueue(makeTask('critical', 'critical'))
    q.enqueue(makeTask('medium', 'medium'))
    expect(q.dequeue()?.id).toBe('critical')
    expect(q.dequeue()?.id).toBe('medium')
    expect(q.dequeue()?.id).toBe('low')
  })

  it('removes task by id', () => {
    const q = new TaskQueue()
    q.enqueue(makeTask('t1'))
    expect(q.remove('t1')).toBe(true)
    expect(q.isEmpty()).toBe(true)
  })

  it('drains all tasks', () => {
    const q = new TaskQueue()
    q.enqueue(makeTask('t1'))
    q.enqueue(makeTask('t2'))
    const tasks = q.drain()
    expect(tasks).toHaveLength(2)
    expect(q.isEmpty()).toBe(true)
  })
})

describe('SwarmContext', () => {
  it('tracks task lifecycle', () => {
    const ctx = new SwarmContext('s1')
    const task = makeTask('t1')
    ctx.addTask(task)
    ctx.assignTask('t1', 'agent-1')
    ctx.recordResult('t1', {
      taskId: 't1', agentId: 'agent-1', success: true,
      output: 'done', tokensUsed: 1, durationMs: 100, metadata: {},
    })
    const summary = ctx.summary()
    expect(summary.completed).toBe(1)
    expect(summary.pending).toBe(0)
  })

  it('getCompletedResults returns successful results', () => {
    const ctx = new SwarmContext('s1')
    ctx.addTask(makeTask('t1'))
    ctx.recordResult('t1', {
      taskId: 't1', agentId: 'a1', success: true,
      output: 'x', tokensUsed: 1, durationMs: 10, metadata: {},
    })
    expect(ctx.getCompletedResults()).toHaveLength(1)
  })
})

describe('SwarmManager', () => {
  let registry: AgentRegistry

  beforeEach(() => {
    registry = new AgentRegistry()
    registry.register(new CoderAgent(mockProvider()))
  })

  it('starts and stops', async () => {
    const manager = new SwarmManager(makeSwarmConfig(), registry)
    expect(manager.getStatus()).toBe('idle')
    await manager.start()
    expect(manager.getStatus()).toBe('running')
    manager.stop()
    expect(manager.getStatus()).toBe('stopped')
  })

  it('throws SwarmError if started twice', async () => {
    const manager = new SwarmManager(makeSwarmConfig(), registry)
    await manager.start()
    await expect(manager.start()).rejects.toBeInstanceOf(SwarmError)
  })

  it('throws SwarmError if task submitted when not running', () => {
    const manager = new SwarmManager(makeSwarmConfig(), registry)
    expect(() => manager.submitTask(makeTask('t1'))).toThrow(SwarmError)
  })

  it('processes task and returns result', async () => {
    const manager = new SwarmManager(makeSwarmConfig(), registry)
    await manager.start()
    manager.submitTask(makeTask('t1'))
    const result = await manager.processNext()
    expect(result?.success).toBe(true)
    manager.stop()
  })

  it('runAll processes all queued tasks', async () => {
    const manager = new SwarmManager(makeSwarmConfig(), registry)
    await manager.start()
    manager.submitTask(makeTask('t1'))
    manager.submitTask(makeTask('t2'))
    const results = await manager.runAll()
    expect(results).toHaveLength(2)
    expect(manager.getSummary().completed).toBe(2)
    manager.stop()
  })
})
