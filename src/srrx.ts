import { HubConnectionState, type HubConnection } from '@microsoft/signalr'
import {
  BehaviorSubject,
  defer,
  distinctUntilChanged,
  from,
  Observable,
  queueScheduler,
  take,
} from 'rxjs'

import { build, type SrrxConfig } from './connection.ts'

export class SRRX {
  private readonly hubConnection: HubConnection
  private readonly stateSubject = new BehaviorSubject<HubConnectionState>(
    HubConnectionState.Disconnected,
  )
  readonly state$ = this.stateSubject.asObservable().pipe(distinctUntilChanged())

  constructor(config: SrrxConfig) {
    this.hubConnection = build(config)

    const syncState = () => this.syncState()
    this.hubConnection.onreconnecting(syncState)
    this.hubConnection.onreconnected(syncState)
    this.hubConnection.onclose(syncState)
  }

  start(): Observable<void> {
    return defer(() => this.trackState(this.hubConnection.start()))
  }

  stop(): Observable<void> {
    return defer(() => this.trackState(this.hubConnection.stop()))
  }

  stream<T>(methodName: string, ...args: unknown[]): Observable<T> {
    return new Observable<T>((subscriber) => {
      let settled = false

      const subscription = this.hubConnection.stream<T>(methodName, ...args).subscribe({
        next: (value) => subscriber.next(value),
        error: (error) => {
          settled = true
          subscriber.error(error)
        },
        complete: () => {
          settled = true
          subscriber.complete()
        },
      })

      return () => {
        if (!settled) subscription.dispose()
      }
    })
  }

  send(methodName: string, ...args: unknown[]): Observable<void> {
    return defer(() => this.hubConnection.send(methodName, ...args))
  }

  invoke<T>(methodName: string, ...args: unknown[]): Observable<T> {
    return defer(() => this.hubConnection.invoke<T>(methodName, ...args))
  }

  on<T>(method: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      const handler = (data: T) => subscriber.next(data)
      this.hubConnection.on(method, handler)
      return () => this.hubConnection.off(method, handler)
    })
  }

  onArgs<Args extends unknown[]>(methodName: string): Observable<Args> {
    return new Observable<Args>((subscriber) => {
      const handler = (...args: Args) => subscriber.next(args)
      this.hubConnection.on(methodName, handler)
      return () => this.hubConnection.off(methodName, handler)
    })
  }

  once<T>(method: string): Observable<T> {
    return this.on<T>(method).pipe(take(1))
  }

  onceArgs<Args extends unknown[]>(methodName: string): Observable<Args> {
    return this.onArgs<Args>(methodName).pipe(take(1))
  }

  private trackState(operation: Promise<void>): Observable<void> {
    this.syncState()
    return from(operation.finally(() => this.syncState()))
  }

  private syncState(): void {
    const state = this.hubConnection.state
    queueScheduler.schedule(() => this.stateSubject.next(state))
  }
}
