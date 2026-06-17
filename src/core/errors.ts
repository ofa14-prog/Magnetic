export class MagneticError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly context?: Record<string, unknown>,
  ) {
    super(message)
    this.name = 'MagneticError'
  }
}

export class ProviderError extends MagneticError {
  constructor(
    message: string,
    public readonly provider: string,
    context?: Record<string, unknown>,
  ) {
    super(message, 'PROVIDER_ERROR', { provider, ...context })
    this.name = 'ProviderError'
  }
}

export class RoutingError extends MagneticError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'ROUTING_ERROR', context)
    this.name = 'RoutingError'
  }
}

export class SwarmError extends MagneticError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'SWARM_ERROR', context)
    this.name = 'SwarmError'
  }
}

export class AgentError extends MagneticError {
  constructor(
    message: string,
    public readonly agentId: string,
    context?: Record<string, unknown>,
  ) {
    super(message, 'AGENT_ERROR', { agentId, ...context })
    this.name = 'AgentError'
  }
}

export class ConfigError extends MagneticError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'CONFIG_ERROR', context)
    this.name = 'ConfigError'
  }
}
