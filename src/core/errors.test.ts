import { describe, it, expect } from 'vitest'
import { MagneticError, ProviderError, RoutingError, SwarmError, AgentError } from './errors.js'

describe('Error hierarchy', () => {
  it('MagneticError extends Error', () => {
    const e = new MagneticError('test', 'TEST')
    expect(e).toBeInstanceOf(Error)
    expect(e).toBeInstanceOf(MagneticError)
    expect(e.code).toBe('TEST')
  })

  it('ProviderError has provider field', () => {
    const e = new ProviderError('fail', 'claude')
    expect(e).toBeInstanceOf(MagneticError)
    expect(e.provider).toBe('claude')
  })

  it('AgentError has agentId field', () => {
    const e = new AgentError('fail', 'agent-1')
    expect(e.agentId).toBe('agent-1')
  })

  it('RoutingError and SwarmError extend MagneticError', () => {
    expect(new RoutingError('r')).toBeInstanceOf(MagneticError)
    expect(new SwarmError('s')).toBeInstanceOf(MagneticError)
  })
})
