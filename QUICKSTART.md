# Quick Start Guide - AI Stock Research System

## 5-Minute Setup

### Step 1: Get API Keys (5 minutes)

**Anthropic Claude API** (Required)
1. Visit: https://console.anthropic.com/
2. Sign up for account
3. Go to API Keys section
4. Create new key
5. Copy key (starts with `sk-ant-...`)

**Finnhub API** (Required, Free Tier)
1. Visit: https://finnhub.io/register
2. Sign up for free account
3. Copy API key from dashboard

### Step 2: Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
FINNHUB_API_KEY=your-finnhub-key-here
```

### Step 3: Start the System

```bash
# From project root
docker-compose up --build
```

Wait for:
```
backend_1   | INFO:     Application startup complete.
postgres_1  | database system is ready to accept connections
redis_1     | Ready to accept connections
```

### Step 4: Test with Real Stock

```bash
# Analyze Apple (takes 30-60 seconds)
curl -X POST http://localhost:8000/api/research/run \
  -H "Content-Type: application/json" \
  -d '{"ticker": "AAPL"}'
```

**Expected Output:**
```json
{
  "ticker": "AAPL",
  "status": "completed",
  "trade_score": 87,
  "decision": "buy",
  "processing_time": 45.2,
  "message": "Analysis completed successfully. Decision: buy"
}
```

## Understanding the Results

### Trade Scores

- **70-100**: **BUY** - Strong conviction, good fundamentals, attractive valuation
- **50-69**: **WATCHLIST** - Interesting but not compelling
- **0-49**: **IGNORE** - Pass on this opportunity

### Status Types

- **completed**: Analysis successful, all 6 agents ran
- **vetoed**: Fact-checker found critical errors (score = 0)
- **failed**: System error (check logs)

## Example Analyses

```bash
# Tech companies
curl -X POST http://localhost:8000/api/research/run -H "Content-Type: application/json" -d '{"ticker": "MSFT"}'
curl -X POST http://localhost:8000/api/research/run -H "Content-Type: application/json" -d '{"ticker": "GOOGL"}'

# Value stocks
curl -X POST http://localhost:8000/api/research/run -H "Content-Type: application/json" -d '{"ticker": "JPM"}'
curl -X POST http://localhost:8000/api/research/run -H "Content-Type: application/json" -d '{"ticker": "WMT"}'
```

## What Happens Behind the Scenes

1. **Data Collection** (10s)
   - Fetches 1-year price history from yfinance
   - Gets fundamentals (P/E, revenue, margins)
   - Collects recent news from Finnhub
   - Aggregates into unified JSON

2. **Agent Pipeline** (30-40s)
   - Research Agent: Analyzes business (5-7s)
   - Valuation Agent: Checks if priced in (5-7s)
   - Sentiment Agent: Assesses hype levels (5-7s)
   - Skeptic Agent: Red-teams thesis (5-7s)
   - Fact Checker: Verifies claims (5-7s)
   - Trade Scorer: Combines scores (instant)

3. **Result**
   - Final score (0-100)
   - Decision (buy/watchlist/ignore)
   - Complete reasoning from all agents

## Viewing Full Analysis

The API response contains limited info. To see full agent outputs:

```bash
# Pretty-print with jq
curl -X POST http://localhost:8000/api/research/run \
  -H "Content-Type: application/json" \
  -d '{"ticker": "AAPL"}' | jq .
```

**Note:** Full implementation would store results in PostgreSQL for review.

## Troubleshooting

### "Invalid API key"
- Check `ANTHROPIC_API_KEY` in `backend/.env`
- Ensure no extra spaces or quotes

### "No price data found"
- Ticker may be invalid
- Try: AAPL, MSFT, GOOGL, AMZN, JPM

### "Connection refused"
- Ensure Docker is running
- Run: `docker-compose ps` (all should show "Up")

### System seems slow
- First run downloads Docker images (5-10 min)
- AI analysis takes 30-60s per stock (normal)
- Check logs: `docker-compose logs backend`

## Next Steps

1. **Test Multiple Stocks**: Analyze 5-10 stocks to see variety
2. **Compare Decisions**: See how scores differ
3. **Review Agent Reasoning**: Examine full outputs
4. **Build Frontend**: Use specifications to create UI

## Advanced Usage

### View API Documentation

```bash
# Open in browser
http://localhost:8000/docs  # Swagger UI
http://localhost:8000/redoc  # ReDoc
```

### Check System Health

```bash
curl http://localhost:8000/health
curl http://localhost:8000/api/research/status
```

### View Logs

```bash
# All services
docker-compose logs

# Backend only
docker-compose logs backend

# Follow logs
docker-compose logs -f backend
```

### Stop System

```bash
# Stop (keeps data)
docker-compose stop

# Stop and remove containers
docker-compose down

# Stop and remove all data
docker-compose down -v
```

## Tips for Best Results

1. **Use well-known tickers**: AAPL, MSFT, GOOGL work best
2. **Wait for completion**: Full analysis takes 30-60s
3. **Check fact-checker**: If vetoed, review errors
4. **Compare similar companies**: See relative valuations

## Understanding Agent Outputs

Each agent has specific focus:

- **Research**: Business quality and outlook
- **Valuation**: Is upside priced in?
- **Sentiment**: Market hype (contrarian view)
- **Skeptic**: What could go wrong?
- **Fact Checker**: Are claims accurate?
- **Trade Scorer**: Final composite decision

The system is designed for **transparency** - every decision is explainable.

---

**Ready to use!** The system is now analyzing stocks with 6 AI agents and fact-checking all claims.
