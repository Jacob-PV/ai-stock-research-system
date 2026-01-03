from app.models.schemas.data_input import FundamentalsSchema


class FundamentalsCollector:
    """Transforms pre-fetched fundamental data into FundamentalsSchema."""

    async def collect(self, ticker: str, yfinance_data: dict) -> FundamentalsSchema:
        """
        Transform yfinance info into FundamentalsSchema.

        Args:
            ticker: Stock ticker symbol
            yfinance_data: Pre-fetched data from YFinanceService containing 'info' dict

        Returns:
            FundamentalsSchema with all fundamental metrics
        """
        info = yfinance_data['info']

        # Sector average P/E (hardcoded for MVP, should be dynamic in production)
        sector_pes = {
            'Technology': 25.0,
            'Financial Services': 12.0,
            'Healthcare': 20.0,
            'Consumer Cyclical': 18.0,
            'Industrials': 16.0,
            'Energy': 10.0,
        }
        sector_avg_pe = sector_pes.get(info.get('sector'), 18.0)

        return FundamentalsSchema(
            market_cap=info.get('marketCap', 0),
            pe_ratio=info.get('trailingPE'),
            forward_pe=info.get('forwardPE'),
            peg_ratio=info.get('pegRatio'),
            price_to_book=info.get('priceToBook'),
            price_to_sales=info.get('priceToSalesTrailing12Months'),
            revenue_ttm=info.get('totalRevenue', 0),
            revenue_growth_yoy=info.get('revenueGrowth', 0) * 100 if info.get('revenueGrowth') else 0,
            earnings_per_share=info.get('trailingEps', 0),
            profit_margin=info.get('profitMargins', 0) * 100 if info.get('profitMargins') else 0,
            sector=info.get('sector', 'Unknown'),
            industry=info.get('industry', 'Unknown'),
            sector_avg_pe=sector_avg_pe
        )
