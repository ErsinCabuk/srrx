import {
  HubConnectionBuilder,
  type HttpTransportType,
  type HubConnection,
  type IAuthenticationRefreshOptions,
  type IHttpConnectionOptions,
  type IHubProtocol,
  type ILogger,
  type IRetryPolicy,
  type IStatefulReconnectOptions,
  type LogLevel,
} from '@microsoft/signalr'

export interface SrrxConfig {
  logging?: string | LogLevel | ILogger
  url: string
  transportType?: HttpTransportType
  httpConnectionOptions?: IHttpConnectionOptions
  hubProtocol?: IHubProtocol
  automaticReconnect?: boolean | number[] | IRetryPolicy
  serverTimeout?: number
  keepAliveInterval?: number
  statefulReconnectOptions?: IStatefulReconnectOptions
  authenticationRefreshOptions?: IAuthenticationRefreshOptions | boolean
}

export function build(config: SrrxConfig): HubConnection {
  const builder = new HubConnectionBuilder()

  if (config.logging !== undefined) {
    builder.configureLogging(config.logging)
  }

  const httpOptions = { ...config.httpConnectionOptions }
  if (config.transportType !== undefined) {
    httpOptions.transport = config.transportType
  }

  builder.withUrl(config.url, httpOptions)

  if (config.hubProtocol) {
    builder.withHubProtocol(config.hubProtocol)
  }

  if (typeof config.automaticReconnect === 'boolean' && config.automaticReconnect) {
    builder.withAutomaticReconnect()
  } else if (Array.isArray(config.automaticReconnect)) {
    builder.withAutomaticReconnect(config.automaticReconnect)
  } else if (config.automaticReconnect) {
    builder.withAutomaticReconnect(config.automaticReconnect)
  }

  if (config.serverTimeout !== undefined) {
    builder.withServerTimeout(config.serverTimeout)
  }

  if (config.keepAliveInterval !== undefined) {
    builder.withKeepAliveInterval(config.keepAliveInterval)
  }

  if (config.statefulReconnectOptions) {
    builder.withStatefulReconnect(config.statefulReconnectOptions)
  }

  if (
    typeof config.authenticationRefreshOptions === 'boolean'
    && config.authenticationRefreshOptions
  ) {
    builder.withAuthenticationRefresh()
  } else if (config.authenticationRefreshOptions) {
    builder.withAuthenticationRefresh(config.authenticationRefreshOptions)
  }

  return builder.build()
}
