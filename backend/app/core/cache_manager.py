"""Redis cache manager for yfinance data"""
import json
import redis.asyncio as redis
from typing import Optional, Any
from datetime import timedelta
import logging

logger = logging.getLogger(__name__)


class CacheManager:
    """
    Redis cache manager for yfinance data.

    Provides async Redis operations with JSON serialization,
    graceful error handling, and TTL support.
    """

    def __init__(self):
        self.redis: Optional[redis.Redis] = None
        self.cache_hits = 0
        self.cache_misses = 0

    async def connect(self, redis_url: str):
        """
        Initialize Redis connection.

        Args:
            redis_url: Redis connection URL (e.g., redis://localhost:6379/0)
        """
        try:
            self.redis = await redis.from_url(
                redis_url,
                encoding="utf-8",
                decode_responses=True
            )
            # Test connection
            await self.redis.ping()
            logger.info(f"Redis connected successfully: {redis_url}")
        except Exception as e:
            logger.error(f"Redis connection failed: {e}")
            self.redis = None
            logger.warning("Cache disabled - will fetch data without caching")

    async def get(self, key: str) -> Optional[dict]:
        """
        Get cached data.

        Args:
            key: Cache key

        Returns:
            Cached dict if found, None otherwise
        """
        if not self.redis:
            logger.warning("Redis unavailable, cache disabled")
            return None

        try:
            data = await self.redis.get(key)
            if data:
                self.cache_hits += 1
                logger.debug(f"Cache GET: {key} - HIT")
                return json.loads(data)
            else:
                self.cache_misses += 1
                logger.debug(f"Cache GET: {key} - MISS")
                return None
        except Exception as e:
            logger.error(f"Redis GET error for key {key}: {e}")
            return None  # Fail gracefully

    async def set(self, key: str, value: dict, ttl: int):
        """
        Set cached data with TTL.

        Args:
            key: Cache key
            value: Dict to cache (will be JSON serialized)
            ttl: Time-to-live in seconds
        """
        if not self.redis:
            return

        try:
            await self.redis.setex(
                key,
                timedelta(seconds=ttl),
                json.dumps(value, default=str)  # default=str handles datetime, Decimal
            )
            logger.debug(f"Cache SET: {key} (TTL={ttl}s)")
        except Exception as e:
            logger.error(f"Redis SET error for key {key}: {e}")

    async def delete(self, pattern: str):
        """
        Delete keys matching pattern.

        Args:
            pattern: Key pattern (e.g., 'yfinance:*')
        """
        if not self.redis:
            return

        try:
            keys = await self.redis.keys(pattern)
            if keys:
                await self.redis.delete(*keys)
                logger.info(f"Deleted {len(keys)} keys matching pattern: {pattern}")
        except Exception as e:
            logger.error(f"Redis DELETE error for pattern {pattern}: {e}")

    async def close(self):
        """Close Redis connection."""
        if self.redis:
            await self.redis.close()
            logger.info("Redis connection closed")

    @property
    def hit_rate(self) -> float:
        """Calculate cache hit rate percentage."""
        total = self.cache_hits + self.cache_misses
        return (self.cache_hits / total * 100) if total > 0 else 0.0
