from pathlib import Path
from app.agents.base_agent import BaseAgent
from app.models.schemas.agent_outputs import ResearchOutput


class ResearchAgent(BaseAgent):
    """Research analyst agent - evaluates business fundamentals."""

    def get_system_prompt(self) -> str:
        prompt_path = Path(__file__).parent / "prompts" / "research.txt"
        return prompt_path.read_text()

    def get_output_schema(self) -> type[ResearchOutput]:
        return ResearchOutput
