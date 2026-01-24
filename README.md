# Currency Converter API

A professional, production-ready Node.js application for currency conversion built with NestJS and TypeScript. This application fetches real-time exchange rates from the Monobank API and implements advanced caching strategies, error handling, and resilience patterns.

## 📋 Table of Contents

- [Features](#-features)
- [Architecture & Design Patterns](#-architecture--design-patterns)
- [Prerequisites](#-prerequisites)
- [Quick Start](#-quick-start)
- [Installation & Setup](#-installation--setup)
- [Configuration](#-configuration)
- [API Documentation](#-api-documentation)
- [Error Handling](#-error-handling)
- [Testing](#-testing)
- [Development](#-development)
- [Production Deployment](#-production-deployment)
- [Troubleshooting](#-troubleshooting)
- [License](#-license)

## ✨ Features

- **Currency Conversion**: Convert between any supported currencies using real-time exchange rates
- **Monobank Integration**: Fetches exchange rates from Monobank API with automatic retry and circuit breaker patterns
- **Redis Caching**: Implements cache-aside pattern with configurable TTL to reduce API calls and improve performance
- **Cross-Currency Conversion**: Automatically handles conversions via base currency (UAH) when direct rates are unavailable
- **Resilience Patterns**: 
  - Automatic retry with exponential backoff
  - Circuit breaker to prevent cascading failures
  - Graceful degradation when cache is unavailable
  - Stale cache fallback when API is down
- **Error Handling**: Comprehensive error handling with meaningful error messages
- **API Documentation**: Swagger/OpenAPI documentation available at `/api`
- **Docker Support**: Complete Docker Compose setup for easy development and deployment
- **Type Safety**: Full TypeScript implementation with strict type checking

## 🏗️ Architecture & Design Patterns

This application follows NestJS best practices and implements several enterprise-level design patterns:

### Design Patterns Implemented

#### 1. **Dependency Injection (DI)**
- All services use NestJS's built-in dependency injection container
- No manual instantiation of dependencies
- Services are provided through module providers
- Enables easy testing and loose coupling

#### 2. **Repository Pattern**
- `IRatesRepository` interface defines the contract for rate fetching
- `MonobankRatesRepository` implements the repository interface
- Separates data access logic from business logic
- Makes it easy to swap data sources (e.g., add another exchange rate provider)
- **Location**: `src/currency-conversion/repositories/`

#### 3. **Strategy Pattern**
- `IConversionStrategy` interface for different conversion methods
- `ConversionStrategyService` manages multiple strategies
- `DirectConversionStrategy`: Handles direct currency pairs
- `CrossConversionStrategy`: Handles conversions via base currency (UAH)
- Enables easy extension with new conversion methods without modifying existing code
- **Location**: `src/currency-conversion/strategies/`

#### 4. **Rate Provider Strategy Pattern**
- `IRateProviderStrategy` interface for different rate providers
- `RateProviderService` manages multiple strategies
- `MonobankRateProviderStrategy` implements the Monobank provider
- Enables easy extension with new rate providers (e.g., NBU, PrivatBank)
- **Location**: `src/currency-conversion/strategies/`

#### 5. **Cache-Aside Pattern**
- Implemented in `MonobankRatesRepository.fetchRates()`
- **Flow**:
  1. Check Redis cache first
  2. If cache miss, fetch from Monobank API
  3. Store result in cache with configurable TTL
  4. Return rates
- **Graceful Degradation**: If Redis fails, falls back to direct API calls
- **Stale Cache Fallback**: If API fails, returns stale cache data if available
- **Location**: `src/currency-conversion/repositories/monobank-rates.repository.ts`

### Module Structure

```
src/
├── app.module.ts                    # Root module
├── app.controller.ts                # Main API controller
├── main.ts                          # Application bootstrap
├── currency-conversion/             # Currency conversion domain
│   ├── currency-conversion.module.ts
│   ├── currency-conversion.service.ts    # Business logic
│   ├── repositories/                # Data access layer
│   │   ├── rates.repository.interface.ts
│   │   └── monobank-rates.repository.ts
│   ├── strategies/                  # Strategy pattern implementation
│   │   ├── conversion.strategy.ts
│   │   ├── conversion-strategy.service.ts
│   │   ├── direct-conversion.strategy.ts
│   │   ├── cross-conversion.strategy.ts
│   │   ├── rate-provider.strategy.ts
│   │   ├── rate-provider.service.ts
│   │   └── monobank-rate-provider.strategy.ts
│   ├── interfaces/                  # Type definitions
│   │   └── rate.interface.ts
│   ├── helpers/                     # Utility functions
│   │   └── rate.helper.ts
│   └── constants/                   # Constants
│       └── currency-code.map.ts
├── monobank/                        # Monobank API integration
│   ├── monobank.module.ts
│   └── monobank.service.ts          # HTTP client with retry/circuit breaker
├── common/
│   ├── services/                    # Shared services
│   │   ├── cache.service.ts         # Redis cache implementation
│   │   └── cache.module.ts
│   └── exceptions/                  # Custom exceptions
│       └── monobank-api.exception.ts
├── filters/                         # Global exception filter
│   └── http-exception.filter.ts
├── config/                          # Configuration management
│   └── configuration.ts
└── dto/                             # Data Transfer Objects
    ├── convert-currency.dto.ts
    └── conversion-result.dto.ts
```

### Resilience Patterns

#### Retry Mechanism
- **Library**: `axios-retry`
- **Configuration**:
  - 3 retries with exponential backoff
  - Retries on network errors and 5xx status codes
  - Logs each retry attempt
- **Location**: `src/monobank/monobank.service.ts`

#### Circuit Breaker
- **Library**: `opossum`
- **Configuration**:
  - Opens after 50% failure rate
  - 30-second reset timeout
  - 5-second request timeout
  - 60-second rolling window
- **Benefits**: Prevents cascading failures, protects downstream services
- **Location**: `src/monobank/monobank.service.ts`

#### Graceful Degradation
- **Cache Failures**: Application continues to work by fetching directly from API
- **API Failures**: Returns stale cache data if available
- **No Cache, No API**: Returns appropriate error message

### Currency Conversion Logic

1. **Direct Conversion**: If a direct rate exists (e.g., USD → EUR), use it directly
2. **Cross Conversion**: If no direct rate, convert via base currency (UAH)
   - Example: EUR → GBP = EUR → UAH → GBP
3. **Same Currency**: If `from` equals `to`, return amount as-is (rounded)
4. **Result Rounding**: All results rounded to 2 decimal places

### Caching Strategy

- **Cache Key**: `rates:monobank:rates`
- **TTL**: Configurable via `RATES_TTL_SECONDS` (default: 300 seconds / 5 minutes)
- **Cache Invalidation**: Automatic expiration based on TTL
- **Cache-Aside Pattern**: Check cache → Fetch if miss → Store in cache
- **Graceful Degradation**: Application continues to work if Redis is unavailable

## 📦 Prerequisites

- **Node.js**: Version 20.x or higher
- **npm**: Version 9.x or higher (comes with Node.js)
- **Docker**: Version 20.10+ (for Docker setup)
- **Docker Compose**: Version 2.0+ (for Docker setup)
- **Redis**: Version 7.x (if running locally without Docker)

### Installing Docker

#### macOS

1. Download Docker Desktop for Mac:
   - Visit [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
   - Download the version for your Mac (Intel or Apple Silicon)
   - Open the `.dmg` file and drag Docker to Applications

2. Start Docker Desktop:
   - Open Docker Desktop from Applications
   - Wait for Docker to start (whale icon in menu bar)
   - Verify installation:
     ```bash
     docker --version
     docker compose version
     ```

#### Linux (Ubuntu/Debian)

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Log out and log back in, then verify:
docker --version
docker compose version
```

#### Windows

1. Download Docker Desktop for Windows from [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. Install and restart your computer
3. Start Docker Desktop and verify:
   ```bash
   docker --version
   docker compose version
   ```

## 🚀 Quick Start

The fastest way to get started is using Docker Compose:

```bash
# Clone the repository
git clone <your-repo-url>
cd currency-converter

# Start all services (app + Redis)
docker compose up

# Or start in detached mode (background)
docker compose up -d
```

The application will be available at `http://localhost:3000`.

**API Documentation**: Visit `http://localhost:3000/api` for Swagger documentation.

**Test the API**:
```bash
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "USD",
    "to": "EUR",
    "amount": 100
  }'
```

## 🛠️ Installation & Setup

### Option 1: Docker Compose (Recommended)

Docker Compose will set up both the Node.js application and Redis cache:

```bash
# Start all services (app + Redis)
docker compose up

# Start in detached mode (background)
docker compose up -d

# Stop all services
docker compose down

# Stop and remove volumes (clears Redis data)
docker compose down -v

# View logs
docker compose logs -f

# View logs for specific service
docker compose logs -f app
docker compose logs -f redis

# Rebuild containers after dependency changes
docker compose up --build

# Restart a specific service
docker compose restart app
```

### Option 2: Local Development (without Docker)

```bash
# Install dependencies
npm install

# Make sure Redis is running locally
# macOS: brew install redis && brew services start redis
# Linux: sudo apt-get install redis-server && sudo systemctl start redis
# Windows: Download from https://redis.io/download

# Create .env file (see Configuration section)
cp .env.example .env

# Start the application in development mode
npm run start:dev
```

The application will be available at `http://localhost:3000`.

## ⚙️ Configuration

Environment variables can be set in a `.env` file in the root directory. Create one if it doesn't exist.

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | Application port | `3000` | No |
| `NODE_ENV` | Environment (development/production) | `development` | No |
| `REDIS_HOST` | Redis host | `redis` (Docker) / `localhost` (local) | No |
| `REDIS_PORT` | Redis port | `6379` | No |
| `RATES_TTL_SECONDS` | Cache TTL for exchange rates in seconds | `300` (5 minutes) | No |
| `MONOBANK_URL` | Monobank API URL | `https://api.monobank.ua/bank/currency` | No |

### Example `.env` file:

```env
PORT=3000
NODE_ENV=development
REDIS_HOST=redis
REDIS_PORT=6379
RATES_TTL_SECONDS=300
MONOBANK_URL=https://api.monobank.ua/bank/currency
```

### Configuration for Different Environments

#### Development (Docker)
```env
PORT=3000
NODE_ENV=development
REDIS_HOST=redis
REDIS_PORT=6379
RATES_TTL_SECONDS=300
```

#### Development (Local)
```env
PORT=3000
NODE_ENV=development
REDIS_HOST=localhost
REDIS_PORT=6379
RATES_TTL_SECONDS=300
```

#### Production
```env
PORT=3000
NODE_ENV=production
REDIS_HOST=your-redis-host
REDIS_PORT=6379
RATES_TTL_SECONDS=300
```

## 📚 API Documentation

The API provides a single endpoint for currency conversion. Swagger/OpenAPI documentation is available at `http://localhost:3000/api` when the application is running.

### POST /convert

Converts an amount from one currency to another using exchange rates from Monobank.

**Endpoint**: `POST /convert`

**Request Headers**:
```
Content-Type: application/json
```

**Request Body**:
```json
{
  "from": "USD",
  "to": "EUR",
  "amount": 100.5
}
```

**Parameters**:
- `from` (string, required): Source currency code (ISO 4217, 3 uppercase letters)
  - Examples: `USD`, `EUR`, `GBP`, `UAH`
- `to` (string, required): Target currency code (ISO 4217, 3 uppercase letters)
  - Examples: `USD`, `EUR`, `GBP`, `UAH`
- `amount` (number, required): Amount to convert
  - Minimum: `0.01`
  - Supports decimal values

**Success Response (200 OK)**:
```json
{
  "from": "USD",
  "to": "EUR",
  "amount": 100.5,
  "result": 92.35
}
```

**Example cURL Requests**:

```bash
# Convert 100 USD to EUR
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "USD",
    "to": "EUR",
    "amount": 100
  }'

# Convert 50 EUR to UAH
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "EUR",
    "to": "UAH",
    "amount": 50
  }'

# Convert 1000 UAH to GBP (cross-currency via UAH)
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "UAH",
    "to": "GBP",
    "amount": 1000
  }'

# Convert 25.75 USD to JPY
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "USD",
    "to": "JPY",
    "amount": 25.75
  }'
```

### Supported Currencies

The application supports all currencies available from the Monobank API, including but not limited to:

- **USD** - US Dollar
- **EUR** - Euro
- **GBP** - British Pound
- **UAH** - Ukrainian Hryvnia (base currency)
- **JPY** - Japanese Yen
- **CHF** - Swiss Franc
- **CAD** - Canadian Dollar
- **AUD** - Australian Dollar
- **PLN** - Polish Zloty
- And more...

## ⚠️ Error Handling

The API uses a global exception filter to provide consistent error responses. All errors follow this format:

```json
{
  "statusCode": 400,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/convert",
  "method": "POST",
  "message": "Error message",
  "error": "Error type"
}
```

### Error Types

#### 1. Invalid Request (400 Bad Request)

**Validation Errors**:
- Invalid currency code format
- Amount less than 0.01
- Missing required fields

**Example Request**:
```bash
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "USD",
    "to": "EUR",
    "amount": -10
  }'
```

**Response**:
```json
{
  "statusCode": 400,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/convert",
  "method": "POST",
  "message": ["amount must be greater than 0"],
  "error": "Bad Request"
}
```

#### 2. Rate Not Found (400 Bad Request)

Occurs when exchange rates for the requested currency pair are not available.

**Example Request**:
```bash
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{
    "from": "XXX",
    "to": "YYY",
    "amount": 100
  }'
```

**Response**:
```json
{
  "statusCode": 400,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/convert",
  "method": "POST",
  "message": "Rate not found. Missing rates: XXX -> UAH, UAH -> YYY",
  "error": "Bad Request"
}
```

#### 3. Monobank API Unavailable (503 Service Unavailable)

When the Monobank API is down, unreachable, or the circuit breaker is open:

**Response**:
```json
{
  "statusCode": 503,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/convert",
  "method": "POST",
  "message": "Monobank API is currently unavailable. Please try again later.",
  "error": "Service Unavailable"
}
```

**Note**: If stale cache data is available, the application will return it instead of an error.

#### 4. Cache Failure (Graceful Degradation)

If Redis cache fails, the application will:
- Log a warning
- Continue operating by fetching directly from Monobank API
- Return successful responses (no error thrown)

#### 5. Internal Server Error (500)

For unexpected errors:

**Response**:
```json
{
  "statusCode": 500,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/convert",
  "method": "POST",
  "message": "An internal server error occurred. Please try again later.",
  "error": "Internal Server Error"
}
```

**Note**: In development mode, error responses include stack traces for debugging.

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Run e2e tests
npm run test:e2e

# Run tests in debug mode
npm run test:debug
```

### Test Structure

- **Unit Tests**: Test individual services and components
- **Integration Tests**: Test module interactions
- **E2E Tests**: Test complete request/response cycles

## 💻 Development

### Available Scripts

```bash
# Development
npm run start:dev      # Start in development mode with hot-reload
npm run start:debug    # Start in debug mode

# Production
npm run build        # Build the application
npm run start:prod     # Start in production mode

# Code Quality
npm run lint           # Run ESLint
npm run format         # Format code with Prettier

# Testing
npm run test           # Run unit tests
npm run test:cov       # Run tests with coverage
npm run test:e2e       # Run e2e tests
```

### Development Workflow

1. **Start Development Server**:
   ```bash
   npm run start:dev
   ```

2. **Make Changes**: The server will automatically reload on file changes

3. **Check Logs**: Monitor application logs in the console

4. **Test API**: Use Swagger UI at `http://localhost:3000/api` or cURL

5. **Run Tests**: Ensure all tests pass before committing

### Code Style

- **Linter**: ESLint with TypeScript rules
- **Formatter**: Prettier
- **Type Safety**: Strict TypeScript configuration

### Adding New Features

1. **New Currency Provider**:
   - Implement `IRateProviderStrategy`
   - Register in `RateProviderService`
   - Add repository implementation if needed

2. **New Conversion Strategy**:
   - Implement `IConversionStrategy`
   - Register in `ConversionStrategyService`

3. **New Endpoint**:
   - Add method to `AppController`
   - Create DTOs for request/response
   - Implement service logic

## 🚢 Production Deployment

### Building for Production

```bash
# Build the application
npm run build

# The output will be in the dist/ directory
```

### Docker Production Build

```bash
# Build production image
docker build -t currency-converter:latest -f Dockerfile .

# Run production container
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e REDIS_HOST=your-redis-host \
  -e REDIS_PORT=6379 \
  currency-converter:latest
```

### Production Considerations

1. **Environment Variables**: Set all required environment variables
2. **Redis**: Use a managed Redis service (AWS ElastiCache, Redis Cloud, etc.)
3. **Monitoring**: Set up application monitoring and logging
4. **Health Checks**: Use the built-in health check endpoint
5. **Scaling**: Consider horizontal scaling with load balancer
6. **Security**: 
   - Use HTTPS
   - Set up rate limiting
   - Use environment variables for sensitive data
   - Keep dependencies updated

### Health Checks

The application includes a health check endpoint. Docker Compose uses this for service health monitoring.

**Manual Health Check**:
```bash
curl http://localhost:3000
```

## 🔧 Troubleshooting

### Common Issues

#### 1. Application Won't Start

**Problem**: Application fails to start

**Solutions**:
- Check if port 3000 is already in use: `lsof -i :3000`
- Verify all environment variables are set correctly
- Check Redis connection: `redis-cli ping`
- Review application logs: `docker compose logs app`

#### 2. Redis Connection Failed

**Problem**: Cannot connect to Redis

**Solutions**:
- Verify Redis is running: `docker compose ps`
- Check Redis logs: `docker compose logs redis`
- Verify `REDIS_HOST` and `REDIS_PORT` in `.env`
- For local development, ensure Redis is installed and running

#### 3. Monobank API Errors

**Problem**: Getting 503 errors from Monobank API

**Solutions**:
- Check Monobank API status
- Verify `MONOBANK_URL` is correct
- Check circuit breaker status in logs
- Wait for circuit breaker to reset (30 seconds)
- Application will use stale cache if available

#### 4. Cache Not Working

**Problem**: Rates are always fetched from API, cache not used

**Solutions**:
- Verify Redis is connected: Check logs for "Redis client ready"
- Check cache TTL setting: `RATES_TTL_SECONDS`
- Verify cache key format in logs
- Check Redis memory usage: `redis-cli info memory`

#### 5. Docker Issues

**Problem**: Docker containers won't start

**Solutions**:
- Check Docker is running: `docker ps`
- Rebuild containers: `docker compose up --build`
- Check Docker logs: `docker compose logs`
- Verify Docker Compose version: `docker compose version`
- Try removing volumes: `docker compose down -v`

### Debugging

#### Enable Debug Logging

Set `NODE_ENV=development` to enable detailed logging.

#### View Application Logs

```bash
# Docker
docker compose logs -f app

# Local
# Logs appear in console when running npm run start:dev
```

#### Test Redis Connection

```bash
# Docker
docker compose exec redis redis-cli ping

# Local
redis-cli ping
```

#### Test API Endpoint

```bash
# Health check
curl http://localhost:3000

# Conversion
curl -X POST http://localhost:3000/convert \
  -H "Content-Type: application/json" \
  -d '{"from":"USD","to":"EUR","amount":100}'
```

## 📄 License

MIT

---

**Built with ❤️ using NestJS and TypeScript**
