import { createLogger } from '../core/logger.js'
import { ConfigError, ProviderError } from '../core/errors.js'
import type { LLMProvider } from './base.js'
import type { ProviderName } from '../core/types.js'

const logger = createLogger('provider:registry')

export class ProviderRegistry {
  private providers = new Map<ProviderName, LLMProvider>()
  private fallbackChain: ProviderName[] = ['claude', 'openai', 'ollama']

  register(name: ProviderName, provider: LLMProvider): void {
    this.providers.set(name, provider)
    logger.info(`Provider registered: ${name}`)
  }

  get(name: ProviderName): LLMProvider {
    const provider = this.providers.get(name)
    if (!provider) throw new ConfigError(`Provider not registered: ${name}`)
    return provider
  }

  async getAvailable(): Promise<LLMProvider | null> {
    for (const name of this.fallbackChain) {
      const provider = this.providers.get(name)
      if (!provider) continue
      try {
        if (await provider.isAvailable()) {
          logger.info(`Using provider: ${name}`)
          return provider
        }
      } catch {
        logger.warn(`Provider ${name} unavailable, trying next`)
      }
    }
    return null
  }

  async completeWithFallback(
    request: Parameters<LLMProvider['complete']>[0],
  ): Promise<Awaited<ReturnType<LLMProvider['complete']>>> {
    const provider = await this.getAvailable()
    if (!provider) throw new ProviderError('No providers available', 'registry')
    return provider.complete(request)
  }

  setFallbackChain(chain: ProviderName[]): void {
    this.fallbackChain = chain
  }

  list(): ProviderName[] {
    return [...this.providers.keys()]
  }
}

export const globalRegistry = new ProviderRegistry()
