import { z } from 'zod'

export type AgentCapability =
  | 'code_generation'
  | 'code_review'
  | 'security_analysis'
  | 'test_generation'
  | 'debugging'
  | 'documentation'
  | 'architecture'

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical'
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
export type AgentStatus = 'idle' | 'busy' | 'error' | 'stopped'
export type ProviderName = 'claude' | 'openai' | 'ollama'
export type RoutingStrategy = 'best_fit' | 'round_robin' | 'cost_optimized'

export const TaskSchema = z.object({
  id: z.string(),
  type: z.string(),
  description: z.string(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  requiredCapabilities: z.array(z.string()).default([]),
  context: z.record(z.unknown()).default({}),
  metadata: z.record(z.unknown()).default({}),
  createdAt: z.date().default(() => new Date()),
  timeoutMs: z.number().default(30_000),
})
export type Task = z.infer<typeof TaskSchema>

export interface AgentResult {
  taskId: string
  agentId: string
  success: boolean
  output: string
  tokensUsed: number
  durationMs: number
  error?: string
  metadata: Record<string, unknown>
}

export interface Message {
  id: string
  from: string
  to: string | 'broadcast'
  topic: string
  payload: unknown
  timestamp: Date
}

export interface Outcome {
  id: string
  taskId: string
  agentId: string
  agentType: string
  taskType: string
  success: boolean
  tokensUsed: number
  durationMs: number
  timestamp: Date
}

export interface Pattern {
  id: string
  agentType: string
  taskType: string
  successRate: number
  avgTokens: number
  avgDurationMs: number
  sampleCount: number
  lastUpdated: Date
}

export interface SwarmConfig {
  id: string
  name: string
  agents: AgentConfig[]
  routingStrategy: RoutingStrategy
  maxConcurrentTasks: number
  timeoutMs: number
}

export interface AgentConfig {
  id: string
  type: string
  capabilities: AgentCapability[]
  provider: ProviderName
  model?: string
  maxRetries: number
}

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: Error }

export function ok<T>(value: T): Result<T> {
  return { ok: true, value }
}

export function err(error: Error): Result<never> {
  return { ok: false, error }
}
