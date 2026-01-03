from fastapi import APIRouter, HTTPException, Query, Request
import logging

from app.services.hybrid_data_service import HybridDataService

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/stocks/{ticker}/history")
async def get_price_history(
    request: Request,
    ticker: str,
    period: str = Query("1y", regex="^(1d|5d|1mo|3mo|6mo|1y|2y|5y|10y|ytd|max)$")
):
    """
    Get historical price data for a stock.

    Uses centralized YFinanceService with caching and rate limiting.
    """
    try:
        # Create hybrid service
        hybrid_service = HybridDataService(
            yfinance_service=request.app.state.yfinance_service,
            alphavantage_service=request.app.state.alphavantage_service
        )
        data = await hybrid_service.get_ticker_data(ticker.upper(), period=period)

        # Transform to response format
        hist_data = data['history']
        if not hist_data:
            raise HTTPException(status_code=404, detail=f"No price data found for {ticker}")

        prices = [
            {
                "date": date,
                "open": round(hist_data['data']['Open'][i], 2),
                "high": round(hist_data['data']['High'][i], 2),
                "low": round(hist_data['data']['Low'][i], 2),
                "close": round(hist_data['data']['Close'][i], 2),
                "volume": int(hist_data['data']['Volume'][i])
            }
            for i, date in enumerate(hist_data['index'])
        ]

        return {
            "ticker": ticker.upper(),
            "period": period,
            "prices": prices
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get price history for {ticker}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/info")
async def get_stock_info(request: Request, ticker: str):
    """
    Get basic stock information.

    Uses centralized YFinanceService with caching and rate limiting.
    """
    try:
        # Create hybrid service
        hybrid_service = HybridDataService(
            yfinance_service=request.app.state.yfinance_service,
            alphavantage_service=request.app.state.alphavantage_service
        )
        info = await hybrid_service.get_stock_info(ticker.upper())

        if not info or "symbol" not in info:
            raise HTTPException(status_code=404, detail=f"Stock {ticker} not found")

        return {
            "ticker": ticker.upper(),
            "company_name": info.get("longName", ticker),
            "sector": info.get("sector"),
            "industry": info.get("industry"),
            "market_cap": info.get("marketCap"),
            "current_price": info.get("currentPrice"),
            "pe_ratio": info.get("trailingPE"),
            "dividend_yield": info.get("dividendYield"),
            "fifty_two_week_high": info.get("fiftyTwoWeekHigh"),
            "fifty_two_week_low": info.get("fiftyTwoWeekLow"),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get stock info for {ticker}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
