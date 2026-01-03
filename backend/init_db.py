"""Initialize database schema"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from app.models.database import Base
from app.config import settings


async def init_db():
    """Create all database tables"""
    engine = create_async_engine(
        settings.database_url,
        echo=True
    )

    async with engine.begin() as conn:
        # Drop all tables (be careful in production!)
        # await conn.run_sync(Base.metadata.drop_all)

        # Create all tables
        await conn.run_sync(Base.metadata.create_all)

    await engine.dispose()
    print("✅ Database schema created successfully!")


if __name__ == "__main__":
    asyncio.run(init_db())
