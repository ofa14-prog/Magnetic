import { createLogger } from '../core/logger.js'
import type { Task, TaskPriority } from '../core/types.js'

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
}

const logger = createLogger('swarm:task-queue')

export class TaskQueue {
  private queue: Task[] = []

  enqueue(task: Task): void {
    this.queue.push(task)
    this.queue.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority])
    logger.debug(`Task enqueued: ${task.id} (priority: ${task.priority})`)
  }

  dequeue(): Task | undefined {
    return this.queue.shift()
  }

  peek(): Task | undefined {
    return this.queue[0]
  }

  size(): number {
    return this.queue.length
  }

  isEmpty(): boolean {
    return this.queue.length === 0
  }

  remove(taskId: string): boolean {
    const idx = this.queue.findIndex(t => t.id === taskId)
    if (idx === -1) return false
    this.queue.splice(idx, 1)
    return true
  }

  drain(): Task[] {
    const tasks = [...this.queue]
    this.queue = []
    return tasks
  }
}
