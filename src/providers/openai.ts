import OpenAI from 'openai'
import { createLogger } from '../core/logger.js'
import { ProviderError } from '../core/errors.js'
import type { LLMProvider, CompletionRequest, CompletionResponse } from './base.js'

const logger = createLogger('provider:openai')

export class OpenAIProvider implements LLMProvider {
  readonly name = 'openai'
  readonly defaultModel = 'gpt-4o-mini'

  private client: OpenAI

  constructor(apiKey?: string) {
    const key = apiKey ?? process.env['OPENAI_API_KEY']
    if (!key) throw new Error('OPENAI_API_KEY not set')
    this.client = new OpenAI({ apiKey: key })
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
    logger.debug('OpenAI request', { model: request.model })
    try {
      const messages: OpenAI.ChatCompletionMessageParam[] = []
      if (request.systemPrompt) {
        messages.push({ role: 'system', content: request.systemPrompt })
      }
      messages.push(...request.messages)

      const response = await this.client.chat.completions.create({
        model: request.model ?? this.defaultModel,
        max_tokens: request.maxTokens ?? 4096,
        temperature: request.temperature ?? 0.7,
        messages,
      })

      const content = response.choices[0]?.message.content ?? ''
      const usage = response.usage ?? { prompt_tokens: 0, completion_tokens: 0 }

      return {
        content,
        tokensUsed: usage.prompt_tokens + usage.completion_tokens,
        model: response.model,
        provider: this.name,
      }
    } catch (error) {
      throw new ProviderError(`OpenAI error: ${String(error)}`, this.name)
    }
  }
}
