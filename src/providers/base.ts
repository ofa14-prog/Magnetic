export interface CompletionRequest {
  model: string
  systemPrompt?: string
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  maxTokens?: number
  temperature?: number
}

export interface CompletionResponse {
  content: string
  tokensUsed: number
  model: string
  provider: string
}

export interface LLMProvider {
  readonly name: string
  readonly defaultModel: string
  isAvailable(): Promise<boolean>
  complete(request: CompletionRequest): Promise<CompletionResponse>
}
