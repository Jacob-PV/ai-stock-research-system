from pathlib import Path
from app.agents.base_agent import BaseAgent
from app.models.schemas.agent_outputs import SentimentOutput


class SentimentAgent(BaseAgent):
    """Sentiment analyst - assesses market narrative and hype."""

    def get_system_prompt(self) -> str:
        prompt_path = Path(__file__).parent / "prompts" / "sentiment.txt"
        return prompt_path.read_text()

    def get_output_schema(self) -> type[SentimentOutput]:
        return SentimentOutput
