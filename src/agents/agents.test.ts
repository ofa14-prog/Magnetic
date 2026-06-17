import { describe, it, expect, vi } from 'vitest'
import { CoderAgent } from './coder.js'
import { ReviewerAgent } from './reviewer.js'
import { SecurityAgent } from './security.js'
import { TesterAgent } from './tester.js'
import { AgentRegistry } from './registry.js'
import { ConfigError, AgentError } from '../core/errors.js'
import type { LLMProvider } from '../providers/base.js'
import type { Task } from '../core/types.js'

function mockProvider(): LLMProvider {
  return {
    name: 'mock',
    defaultModel: 'mock-model',
    isAvailable: vi.fn().mockResolvedValue(true),
    complete: vi.fn().mockResolvedValue({
      content: 'mock output',
      tokensUsed: 5,
      model: 'mock-model',
      provider: 'mock',
    }),
  }
}

function makeTask(type: string): Task {
  return {
    id: 'task-1',
    type,
    description: 'test task',
    priority: 'medium',
    requiredCapabilities: [],
    context: {},
    metadata: {},
    createdAt: new Date(),
    timeoutMs: 5000,
  }
}

describe('CoderAgent', () => {
  it('has correct capabilities', () => {
    const agent = new CoderAgent(mockProvider())
    expect(agent.getCapabilities()).toContain('code_generation')
  })

  it('canHandle code_gen task', () => {
    const agent = new CoderAgent(mockProvider())
    expect(agent.canHandle(makeTask('code_gen'))).toBe(true)
  })

  it('cannot handle review task', () => {
    const agent = new CoderAgent(mockProvider())
    expect(agent.canHandle(makeTask('review'))).toBe(false)
  })

  it('executes task and returns result', async () => {
    const agent = new CoderAgent(mockProvider())
    const result = await agent.execute(makeTask('code_gen'))
    expect(result.success).toBe(true)
    expect(result.output).toBe('mock output')
    expect(result.tokensUsed).toBe(5)
  })

  it('throws AgentError if execute called while busy', async () => {
    const provider = mockProvider()
    // Make complete never resolve so agent stays busy
    ;(provider.complete as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}))
    const agent = new CoderAgent(provider)
    const task = makeTask('code_gen')
    // Start first execution (will hang)
    agent.execute(task).catch(() => {})
    // Second execution should throw immediately
    await expect(agent.execute(task)).rejects.toBeInstanceOf(AgentError)
  })
})

describe('ReviewerAgent', () => {
  it('canHandle review task', () => {
    expect(new ReviewerAgent(mockProvider()).canHandle(makeTask('code_review'))).toBe(true)
  })
})

describe('SecurityAgent', () => {
  it('canHandle security task', () => {
    expect(new SecurityAgent(mockProvider()).canHandle(makeTask('security'))).toBe(true)
  })
})

describe('TesterAgent', () => {
  it('canHandle test task', () => {
    expect(new TesterAgent(mockProvider()).canHandle(makeTask('test_gen'))).toBe(true)
  })
})

describe('AgentRegistry', () => {
  it('registers and retrieves agent', () => {
    const registry = new AgentRegistry()
    const agent = new CoderAgent(mockProvider(), 'fixed-id')
    registry.register(agent)
    expect(registry.get('fixed-id')).toBe(agent)
  })

  it('throws ConfigError for missing agent', () => {
    const registry = new AgentRegistry()
    expect(() => registry.get('nonexistent')).toThrow(ConfigError)
  })

  it('findForTask returns matching agents', () => {
    const registry = new AgentRegistry()
    registry.register(new CoderAgent(mockProvider()))
    registry.register(new ReviewerAgent(mockProvider()))
    const results = registry.findForTask(makeTask('code_gen'))
    expect(results.length).toBeGreaterThan(0)
    expect(results.every(a => a.type === 'coder')).toBe(true)
  })

  it('findByCapability returns agents with that capability', () => {
    const registry = new AgentRegistry()
    registry.register(new CoderAgent(mockProvider()))
    registry.register(new SecurityAgent(mockProvider()))
    const results = registry.findByCapability('code_generation')
    expect(results.some(a => a.type === 'coder')).toBe(true)
    expect(results.some(a => a.type === 'security')).toBe(false)
  })

  it('listIdle returns only idle agents', async () => {
    const registry = new AgentRegistry()
    const agent = new CoderAgent(mockProvider())
    registry.register(agent)
    expect(registry.listIdle()).toContain(agent)
  })

  it('unregister removes agent', () => {
    const registry = new AgentRegistry()
    const agent = new CoderAgent(mockProvider(), 'rm-id')
    registry.register(agent)
    expect(registry.unregister('rm-id')).toBe(true)
    expect(() => registry.get('rm-id')).toThrow(ConfigError)
  })
})
