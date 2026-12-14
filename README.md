# SRRX

RxJS for ASP.NET Core SignalR. Call hub methods, listen to events, and track connection state.

## Install

```bash
npm install srrx
# or
bun add srrx
```

## Example

```ts
import { concatMap, filter, takeWhile } from 'rxjs'
import { SRRX } from 'srrx'

type PaymentUpdate = {
  paymentId: string
  status: string
  finished: boolean
  success: boolean
}

class PaymentHubClient extends SRRX {
  startPayment(amountInMinorUnits: number) {
    return this.invoke<{ paymentId: string }>('StartPayment', {
      amountInMinorUnits,
      currency: 'TRY',
    })
  }

  watchPayment(paymentId: string) {
    return this.on<PaymentUpdate>('PaymentUpdated').pipe(
      filter((update) => update.paymentId === paymentId),
    )
  }
}

const payments = new PaymentHubClient({ url: 'https://api.example.com/hubs/payments' })

payments
  .start()
  .pipe(
    concatMap(() => payments.startPayment(12500)),
    concatMap(({ paymentId }) => payments.watchPayment(paymentId)),
    takeWhile((update) => !update.finished, true),
  )
  .subscribe({
    next: ({ status, success }) => console.log(status, success),
    error: (error) => console.error(error),
    complete: () => console.log('Payment finished'),
  })
```

The hub returns the payment ID first and publishes updates after the client subscribes. The final update completes the subscription.

## Node.js and TypeScript

If your Node.js project sets `compilerOptions.lib`, include `"DOM"` for SignalR's type declarations.

```json
{
  "compilerOptions": {
    "lib": ["ES2022", "DOM"]
  }
}
```

## Development

```bash
bun install
bun run lint:ci
bun run format:check
bun run typecheck
bun run build
```
