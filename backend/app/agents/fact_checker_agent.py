from pathlib import Path
from app.agents.base_agent import BaseAgent
from app.models.schemas.agent_outputs import FactCheckOutput


class FactCheckerAgent(BaseAgent):
    """Fact-checker agent - verifies all claims with veto power."""

    def get_system_prompt(self) -> str:
        prompt_path = Path(__file__).parent / "prompts" / "fact_checker.txt"
        return prompt_path.read_text()

    def get_output_schema(self) -> type[FactCheckOutput]:
        return FactCheckOutput
