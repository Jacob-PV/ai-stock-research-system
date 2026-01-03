from fastapi import APIRouter, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import logging

from app.models.db_session import get_db
from app.models.database import PaperTrade, Stock

router = APIRouter()
logger = logging.getLogger(__name__)


class CreatePaperTradeRequest(BaseModel):
    ticker: str
    action: str  # 'buy' or 'sell'
    shares: int
    price: float
    notes: Optional[str] = None


@router.get("/trades/paper")
async def get_paper_trades(
    status: Optional[str] = Query(None, regex="^(open|closed)$"),
    limit: int = Query(100, le=500)
):
    """
    Get paper trading history.
    """
    try:
        async for db in get_db():
            # Build query - join with Stock table
            query = (
                select(PaperTrade, Stock)
                .join(Stock, PaperTrade.stock_id == Stock.id)
                .order_by(desc(PaperTrade.entry_date))
            )

            # Apply status filter
            if status == "open":
                query = query.where(PaperTrade.exit_date.is_(None))
            elif status == "closed":
                query = query.where(PaperTrade.exit_date.isnot(None))

            # Apply limit
            query = query.limit(limit)

            # Execute query
            result = await db.execute(query)
            rows = result.all()

            # Transform to response format
            paper_trades = []
            for trade, stock in rows:
                # Calculate profit/loss
                profit_loss = None
                profit_loss_percent = None
                if trade.exit_price and trade.entry_price:
                    profit_loss = float((trade.exit_price - trade.entry_price) * trade.shares)
                    profit_loss_percent = float(trade.return_percent) if trade.return_percent else None

                paper_trades.append({
                    "id": trade.id,
                    "ticker": stock.ticker,
                    "action": "buy",  # Default action
                    "shares": trade.shares,
                    "entry_price": float(trade.entry_price),
                    "entry_date": trade.entry_date.isoformat(),
                    "exit_price": float(trade.exit_price) if trade.exit_price else None,
                    "exit_date": trade.exit_date.isoformat() if trade.exit_date else None,
                    "profit_loss": profit_loss,
                    "profit_loss_percent": profit_loss_percent,
                    "status": trade.status or ("open" if trade.exit_date is None else "closed"),
                    "notes": trade.exit_reason
                })

            return paper_trades

    except Exception as e:
        logger.error(f"Failed to get paper trades: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/trades/paper")
async def create_paper_trade(request: CreatePaperTradeRequest):
    """
    Create a new paper trade.
    """
    try:
        async for db in get_db():
            # Find or create stock
            query = select(Stock).where(Stock.ticker == request.ticker.upper())
            result = await db.execute(query)
            stock = result.scalar_one_or_none()

            if not stock:
                # Create stock if it doesn't exist
                stock = Stock(
                    ticker=request.ticker.upper(),
                    company_name=request.ticker.upper()
                )
                db.add(stock)
                await db.flush()

            # Create new paper trade
            trade = PaperTrade(
                stock_id=stock.id,
                shares=request.shares,
                entry_price=request.price,
                entry_date=datetime.utcnow(),
                status="open",
                exit_reason=request.notes
            )

            db.add(trade)
            await db.commit()
            await db.refresh(trade)

            return {
                "id": trade.id,
                "ticker": stock.ticker,
                "action": request.action,
                "shares": trade.shares,
                "entry_price": float(trade.entry_price),
                "entry_date": trade.entry_date.isoformat(),
                "exit_price": None,
                "exit_date": None,
                "profit_loss": None,
                "profit_loss_percent": None,
                "status": "open",
                "notes": request.notes
            }

    except Exception as e:
        logger.error(f"Failed to create paper trade: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/trades/performance")
async def get_performance_metrics():
    """
    Get overall performance metrics for paper trading.
    """
    try:
        async for db in get_db():
            # Get all closed trades
            query = select(PaperTrade).where(PaperTrade.exit_date.isnot(None))
            result = await db.execute(query)
            closed_trades = result.scalars().all()

            # Get open trades
            open_query = select(func.count()).select_from(PaperTrade).where(
                PaperTrade.exit_date.is_(None)
            )
            open_count = await db.scalar(open_query)

            # Calculate metrics
            total_trades = len(closed_trades)
            winning_trades = sum(1 for t in closed_trades if t.profit_loss and t.profit_loss > 0)
            losing_trades = sum(1 for t in closed_trades if t.profit_loss and t.profit_loss < 0)

            total_profit = sum(t.profit_loss for t in closed_trades if t.profit_loss) if closed_trades else 0.0
            win_rate = (winning_trades / total_trades * 100) if total_trades > 0 else 0.0

            avg_win = (
                sum(t.profit_loss for t in closed_trades if t.profit_loss and t.profit_loss > 0) / winning_trades
                if winning_trades > 0 else 0.0
            )
            avg_loss = (
                sum(t.profit_loss for t in closed_trades if t.profit_loss and t.profit_loss < 0) / losing_trades
                if losing_trades > 0 else 0.0
            )

            return {
                "total_trades": total_trades,
                "open_positions": open_count or 0,
                "winning_trades": winning_trades,
                "losing_trades": losing_trades,
                "win_rate": round(win_rate, 2),
                "total_profit_loss": round(total_profit, 2),
                "average_win": round(avg_win, 2),
                "average_loss": round(avg_loss, 2),
                "profit_factor": round(abs(avg_win / avg_loss), 2) if avg_loss != 0 else 0.0
            }

    except Exception as e:
        logger.error(f"Failed to get performance metrics: {e}")
        raise HTTPException(status_code=500, detail=str(e))
