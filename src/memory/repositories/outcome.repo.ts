import { randomUUID } from 'node:crypto'
import type { DbAdapter } from '../db-adapter.js'
import type { Outcome } from '../../core/types.js'

export class OutcomeRepository {
  constructor(private db: DbAdapter) {}

  save(outcome: Omit<Outcome, 'id'>): Outcome {
    const id = randomUUID()
    this.db.prepare(`
      INSERT INTO outcomes (id, task_id, agent_id, agent_type, task_type, success, tokens_used, duration_ms, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      outcome.taskId,
      outcome.agentId,
      outcome.agentType,
      outcome.taskType,
      outcome.success ? 1 : 0,
      outcome.tokensUsed,
      outcome.durationMs,
      outcome.timestamp.toISOString(),
    )
    return { ...outcome, id }
  }

  findByAgentAndTaskType(agentType: string, taskType: string): Outcome[] {
    const rows = this.db.prepare(`
      SELECT * FROM outcomes WHERE agent_type = ? AND task_type = ?
    `).all(agentType, taskType) as Record<string, unknown>[]

    return rows.map(r => ({
      id: r['id'] as string,
      taskId: r['task_id'] as string,
      agentId: r['agent_id'] as string,
      agentType: r['agent_type'] as string,
      taskType: r['task_type'] as string,
      success: Boolean(r['success']),
      tokensUsed: Number(r['tokens_used']),
      durationMs: Number(r['duration_ms']),
      timestamp: new Date(r['timestamp'] as string),
    }))
  }

  countByAgentAndTaskType(agentType: string, taskType: string): number {
    const row = this.db.prepare(`
      SELECT COUNT(*) as count FROM outcomes WHERE agent_type = ? AND task_type = ?
    `).get(agentType, taskType) as Record<string, unknown>
    return Number(row['count'])
  }

  deleteOlderThan(days: number): number {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    const result = this.db.prepare(`
      DELETE FROM outcomes WHERE timestamp < ?
    `).run(cutoff.toISOString())
    return Number(result.changes)
  }
}
