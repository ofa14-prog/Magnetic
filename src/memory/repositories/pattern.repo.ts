import { randomUUID } from 'node:crypto'
import type { DbAdapter } from '../db-adapter.js'
import type { Pattern } from '../../core/types.js'

export class PatternRepository {
  constructor(private db: DbAdapter) {}

  upsert(pattern: Omit<Pattern, 'id'>): Pattern {
    const existing = this.findByAgentAndTaskType(pattern.agentType, pattern.taskType)
    if (existing) {
      this.db.prepare(`
        UPDATE patterns SET success_rate=?, avg_tokens=?, avg_duration_ms=?, sample_count=?, last_updated=?
        WHERE agent_type=? AND task_type=?
      `).run(
        pattern.successRate,
        pattern.avgTokens,
        pattern.avgDurationMs,
        pattern.sampleCount,
        pattern.lastUpdated.toISOString(),
        pattern.agentType,
        pattern.taskType,
      )
      return { ...pattern, id: existing.id }
    }
    const id = randomUUID()
    this.db.prepare(`
      INSERT INTO patterns (id, agent_type, task_type, success_rate, avg_tokens, avg_duration_ms, sample_count, last_updated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      pattern.agentType,
      pattern.taskType,
      pattern.successRate,
      pattern.avgTokens,
      pattern.avgDurationMs,
      pattern.sampleCount,
      pattern.lastUpdated.toISOString(),
    )
    return { ...pattern, id }
  }

  findByAgentAndTaskType(agentType: string, taskType: string): Pattern | undefined {
    const row = this.db.prepare(`
      SELECT * FROM patterns WHERE agent_type=? AND task_type=?
    `).get(agentType, taskType) as Record<string, unknown> | undefined
    if (!row) return undefined
    return this.rowToPattern(row)
  }

  findAll(): Pattern[] {
    const rows = this.db.prepare('SELECT * FROM patterns').all() as Record<string, unknown>[]
    return rows.map(r => this.rowToPattern(r))
  }

  private rowToPattern(r: Record<string, unknown>): Pattern {
    return {
      id: r['id'] as string,
      agentType: r['agent_type'] as string,
      taskType: r['task_type'] as string,
      successRate: Number(r['success_rate']),
      avgTokens: Number(r['avg_tokens']),
      avgDurationMs: Number(r['avg_duration_ms']),
      sampleCount: Number(r['sample_count']),
      lastUpdated: new Date(r['last_updated'] as string),
    }
  }
}
