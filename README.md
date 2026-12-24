# Currency Converter API

A NestJS API that converts currencies using Monobank exchange rates.

## How it works

- Rates are cached in Redis (cache-aside, 5 minutes by default).
- Concurrent requests in one NestJS process share the same in-flight rate lookup. Once it settles, the next lookup can read Redis or retry the provider.
- Failed Monobank requests are retried with exponential backoff, behind a circuit breaker.
- If a request to Monobank fails, the API checks Redis again. It can use rates another request has cached in the meantime. If the key has expired and no fresh rates are available, the conversion fails.
- When there is no direct rate between two currencies, the conversion goes through UAH.

## Run with Docker

```bash
git clone https://github.com/bekajorjikia/currency-converter.git
cd currency-converter
cp .env.example .env
docker compose up
```

The API runs on `http://localhost:3000`, with Swagger docs at `/api`.

```bash
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{"from": "USD", "to": "EUR", "amount": 100}'
```

## Run without Docker

From the project directory, start a local Redis instance on port 6379 and run the following commands.

```bash
npm ci
REDIS_HOST=localhost npm run start:dev
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Application port |
| `REDIS_HOST` | `redis` in Docker | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `RATES_TTL_SECONDS` | `300` | How long rates stay cached |
| `MONOBANK_URL` | `https://api.monobank.ua/bank/currency` | Rates source |

## Tests

The [repository tests](src/currency-conversion/repositories/monobank-rates.repository.spec.ts) cover simultaneous cache misses, recovery after a failed request, and a second cache read after a provider error. The HTTP tests exercise the NestJS endpoint with Supertest.

```bash
npm test
npm run test:e2e
```
