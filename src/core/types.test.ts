import { describe, it, expect } from 'vitest'
import { TaskSchema, ok, err } from './types.js'

describe('TaskSchema', () => {
  it('parses valid task', () => {
    const task = TaskSchema.parse({
      id: 't1',
      type: 'code_gen',
      description: 'Write a function',
    })
    expect(task.priority).toBe('medium')
    expect(task.requiredCapabilities).toEqual([])
  })

  it('rejects task without required fields', () => {
    expect(() => TaskSchema.parse({})).toThrow()
  })
})

describe('Result helpers', () => {
  it('ok wraps value', () => {
    const r = ok(42)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value).toBe(42)
  })

  it('err wraps error', () => {
    const r = err(new Error('boom'))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.message).toBe('boom')
  })
})
