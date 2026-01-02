# System Architecture - AI Stock Research System

## High-Level Architecture

```
┌───────────────────────────────────────────────────┐
│              USER / API CLIENT                     │
└───────────────────┬───────────────────────────────┘
                    │ HTTP/REST
┌───────────────────▼───────────────────────────────┐
│          FASTAPI APPLICATION (Port 8000)           │
│                                                    │
│  ┌──────────────────────────────────────────┐     │
│  │      API Layer (app/api/routes/)         │     │
│  │  - POST /api/research/run                │     │
│  │  - GET /api/research/status              │     │
│  └──────────────┬───────────────────────────┘     │
│                 │                                  │
│  ┌──────────────▼───────────────────────────┐     │
│  │    Research Orchestrator (app/core/)     │     │
│  │                                           │     │
│  │  Sequential Pipeline:                     │     │
│  │  1. Data Aggregator                      │     │
│  │     ↓                                     │     │
│  │  2. Research Agent (LLM)                 │     │
│  │     ↓                                     │     │
│  │  3. Valuation Agent (LLM)                │     │
│  │     ↓                                     │     │
│  │  4. Sentiment Agent (LLM)                │     │
│  │     ↓                                     │     │
│  │  5. Skeptic Agent (LLM)                  │     │
│  │     ↓                                     │     │
│  │  6. Fact Checker Agent (LLM)             │     │
│  │     ↓                                     │     │
│  │  7. Trade Scorer (Logic)                 │     │
│  └──────────────┬───────────────────────────┘     │
│                 │                                  │
│  ┌──────────────▼───────────────────────────┐     │
│  │   Data Collectors (app/data/)            │     │
│  │  - Price Collector (yfinance)            │     │
│  │  - Fundamentals Collector (yfinance)     │     │
│  │  - News Collector (Finnhub)              │     │
│  │  - Earnings Collector (Finnhub)          │     │
│  └──────────────┬───────────────────────────┘     │
│                 │                                  │
│  ┌──────────────▼───────────────────────────┐     │
│  │   LLM Service (app/services/)            │     │
│  │  - Claude 3.5 Sonnet API Client          │     │
│  │  - Structured output validation          │     │
│  │  - Retry logic (3 attempts)              │     │
│  └──────────────────────────────────────────┘     │
└───────────────────┬───────────────────────────────┘
                    │
    ┌───────────────▼─────────────┬─────────────────┐
    │                             │                 │
┌───▼────────┐          ┌─────────▼──────┐  ┌──────▼────────┐
│ PostgreSQL │          │ Anthropic API  │  │  Data APIs    │
│ (port 5432)│          │ (Claude)       │  │  - yfinance   │
│            │          │                │  │  - Finnhub    │
│ - Stocks   │          └────────────────┘  └───────────────┘
│ - Runs     │
│ - Trades   │          ┌─────────────────┐
└────────────┘          │  Redis          │
                        │  (port 6379)    │
                        │  - Caching      │
                        └─────────────────┘
```

## Component Details

### 1. API Layer (`app/api/routes/`)

**Purpose**: HTTP endpoints for triggering research and checking status

**Files**:
- `research.py`: Main research endpoints

**Key Endpoints**:
```python
POST /api/research/run
  Input: {"ticker": "AAPL"}
  Output: {
    "ticker": "AAPL",
    "status": "completed",
    "trade_score": 87,
    "decision": "buy",
    "processing_time": 45.2
  }

GET /api/research/status
  Output: System health and agent list
```

### 2. Research Orchestrator (`app/core/orchestrator.py`)

**Purpose**: Coordinates the entire analysis pipeline

**Flow**:
```python
async def run_pipeline(ticker: str):
    # Step 1: Collect data (deterministic)
    unified_data = await data_aggregator.aggregate(ticker)

    # Step 2-6: Run AI agents sequentially
    research = await research_agent.analyze(unified_data)
    valuation = await valuation_agent.analyze(unified_data, {"research": research})
    sentiment = await sentiment_agent.analyze(unified_data, {"research": research, "valuation": valuation})
    skeptic = await skeptic_agent.analyze(unified_data, {...})
    fact_check = await fact_checker_agent.analyze(unified_data, {...})

    # Step 7: Calculate final score (logic-based)
    trade_score = trade_scorer.calculate(research, valuation, sentiment, skeptic, fact_check)

    return {status, outputs, score}
```

**Error Handling**:
- Try-catch around entire pipeline
- Returns `status="failed"` with error message
- Logs all errors for debugging

### 3. Data Collectors (`app/data/collectors/`)

**Purpose**: Fetch deterministic data from external APIs

**Collectors**:

1. **Price Collector** (`price_collector.py`)
   - Source: yfinance
   - Data: 1-year daily prices, current price, % changes, 52-week high/low
   - Output: `PriceDataSchema`

2. **Fundamentals Collector** (`fundamentals_collector.py`)
   - Source: yfinance
   - Data: Market cap, P/E, revenue, EPS, margins, sector
   - Output: `FundamentalsSchema`

3. **News Collector** (`news_collector.py`)
   - Source: Finnhub API
   - Data: Last 7 days of news articles (headline, source, URL)
   - Output: `NewsDataSchema`

4. **Earnings Collector** (`earnings_collector.py`)
   - Source: Finnhub API (simplified for MVP)
   - Data: Earnings history, consensus estimates
   - Output: `EarningsDataSchema`

**Data Aggregator** (`aggregator.py`)
- Runs all collectors in parallel (`asyncio.gather`)
- Combines into single `UnifiedDataInput` JSON
- This becomes the **single source of truth** for all agents

### 4. AI Agents (`app/agents/`)

**Base Architecture** (`base_agent.py`):
```python
class BaseAgent(ABC):
    def __init__(self, llm_service):
        self.llm = llm_service

    @abstractmethod
    def get_system_prompt() -> str

    @abstractmethod
    def get_output_schema() -> type[BaseModel]

    async def analyze(unified_data, prior_outputs):
        prompt = self._build_prompt(unified_data, prior_outputs)
        return await self.llm.generate_structured(
            system_prompt=self.get_system_prompt(),
            user_prompt=prompt,
            output_schema=self.get_output_schema()
        )
```

**Agents**:

1. **Research Agent** (`research_agent.py`)
   - Prompt: `prompts/research.txt`
   - Output: Business summary, bullish drivers, bearish risks, catalysts, scores (1-10)
   - Schema: `ResearchOutput`

2. **Valuation Agent** (`valuation_agent.py`)
   - Prompt: `prompts/valuation.txt`
   - Output: Valuation state, priced-in assessment, reverse expectation, score (1-10)
   - Schema: `ValuationOutput`

3. **Sentiment Agent** (`sentiment_agent.py`)
   - Prompt: `prompts/sentiment.txt`
   - Output: Media sentiment, narrative, hype level, score (1-10, contrarian)
   - Schema: `SentimentOutput`

4. **Skeptic Agent** (`skeptic_agent.py`)
   - Prompt: `prompts/skeptic.txt`
   - Output: Challenges, failure scenarios, hidden risks, score (1-10)
   - Schema: `SkepticOutput`

5. **Fact Checker Agent** (`fact_checker_agent.py`)
   - Prompt: `prompts/fact_checker.txt`
   - Output: Claims checked, errors found, approved (bool)
   - Schema: `FactCheckOutput`
   - **VETO POWER**: If `approved=false`, trade score = 0

### 5. Trade Scorer (`app/core/trade_scorer.py`)

**Purpose**: Combine agent scores into final 0-100 rating

**Algorithm**:
```python
# Check for veto
if not fact_check.approved:
    return score=0, decision="ignore"

# Calculate base score
base_score = (
    research.outlook_score * 0.25 +      # 25% weight
    valuation.valuation_score * 0.30 +   # 30% weight
    sentiment.sentiment_score * 0.15 +   # 15% weight
    (10 - skeptic.skeptic_score) * 0.20 + # 20% weight (inverted)
    research.confidence_score * 0.10     # 10% weight
) * 10  # Scale to 0-100

# Apply penalties
if critical_errors > 0: score -= 30
if skeptic_score >= 8: score -= 20

# Determine decision
if score >= 70: decision = "buy"
elif score >= 50: decision = "watchlist"
else: decision = "ignore"

# Suggest position size
if score >= 90 and confidence >= 8: "3-5% position"
elif score >= 80 and confidence >= 7: "2-3% position"
elif score >= 70: "1-2% position"
else: "Watchlist only"
```

### 6. LLM Service (`app/services/llm_service.py`)

**Purpose**: Wrapper for Claude API with structured output

**Features**:
- Uses Claude 3.5 Sonnet (`claude-3-5-sonnet-20241022`)
- Enforces structured JSON output via Pydantic schemas
- 3 retries with exponential backoff
- Temperature = 0.0 for consistency

**Usage**:
```python
async def generate_structured(system_prompt, user_prompt, output_schema):
    # Build JSON schema from Pydantic model
    schema = output_schema.model_json_schema()

    # Add schema to prompt
    enhanced_prompt = f"{user_prompt}\n\nIMPORTANT: Respond ONLY with valid JSON matching this schema:\n{json.dumps(schema)}"

    # Call Claude API
    response = client.messages.create(
        model="claude-3-5-sonnet-20241022",
        max_tokens=4096,
        temperature=0.0,
        system=system_prompt,
        messages=[{"role": "user", "content": enhanced_prompt}]
    )

    # Parse and validate
    return output_schema.model_validate_json(response.content[0].text)
```

## Data Flow Diagram

```
User Request: POST /api/research/run {"ticker": "AAPL"}
     ↓
[API Layer] Validates request
     ↓
[Orchestrator] Starts pipeline
     ↓
[Data Aggregator] Fetches data in parallel
     ├─→ [yfinance] Get prices
     ├─→ [yfinance] Get fundamentals
     └─→ [Finnhub] Get news
     ↓
[UnifiedDataInput] Single JSON object
     ↓
[Agent 1: Research] Analyzes business → ResearchOutput
     ↓
[Agent 2: Valuation] Checks if priced in → ValuationOutput
     ↓
[Agent 3: Sentiment] Assesses hype → SentimentOutput
     ↓
[Agent 4: Skeptic] Red-teams thesis → SkepticOutput
     ↓
[Agent 5: Fact Checker] Verifies claims → FactCheckOutput (approval bool)
     ↓
[Trade Scorer] Combines scores → TradeScorerOutput (0-100, decision)
     ↓
[API Response] Returns JSON to user
```

## Database Schema (PostgreSQL)

```sql
-- Stocks table
CREATE TABLE stocks (
    id SERIAL PRIMARY KEY,
    ticker VARCHAR(10) UNIQUE NOT NULL,
    company_name VARCHAR(255),
    sector VARCHAR(100),
    industry VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Price data (time-series)
CREATE TABLE price_data (
    id SERIAL PRIMARY KEY,
    stock_id INTEGER REFERENCES stocks(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    open NUMERIC(10, 2),
    high NUMERIC(10, 2),
    low NUMERIC(10, 2),
    close NUMERIC(10, 2),
    volume BIGINT,
    UNIQUE(stock_id, date)
);

-- Research runs (JSONB for agent outputs)
CREATE TABLE research_runs (
    id SERIAL PRIMARY KEY,
    stock_id INTEGER REFERENCES stocks(id) ON DELETE CASCADE,
    run_date TIMESTAMP DEFAULT NOW(),
    unified_data JSONB NOT NULL,
    research_output JSONB,
    valuation_output JSONB,
    sentiment_output JSONB,
    skeptic_output JSONB,
    fact_check_output JSONB,
    trade_scorer_output JSONB,
    status VARCHAR(20),
    error_message TEXT,
    processing_time_seconds INTEGER
);

-- Trade candidates
CREATE TABLE trade_candidates (
    id SERIAL PRIMARY KEY,
    research_run_id INTEGER REFERENCES research_runs(id) ON DELETE CASCADE,
    stock_id INTEGER REFERENCES stocks(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    trade_score INTEGER NOT NULL,
    decision VARCHAR(20),
    position_suggestion VARCHAR(100),
    price_at_analysis NUMERIC(10, 2),
    pe_ratio NUMERIC(10, 2),
    market_cap NUMERIC(15, 2)
);

-- Paper trades
CREATE TABLE paper_trades (
    id SERIAL PRIMARY KEY,
    trade_candidate_id INTEGER REFERENCES trade_candidates(id),
    stock_id INTEGER REFERENCES stocks(id) ON DELETE CASCADE,
    entry_date TIMESTAMP NOT NULL,
    entry_price NUMERIC(10, 2) NOT NULL,
    position_size_percent NUMERIC(5, 2),
    shares INTEGER,
    exit_date TIMESTAMP,
    exit_price NUMERIC(10, 2),
    exit_reason VARCHAR(100),
    return_percent NUMERIC(10, 2),
    status VARCHAR(20)
);
```

## Key Design Decisions

### 1. Sequential Agent Pipeline

**Why**: Each agent builds on prior analysis, enabling fact-checking and red-teaming.

**Alternative considered**: Parallel agents → Rejected (fact-checker needs all outputs)

### 2. Deterministic Data Layer

**Why**: Prevents AI hallucinations by grounding all analysis in verifiable facts.

**Implementation**: All data from APIs (yfinance, Finnhub), not LLM generation.

### 3. Fact-Checker Veto Power

**Why**: Hard stop on bad analysis ensures system reliability.

**Mechanism**: `if not fact_check.approved: score = 0`

### 4. Non-LLM Trade Scorer

**Why**: Transparent, deterministic scoring reduces black-box concerns.

**Tradeoff**: Less flexible than LLM, but more explainable.

### 5. Pydantic Schemas for Everything

**Why**: Type safety, validation, automatic JSON generation.

**Benefits**: Catches errors at parse time, not runtime.

## Performance Characteristics

### Latency

- **Data Collection**: 5-10s (parallel API calls)
- **Each Agent**: 5-7s (LLM API call)
- **Total Pipeline**: 30-60s per stock

### Bottlenecks

1. **LLM API calls**: Sequential, 5-7s each
2. **yfinance**: Can be slow for price history
3. **Finnhub rate limits**: Free tier = 60 calls/min

### Optimization Opportunities

- Cache unified data (Redis)
- Batch multiple tickers
- Parallel agent calls (if fact-checker moved to end)

## Security Considerations

1. **API Keys**: Never commit to git, use `.env`
2. **Input Validation**: Ticker symbols validated before processing
3. **Rate Limiting**: Implement on FastAPI endpoints (future)
4. **SQL Injection**: SQLAlchemy ORM prevents
5. **LLM Prompt Injection**: Structured output limits risk

## Scalability

### Current Limits

- **1 ticker = 1 minute**: Can process ~60 stocks/hour
- **PostgreSQL**: Single instance, millions of rows possible
- **Redis**: In-memory, limited by RAM

### Scaling Strategy

1. **Horizontal**: Multiple backend instances behind load balancer
2. **Caching**: Redis for frequently-analyzed tickers
3. **Queue**: Celery for batch processing
4. **Database**: Read replicas for high traffic

## Monitoring & Observability

### Logs

- Structured logging (JSON)
- Log levels: INFO, WARNING, ERROR
- Location: `docker-compose logs backend`

### Metrics (Future)

- Pipeline success rate
- Average processing time per ticker
- LLM API costs
- Fact-checker veto rate

### Health Checks

- `GET /health`: Backend health
- `GET /api/research/status`: Agent status
- Docker healthchecks for postgres, redis

---

**Architecture Status**: ✅ Production-ready for MVP with clear extension points for scaling
