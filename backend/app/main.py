from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.api.routes import research, candidates, trades, stocks
from app.core.cache_manager import CacheManager
from app.services.yfinance_service import YFinanceService
from app.services.alphavantage_service import AlphaVantageService
from app.services.hybrid_data_service import HybridDataService
from app.config import settings

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global service instances
cache_manager: CacheManager = None
yfinance_service: YFinanceService = None
alphavantage_service: AlphaVantageService = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manage application lifecycle.

    Startup: Initialize services (cache, yfinance, alphavantage)
    Shutdown: Cleanup resources
    """
    global cache_manager, yfinance_service, alphavantage_service

    # Startup
    logger.info("Initializing services...")

    cache_manager = CacheManager()
    await cache_manager.connect(settings.redis_url)

    yfinance_service = YFinanceService(cache_manager)

    # Initialize Alpha Vantage only if API key is provided
    if settings.alphavantage_api_key:
        alphavantage_service = AlphaVantageService(cache_manager)
        logger.info("Alpha Vantage service initialized")
    else:
        alphavantage_service = None
        logger.warning("Alpha Vantage API key not provided - failover disabled")

    # Make available to routes via app.state
    app.state.cache_manager = cache_manager
    app.state.yfinance_service = yfinance_service
    app.state.alphavantage_service = alphavantage_service

    logger.info("Services initialized successfully")

    yield

    # Shutdown
    logger.info("Shutting down services...")
    yfinance_service.close()
    if alphavantage_service:
        alphavantage_service.close()
    await cache_manager.close()
    logger.info("Services shut down")


app = FastAPI(
    title="AI Stock Research System",
    description="Multi-agent AI system for stock analysis",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],  # Frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(research.router, prefix="/api", tags=["research"])
app.include_router(candidates.router, prefix="/api", tags=["candidates"])
app.include_router(trades.router, prefix="/api", tags=["trades"])
app.include_router(stocks.router, prefix="/api", tags=["stocks"])


@app.get("/")
async def root():
    return {
        "message": "AI Stock Research System API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.get("/metrics")
async def metrics():
    """Get cache performance and failover metrics."""
    cache = cache_manager

    base_metrics = {
        # Cache metrics
        "cache_hits": cache.cache_hits if cache else 0,
        "cache_misses": cache.cache_misses if cache else 0,
        "cache_hit_rate": f"{cache.hit_rate:.2f}%" if cache else "0.00%",
        "redis_connected": cache.redis is not None if cache else False,
    }

    # Add failover metrics if Alpha Vantage is available
    if alphavantage_service:
        hybrid_service = HybridDataService(yfinance_service, alphavantage_service)
        base_metrics.update({
            **hybrid_service.get_metrics(),
            "backup_enabled": True
        })
    else:
        base_metrics.update({
            "backup_enabled": False,
            "primary_source": "yfinance",
            "backup_source": "none",
            "failover_count": 0,
            "failover_rate": "0.00%"
        })

    return base_metrics
