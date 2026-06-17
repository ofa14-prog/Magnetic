import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createLogger } from './logger.js'

describe('createLogger', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('creates a logger with given name', () => {
    const log = createLogger('test-service')
    expect(log).toBeDefined()
    expect(typeof log.info).toBe('function')
    expect(typeof log.error).toBe('function')
  })

  it('respects LOG_LEVEL env var', () => {
    process.env['LOG_LEVEL'] = 'debug'
    const log = createLogger('test')
    expect(log.level).toBe('debug')
  })

  it('defaults to info level', () => {
    delete process.env['LOG_LEVEL']
    const log = createLogger('test')
    expect(log.level).toBe('info')
  })
})
