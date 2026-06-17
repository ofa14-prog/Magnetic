import Anthropic from '@anthropic-ai/sdk'
import { createLogger } from '../core/logger.js'
import { ProviderError } from '../core/errors.js'
import type { LLMProvider, CompletionRequest, CompletionResponse } from './base.js'

const logger = createLogger('provider:claude')

export class ClaudeProvider implements LLMProvider {
  readonly name = 'claude'
  readonly defaultModel = 'claude-haiku-4-5-20251001'

  private client: Anthropic

  constructor(apiKey?: string) {
    const key = apiKey ?? process.env['ANTHROPIC_API_KEY']
    if (!key) throw new Error('ANTHROPIC_API_KEY not set')
    this.client = new Anthropic({ apiKey: key })
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.client.models.list()
      return true
    } catch {
      return false
    }
  }

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    logger.debug('Claude request', { model: request.model })
    try {
      const response = await this.client.messages.create({
        model: request.model ?? this.defaultModel,
        max_tokens: request.maxTokens ?? 4096,
        system: request.systemPrompt,
        messages: request.messages,
      })

      const content = response.content
        .filter(b => b.type === 'text')
        .map(b => (b as { type: 'text'; text: string }).text)
        .join('')

      return {
        content,
        tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
        model: response.model,
        provider: this.name,
      }
    } catch (error) {
      throw new ProviderError(`Claude error: ${String(error)}`, this.name)
    }
  }
}
