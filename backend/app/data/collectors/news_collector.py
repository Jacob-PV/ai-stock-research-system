import finnhub
from datetime import datetime, timedelta
from app.config import settings
from app.models.schemas.data_input import NewsDataSchema, NewsArticle


class NewsCollector:
    """Collects news from Finnhub."""

    def __init__(self):
        self.client = finnhub.Client(api_key=settings.finnhub_api_key)

    async def collect(self, ticker: str, days: int = 7) -> NewsDataSchema:
        today = datetime.now()
        from_date = (today - timedelta(days=days)).strftime('%Y-%m-%d')
        to_date = today.strftime('%Y-%m-%d')

        try:
            news = self.client.company_news(ticker, _from=from_date, to=to_date)

            articles = [
                NewsArticle(
                    headline=item['headline'],
                    source=item['source'],
                    published_date=datetime.fromtimestamp(item['datetime']),
                    url=item['url'],
                    summary=item.get('summary', item['headline'])
                )
                for item in news[:20]  # Limit to 20 most recent
            ]
        except Exception as e:
            print(f"News collection failed: {e}")
            articles = []

        return NewsDataSchema(
            articles=articles,
            article_count=len(articles)
        )
