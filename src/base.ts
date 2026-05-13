import type { HubConnection } from '@microsoft/signalr'
import {
	BehaviorSubject,
	catchError,
	from,
	Observable,
	tap,
	throwError,
} from 'rxjs'
import { build, type SrrxConfig, type SrrxState } from './build'

export abstract class BaseSrrx {
	private readonly hubConnection: HubConnection
	private readonly state$ = new BehaviorSubject<SrrxState>('disconnected')
	readonly state = this.state$.asObservable()

	constructor(protected readonly config: SrrxConfig) {
		this.hubConnection = build(config)
		this.hubConnection.onclose(() => this.state$.next('disconnected'))
		this.hubConnection.onreconnecting(() => this.state$.next('reconnecting'))
		this.hubConnection.onreconnected(() => this.state$.next('connected'))
	}

	protected start(): Observable<void> {
		this.state$.next('connecting')

		return from(this.hubConnection.start()).pipe(
			tap(() => this.state$.next('connected')),
			catchError((err) => {
				this.state$.next('disconnected')
				return throwError(() => err)
			}),
		)
	}

	protected stop(): Observable<void> {
		this.state$.next('disconnecting')

		return from(this.hubConnection.stop()).pipe(
			tap(() => this.state$.next('disconnected')),
		)
	}

	protected stream<T>(methodName: string, ...args: unknown[]): Observable<T> {
		return new Observable<T>((subscriber) => {
			const subscription = this.hubConnection
				.stream<T>(methodName, ...args)
				.subscribe({
					next: (value) => subscriber.next(value),
					error: (err) => subscriber.error(err),
					complete: () => subscriber.complete(),
				})

			return () => subscription.dispose()
		})
	}

	protected send(methodName: string, ...args: unknown[]): Observable<void> {
		return from(this.hubConnection.send(methodName, ...args))
	}

	protected invoke<T>(methodName: string, ...args: unknown[]): Observable<T> {
		return from(this.hubConnection.invoke<T>(methodName, ...args))
	}

	protected on<T>(methodName: string): Observable<T> {
		return new Observable<T>((subscriber) => {
			const handler = (data: T) => subscriber.next(data)
			this.hubConnection.on(methodName, handler)
			return () => this.hubConnection.off(methodName, handler)
		})
	}

	protected once<T>(methodName: string): Observable<T> {
		return new Observable<T>((subscriber) => {
			const handler = (data: T) => {
				subscriber.next(data)
				subscriber.complete()
			}
			this.hubConnection.on(methodName, handler)
			return () => this.hubConnection.off(methodName, handler)
		})
	}

	protected off(
		methodName: string,
		handler?: (...args: unknown[]) => void,
	): void {
		if (handler) this.hubConnection.off(methodName, handler)
		else this.hubConnection.off(methodName)
	}
}
