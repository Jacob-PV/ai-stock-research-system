# Startup and Shutdown Scripts

Quick scripts to start and stop the AI Stock Research System on Windows.

## Prerequisites

- Docker Desktop installed and running
- Node.js installed (v18 or higher)
- All environment variables configured in `.env` file

## Usage

### Starting the System

Double-click `startup.bat` or run from command line:

```bash
startup.bat
```

This will:
1. Start Docker containers (backend, Redis, PostgreSQL)
2. Wait for services to initialize
3. Install frontend dependencies (if needed)
4. Start the Next.js development server

**The system is ready when you see:**
- Backend API: http://localhost:8000
- Frontend: http://localhost:3000 (or 3001 if 3000 is in use)

### Stopping the System

Press `CTRL+C` in the terminal where frontend is running, then double-click `shutdown.bat` or run:

```bash
shutdown.bat
```

This will:
1. Stop all Docker containers
2. Clean up resources

## Quick Reference

### Check if services are running:
```bash
docker-compose ps
```

### View backend logs:
```bash
docker-compose logs backend -f
```

### Restart just the backend:
```bash
docker-compose restart backend
```

### Access services:
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Frontend**: http://localhost:3000
- **Cache Metrics**: http://localhost:8000/metrics
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379

## Troubleshooting

### "Docker is not running" error
- Start Docker Desktop before running `startup.bat`

### "Port already in use" error
- Check if another service is using port 8000, 3000, 5432, or 6379
- Stop conflicting services or change ports in `docker-compose.yml`

### Frontend won't start
- Delete `frontend/node_modules` and `frontend/.next`
- Run `startup.bat` again to reinstall dependencies

### Backend shows errors
- Check environment variables in `.env` file
- Verify API keys are set: `ANTHROPIC_API_KEY`, `FINNHUB_API_KEY`
- Check logs: `docker-compose logs backend`

## Manual Commands

If the scripts don't work, you can run commands manually:

### Start backend only:
```bash
docker-compose up -d
```

### Start frontend only:
```bash
cd frontend
npm install
npm run dev
```

### Stop everything:
```bash
docker-compose down
# Then CTRL+C to stop frontend
```
