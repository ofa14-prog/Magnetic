import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ProviderRegistry } from './registry.js'
import { ConfigError } from '../core/errors.js'
import type { LLMProvider } from './base.js'

function mockProvider(name: string, available = true): LLMProvider {
  return {
    name,
    defaultModel: 'test-model',
    isAvailable: vi.fn().mockResolvedValue(available),
    complete: vi.fn().mockResolvedValue({
      content: 'test response',
      tokensUsed: 10,
      model: 'test-model',
      provider: name,
    }),
  }
}

describe('ProviderRegistry', () => {
  let registry: ProviderRegistry

  beforeEach(() => {
    registry = new ProviderRegistry()
  })

  it('registers and retrieves provider', () => {
    const p = mockProvider('claude')
    registry.register('claude', p)
    expect(registry.get('claude')).toBe(p)
  })

  it('throws ConfigError for unregistered provider', () => {
    expect(() => registry.get('claude')).toThrow(ConfigError)
  })

  it('lists registered providers', () => {
    registry.register('claude', mockProvider('claude'))
    registry.register('openai', mockProvider('openai'))
    expect(registry.list()).toContain('claude')
    expect(registry.list()).toContain('openai')
  })

  it('getAvailable returns first available in fallback chain', async () => {
    registry.register('claude', mockProvider('claude', false))
    registry.register('openai', mockProvider('openai', true))
    registry.setFallbackChain(['claude', 'openai'])
    const p = await registry.getAvailable()
    expect(p?.name).toBe('openai')
  })

  it('getAvailable returns null when none available', async () => {
    registry.register('claude', mockProvider('claude', false))
    registry.setFallbackChain(['claude'])
    const p = await registry.getAvailable()
    expect(p).toBeNull()
  })

  it('completeWithFallback uses first available provider', async () => {
    const p = mockProvider('claude', true)
    registry.register('claude', p)
    registry.setFallbackChain(['claude'])
    const result = await registry.completeWithFallback({
      model: 'claude-haiku-4-5-20251001',
      messages: [{ role: 'user', content: 'hello' }],
    })
    expect(result.content).toBe('test response')
  })
})
