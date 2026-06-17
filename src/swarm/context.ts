import type { Task, AgentResult } from '../core/types.js'

export interface SwarmContextEntry {
  task: Task
  result?: AgentResult
  assignedAgentId?: string
  startedAt?: Date
  completedAt?: Date
}

export class SwarmContext {
  private entries = new Map<string, SwarmContextEntry>()
  readonly swarmId: string
  readonly startedAt: Date

  constructor(swarmId: string) {
    this.swarmId = swarmId
    this.startedAt = new Date()
  }

  addTask(task: Task): void {
    this.entries.set(task.id, { task })
  }

  assignTask(taskId: string, agentId: string): void {
    const entry = this.entries.get(taskId)
    if (entry) {
      entry.assignedAgentId = agentId
      entry.startedAt = new Date()
    }
  }

  recordResult(taskId: string, result: AgentResult): void {
    const entry = this.entries.get(taskId)
    if (entry) {
      entry.result = result
      entry.completedAt = new Date()
    }
  }

  getEntry(taskId: string): SwarmContextEntry | undefined {
    return this.entries.get(taskId)
  }

  getCompletedResults(): AgentResult[] {
    return [...this.entries.values()]
      .filter(e => e.result !== undefined)
      .map(e => e.result!)
  }

  getPendingTasks(): Task[] {
    return [...this.entries.values()]
      .filter(e => !e.result && !e.startedAt)
      .map(e => e.task)
  }

  summary(): { total: number; completed: number; pending: number; failed: number } {
    const entries = [...this.entries.values()]
    const completed = entries.filter(e => e.result?.success).length
    const failed = entries.filter(e => e.result && !e.result.success).length
    return {
      total: entries.length,
      completed,
      pending: entries.filter(e => !e.result).length,
      failed,
    }
  }
}
