# Currency Converter

Currency converter API built with NestJS.

## 🚀 Quick Start (GitHub Clone)

The easiest way to get started is using Docker Compose:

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

## 📋 Prerequisites

- Docker (version 20.10+)
- Docker Compose (version 2.0+)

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

#### Linux

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Log out and log back in, then verify:
docker --version
```

#### Windows

1. Download Docker Desktop for Windows from [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. Install and restart your computer
3. Start Docker Desktop and verify:
   ```bash
   docker --version
   ```

## 🛠️ Development Setup

### Using Docker Compose (Recommended)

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

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Make sure Redis is running locally
# Then start the application
npm run start:dev
```

## 🔧 Configuration

Environment variables can be set in `.env` file (create from `.env.example` if needed):

- `PORT` - Application port (default: 3000)
- `NODE_ENV` - Environment (development/production)
- `REDIS_HOST` - Redis host (default: redis for Docker, localhost for local)
- `REDIS_PORT` - Redis port (default: 6379)

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# test coverage
$ npm run test:cov
```

## License

MIT
