import winston from 'winston'

const { combine, timestamp, colorize, printf, json } = winston.format

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  printf(({ level, message, timestamp: ts, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : ''
    return `${ts} [${level}] ${message}${metaStr}`
  }),
)

const prodFormat = combine(timestamp(), json())

export function createLogger(name: string): winston.Logger {
  const isProd = process.env['NODE_ENV'] === 'production'
  return winston.createLogger({
    level: process.env['LOG_LEVEL'] ?? 'info',
    defaultMeta: { service: name },
    format: isProd ? prodFormat : devFormat,
    transports: [new winston.transports.Console()],
  })
}

export const logger = createLogger('magnetic')
