from pathlib import Path
from app.agents.base_agent import BaseAgent
from app.models.schemas.agent_outputs import ValuationOutput


class ValuationAgent(BaseAgent):
    """Valuation specialist - determines if upside is priced in."""

    def get_system_prompt(self) -> str:
        prompt_path = Path(__file__).parent / "prompts" / "valuation.txt"
        return prompt_path.read_text()

    def get_output_schema(self) -> type[ValuationOutput]:
        return ValuationOutput
