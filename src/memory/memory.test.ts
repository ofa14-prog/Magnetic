import { describe, it, expect, beforeEach } from 'vitest'
import { MemoryDb } from './memory-db.js'
import { OutcomeRepository } from './repositories/outcome.repo.js'
import { PatternRepository } from './repositories/pattern.repo.js'
import { OutcomeTracker } from './outcome-tracker.js'
import { PatternExtractor } from './pattern-extractor.js'
import type { DbAdapter } from './db-adapter.js'
import type { AgentResult } from '../core/types.js'

const INIT_SQL = `
  CREATE TABLE IF NOT EXISTS outcomes (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    agent_type TEXT NOT NULL,
    task_type TEXT NOT NULL,
    success INTEGER NOT NULL,
    tokens_used INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL,
    timestamp TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS patterns (
    id TEXT PRIMARY KEY,
    agent_type TEXT NOT NULL,
    task_type TEXT NOT NULL,
    success_rate REAL NOT NULL,
    avg_tokens REAL NOT NULL,
    avg_duration_ms REAL NOT NULL,
    sample_count INTEGER NOT NULL,
    last_updated TEXT NOT NULL,
    UNIQUE(agent_type, task_type)
  );
`

function makeDb(): DbAdapter {
  const db = new MemoryDb()
  db.exec(INIT_SQL)
  return db
}

function makeResult(success = true): AgentResult {
  return {
    taskId: 'task-1',
    agentId: 'agent-1',
    success,
    output: 'done',
    tokensUsed: 100,
    durationMs: 500,
    metadata: {},
  }
}

describe('OutcomeRepository', () => {
  let repo: OutcomeRepository

  beforeEach(() => {
    repo = new OutcomeRepository(makeDb())
  })

  it('saves and retrieves outcomes', () => {
    repo.save({ taskId: 't1', agentId: 'a1', agentType: 'coder', taskType: 'code_gen', success: true, tokensUsed: 50, durationMs: 200, timestamp: new Date() })
    const results = repo.findByAgentAndTaskType('coder', 'code_gen')
    expect(results).toHaveLength(1)
    expect(results[0]?.success).toBe(true)
  })

  it('countByAgentAndTaskType returns correct count', () => {
    repo.save({ taskId: 't1', agentId: 'a1', agentType: 'coder', taskType: 'code_gen', success: true, tokensUsed: 50, durationMs: 200, timestamp: new Date() })
    expect(repo.countByAgentAndTaskType('coder', 'code_gen')).toBe(1)
    expect(repo.countByAgentAndTaskType('coder', 'review')).toBe(0)
  })
})

describe('PatternRepository', () => {
  let repo: PatternRepository

  beforeEach(() => {
    repo = new PatternRepository(makeDb())
  })

  it('upserts and finds patterns', () => {
    repo.upsert({ agentType: 'coder', taskType: 'code_gen', successRate: 0.9, avgTokens: 100, avgDurationMs: 500, sampleCount: 20, lastUpdated: new Date() })
    const p = repo.findByAgentAndTaskType('coder', 'code_gen')
    expect(p?.successRate).toBe(0.9)
  })

  it('updates existing pattern on upsert', () => {
    repo.upsert({ agentType: 'coder', taskType: 'code_gen', successRate: 0.8, avgTokens: 100, avgDurationMs: 500, sampleCount: 10, lastUpdated: new Date() })
    repo.upsert({ agentType: 'coder', taskType: 'code_gen', successRate: 0.95, avgTokens: 90, avgDurationMs: 480, sampleCount: 20, lastUpdated: new Date() })
    const p = repo.findByAgentAndTaskType('coder', 'code_gen')
    expect(p?.successRate).toBe(0.95)
    expect(repo.findAll()).toHaveLength(1)
  })
})

describe('OutcomeTracker', () => {
  let repo: OutcomeRepository
  let tracker: OutcomeTracker

  beforeEach(() => {
    repo = new OutcomeRepository(makeDb())
    tracker = new OutcomeTracker(repo)
  })

  it('tracks agent result as outcome', () => {
    tracker.track(makeResult(true), 'coder', 'code_gen')
    expect(repo.countByAgentAndTaskType('coder', 'code_gen')).toBe(1)
  })
})

describe('PatternExtractor', () => {
  let outcomeRepo: OutcomeRepository
  let patternRepo: PatternRepository
  let extractor: PatternExtractor

  beforeEach(() => {
    const db = makeDb()
    outcomeRepo = new OutcomeRepository(db)
    patternRepo = new PatternRepository(db)
    extractor = new PatternExtractor(outcomeRepo, patternRepo)
  })

  it('returns null when fewer than 10 samples', () => {
    for (let i = 0; i < 9; i++) {
      outcomeRepo.save({ taskId: `t${i}`, agentId: 'a1', agentType: 'coder', taskType: 'code_gen', success: true, tokensUsed: 50, durationMs: 200, timestamp: new Date() })
    }
    expect(extractor.extractForPair('coder', 'code_gen')).toBeNull()
  })

  it('extracts pattern when >= 10 samples', () => {
    for (let i = 0; i < 10; i++) {
      outcomeRepo.save({ taskId: `t${i}`, agentId: 'a1', agentType: 'coder', taskType: 'code_gen', success: i % 2 === 0, tokensUsed: 100, durationMs: 500, timestamp: new Date() })
    }
    const pattern = extractor.extractForPair('coder', 'code_gen')
    expect(pattern).not.toBeNull()
    expect(pattern?.successRate).toBe(0.5)
    expect(pattern?.sampleCount).toBe(10)
  })
})
