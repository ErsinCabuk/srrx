import {
	type HttpTransportType,
	type HubConnection,
	HubConnectionBuilder,
	type IHttpConnectionOptions,
	type IHubProtocol,
	type ILogger,
	type IRetryPolicy,
	type IStatefulReconnectOptions,
	type LogLevel,
} from '@microsoft/signalr'

type SrrxState =
	| 'disconnected'
	| 'connecting'
	| 'connected'
	| 'disconnecting'
	| 'reconnecting'

interface SrrxConfig {
	logging?: LogLevel | string | ILogger
	url: string
	transportType?: HttpTransportType
	httpConnectionOptions?: IHttpConnectionOptions
	hubProtocol?: IHubProtocol
	automaticReconnect?: boolean | number[] | IRetryPolicy
	serverTimeout?: number
	keepAliveInterval?: number
	statefulReconnectOptions?: IStatefulReconnectOptions
	jsonParse?: boolean
}

function build(config: SrrxConfig): HubConnection {
	const builder = new HubConnectionBuilder()

	if (config.logging) {
		builder.configureLogging(config.logging)
	}

	if (config.httpConnectionOptions) {
		builder.withUrl(config.url, config.httpConnectionOptions)
	} else if (config.transportType) {
		builder.withUrl(config.url, config.transportType)
	} else {
		builder.withUrl(config.url)
	}

	if (config.hubProtocol) {
		builder.withHubProtocol(config.hubProtocol)
	}

	if (
		typeof config.automaticReconnect === 'boolean' &&
		config.automaticReconnect
	) {
		builder.withAutomaticReconnect()
	} else if (Array.isArray(config.automaticReconnect)) {
		builder.withAutomaticReconnect(config.automaticReconnect)
	} else if (config.automaticReconnect) {
		builder.withAutomaticReconnect(config.automaticReconnect)
	}

	if (config.serverTimeout) {
		builder.withServerTimeout(config.serverTimeout)
	}

	if (config.keepAliveInterval) {
		builder.withKeepAliveInterval(config.keepAliveInterval)
	}

	if (config.statefulReconnectOptions) {
		builder.withStatefulReconnect(config.statefulReconnectOptions)
	}

	return builder.build()
}

export type { SrrxConfig, SrrxState }
export { build }
