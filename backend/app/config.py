from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    database_url: str

    # API Keys
    anthropic_api_key: str
    finnhub_api_key: str
    alphavantage_api_key: str | None = None  # Alpha Vantage Pro for backup data source (optional)

    # Redis
    redis_url: str

    # App
    environment: str = "development"
    log_level: str = "INFO"

    # LLM
    llm_model: str = "claude-3-5-sonnet-20241022"
    llm_temperature: float = 0.0
    llm_max_tokens: int = 4096

    # Yahoo Finance Rate Limiting
    yfinance_delay_seconds: float = 1.5  # Delay between requests
    yfinance_max_retries: int = 3
    yfinance_retry_backoff: float = 2.0  # Exponential backoff multiplier

    # Alpha Vantage Rate Limiting (Pro tier: 75 req/min)
    alphavantage_delay_seconds: float = 0.8  # 75 req/min = 0.8s between calls
    alphavantage_max_retries: int = 3

    # Data Source Fallback
    enable_data_fallback: bool = True  # Enable automatic failover to Alpha Vantage
    prefer_alphavantage: bool = False  # Default to yfinance first (free)

    # Cache TTL (seconds)
    cache_ttl_price_data: int = 300  # 5 minutes
    cache_ttl_fundamentals: int = 3600  # 1 hour
    cache_ttl_stock_info: int = 3600  # 1 hour

    # Session
    yfinance_session_timeout: int = 30

    class Config:
        env_file = ".env"


settings = Settings()
