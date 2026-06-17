import { Ollama } from 'ollama'
import { createLogger } from '../core/logger.js'
import { ProviderError } from '../core/errors.js'
import type { LLMProvider, CompletionRequest, CompletionResponse } from './base.js'

const logger = createLogger('provider:ollama')

export class OllamaProvider implements LLMProvider {
  readonly name = 'ollama'
  readonly defaultModel = 'llama3.2'

  private client: Ollama

  constructor(host?: string) {
    this.client = new Ollama({ host: host ?? process.env['OLLAMA_HOST'] ?? 'http://localhost:11434' })
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.client.list()
      return true
    } catch {
      return false
    }
  }

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    logger.debug('Ollama request', { model: request.model })
    try {
      const messages: Array<{ role: string; content: string }> = []
      if (request.systemPrompt) {
        messages.push({ role: 'system', content: request.systemPrompt })
      }
      messages.push(...request.messages)

      const response = await this.client.chat({
        model: request.model ?? this.defaultModel,
        messages,
        options: { temperature: request.temperature ?? 0.7 },
      })

      const tokensUsed =
        (response.prompt_eval_count ?? 0) + (response.eval_count ?? 0)

      return {
        content: response.message.content,
        tokensUsed,
        model: request.model ?? this.defaultModel,
        provider: this.name,
      }
    } catch (error) {
      throw new ProviderError(`Ollama error: ${String(error)}`, this.name)
    }
  }
}
