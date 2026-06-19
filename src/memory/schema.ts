import { DatabaseSync } from 'node:sqlite'
import type { DbAdapter } from './db-adapter.js'

export function initDatabase(dbPath: string): DbAdapter {
  const db = new DatabaseSync(dbPath)
  db.exec(`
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

    CREATE INDEX IF NOT EXISTS idx_outcomes_agent_task
      ON outcomes(agent_type, task_type);
  `)
  return db
}
