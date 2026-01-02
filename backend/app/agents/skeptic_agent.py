from pathlib import Path
from app.agents.base_agent import BaseAgent
from app.models.schemas.agent_outputs import SkepticOutput


class SkepticAgent(BaseAgent):
    """Skeptic/Red-team agent - challenges the bullish thesis."""

    def get_system_prompt(self) -> str:
        prompt_path = Path(__file__).parent / "prompts" / "skeptic.txt"
        return prompt_path.read_text()

    def get_output_schema(self) -> type[SkepticOutput]:
        return SkepticOutput
