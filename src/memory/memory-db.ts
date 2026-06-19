import type { DbAdapter, Statement } from './db-adapter.js'

type Row = Record<string, unknown>

class MemStatement implements Statement {
  constructor(private sql: string, private tables: Map<string, Row[]>) {}

  run(...params: unknown[]): { changes: number; lastInsertRowid: bigint } {
    const sql = this.sql.replace(/\s+/g, ' ').trim()

    const insertMatch = sql.match(/^INSERT INTO (\w+)\s*\(([^)]+)\)\s*VALUES\s*\([^)]+\)/i)
    if (insertMatch) {
      const table = insertMatch[1]!.toLowerCase()
      const cols = insertMatch[2]!.split(',').map(c => c.trim())
      const row: Row = {}
      cols.forEach((col, i) => { row[col] = params[i] })
      if (!this.tables.has(table)) this.tables.set(table, [])
      this.tables.get(table)!.push(row)
      return { changes: 1, lastInsertRowid: BigInt(1) }
    }

    const updateMatch = sql.match(/^UPDATE (\w+)\s+SET (.+?)\s+WHERE (.+)$/i)
    if (updateMatch) {
      const table = updateMatch[1]!.toLowerCase()
      const setCols = updateMatch[2]!
        .split(',')
        .map(s => s.trim().match(/(\w+)\s*=\s*\?/)?.[1] ?? '')
        .filter(Boolean)
      const whereCols = this.parseEqCols(updateMatch[3]!)
      const rows = this.tables.get(table) ?? []

      let pi = 0
      const setVals = setCols.map(() => params[pi++])
      const whereVals = whereCols.map(() => params[pi++])

      let changes = 0
      for (const row of rows) {
        if (whereCols.every((col, i) => row[col] === whereVals[i])) {
          setCols.forEach((col, i) => { row[col] = setVals[i] })
          changes++
        }
      }
      return { changes, lastInsertRowid: BigInt(0) }
    }

    const deleteMatch = sql.match(/^DELETE FROM (\w+)\s+WHERE (\w+)\s*(<|>|=)\s*\?/i)
    if (deleteMatch) {
      const table = deleteMatch[1]!.toLowerCase()
      const col = deleteMatch[2]!
      const op = deleteMatch[3]!
      const val = String(params[0])
      const rows = this.tables.get(table) ?? []
      const before = rows.length
      const kept = rows.filter(row => {
        const v = String(row[col])
        if (op === '<') return !(v < val)
        if (op === '>') return !(v > val)
        return v !== val
      })
      this.tables.set(table, kept)
      return { changes: before - kept.length, lastInsertRowid: BigInt(0) }
    }

    return { changes: 0, lastInsertRowid: BigInt(0) }
  }

  get(...params: unknown[]): Row | undefined {
    const sql = this.sql.replace(/\s+/g, ' ').trim()

    const countMatch = sql.match(/^SELECT COUNT\(\*\)\s+AS\s+count FROM (\w+)(?:\s+WHERE (.+))?$/i)
    if (countMatch) {
      const table = countMatch[1]!.toLowerCase()
      const rows = this.tables.get(table) ?? []
      const where = countMatch[2]
      const filtered = where ? this.filterEq(rows, where, params) : rows
      return { count: filtered.length }
    }

    const selectMatch = sql.match(/^SELECT \* FROM (\w+)(?:\s+WHERE (.+))?$/i)
    if (selectMatch) {
      const table = selectMatch[1]!.toLowerCase()
      const rows = this.tables.get(table) ?? []
      const where = selectMatch[2]
      const filtered = where ? this.filterEq(rows, where, params) : rows
      return filtered[0]
    }

    return undefined
  }

  all(...params: unknown[]): Row[] {
    const sql = this.sql.replace(/\s+/g, ' ').trim()
    const selectMatch = sql.match(/^SELECT \* FROM (\w+)(?:\s+WHERE (.+))?$/i)
    if (selectMatch) {
      const table = selectMatch[1]!.toLowerCase()
      const rows = this.tables.get(table) ?? []
      const where = selectMatch[2]
      return where ? this.filterEq(rows, where, params) : [...rows]
    }
    return []
  }

  private parseEqCols(where: string): string[] {
    return where
      .split(/\s+AND\s+/i)
      .map(c => c.trim().match(/(\w+)\s*=\s*\?/)?.[1] ?? '')
      .filter(Boolean)
  }

  private filterEq(rows: Row[], where: string, params: unknown[]): Row[] {
    const cols = this.parseEqCols(where)
    const vals = [...params]
    return rows.filter(row => cols.every((col, i) => row[col] === vals[i]))
  }
}

export class MemoryDb implements DbAdapter {
  private tables = new Map<string, Row[]>()

  exec(sql: string): void {
    const matches = sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/gi)
    for (const m of matches) {
      const t = m[1]!.toLowerCase()
      if (!this.tables.has(t)) this.tables.set(t, [])
    }
  }

  prepare(sql: string): Statement {
    return new MemStatement(sql, this.tables)
  }

  close(): void {}
}
