from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    database_url: str

    # API Keys
    anthropic_api_key: str
    finnhub_api_key: str

    # Redis
    redis_url: str

    # App
    environment: str = "development"
    log_level: str = "INFO"

    # LLM
    llm_model: str = "claude-3-5-sonnet-20241022"
    llm_temperature: float = 0.0
    llm_max_tokens: int = 4096

    class Config:
        env_file = ".env"


settings = Settings()
