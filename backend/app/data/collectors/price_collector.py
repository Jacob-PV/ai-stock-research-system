from datetime import datetime
from app.models.schemas.data_input import PriceDataSchema, PriceDataPoint
import pandas as pd


class PriceCollector:
    """Transforms pre-fetched price data into PriceDataSchema."""

    async def collect(self, ticker: str, yfinance_data: dict) -> PriceDataSchema:
        """
        Transform yfinance data into PriceDataSchema.

        Args:
            ticker: Stock ticker symbol
            yfinance_data: Pre-fetched data from YFinanceService containing 'history' dict

        Returns:
            PriceDataSchema with current price, price changes, and daily prices
        """
        # Reconstruct DataFrame from cached data
        hist_data = yfinance_data['history']
        if not hist_data:
            raise ValueError(f"No price data found for {ticker}")

        hist = pd.DataFrame(
            hist_data['data'],
            index=pd.to_datetime(hist_data['index'])
        )

        if hist.empty:
            raise ValueError(f"No price data found for {ticker}")

        current_price = float(hist['Close'].iloc[-1])

        # Calculate price changes
        prices_1d = hist['Close'].iloc[-2:] if len(hist) >= 2 else hist['Close']
        prices_1w = hist['Close'].iloc[-6:] if len(hist) >= 6 else hist['Close']
        prices_1m = hist['Close'].iloc[-22:] if len(hist) >= 22 else hist['Close']
        prices_ytd = hist['Close'][hist.index >= datetime(datetime.now().year, 1, 1)]

        price_change_1d = ((prices_1d.iloc[-1] / prices_1d.iloc[0]) - 1) * 100 if len(prices_1d) > 1 else 0
        price_change_1w = ((prices_1w.iloc[-1] / prices_1w.iloc[0]) - 1) * 100 if len(prices_1w) > 1 else 0
        price_change_1m = ((prices_1m.iloc[-1] / prices_1m.iloc[0]) - 1) * 100 if len(prices_1m) > 1 else 0
        price_change_ytd = ((prices_ytd.iloc[-1] / prices_ytd.iloc[0]) - 1) * 100 if len(prices_ytd) > 0 else 0

        week_52_high = float(hist['Close'].iloc[-252:].max()) if len(hist) >= 252 else float(hist['Close'].max())
        week_52_low = float(hist['Close'].iloc[-252:].min()) if len(hist) >= 252 else float(hist['Close'].min())

        daily_prices = [
            PriceDataPoint(
                date=idx.strftime('%Y-%m-%d'),
                open=float(row['Open']),
                high=float(row['High']),
                low=float(row['Low']),
                close=float(row['Close']),
                volume=int(row['Volume'])
            )
            for idx, row in hist.iterrows()
        ]

        return PriceDataSchema(
            current_price=current_price,
            price_change_1d=round(price_change_1d, 2),
            price_change_1w=round(price_change_1w, 2),
            price_change_1m=round(price_change_1m, 2),
            price_change_ytd=round(price_change_ytd, 2),
            week_52_high=week_52_high,
            week_52_low=week_52_low,
            daily_prices=daily_prices
        )
