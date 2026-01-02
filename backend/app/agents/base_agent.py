from abc import ABC, abstractmethod
from pydantic import BaseModel
from app.models.schemas.data_input import UnifiedDataInput
from app.services.llm_service import LLMService


class BaseAgent(ABC):
    """Abstract base class for all AI agents."""

    def __init__(self, llm_service: LLMService):
        self.llm = llm_service
        self.agent_name = self.__class__.__name__

    @abstractmethod
    def get_system_prompt(self) -> str:
        """Return agent-specific system prompt."""
        pass

    @abstractmethod
    def get_output_schema(self) -> type[BaseModel]:
        """Return Pydantic schema for structured output."""
        pass

    async def analyze(
        self,
        unified_data: UnifiedDataInput,
        prior_outputs: dict[str, BaseModel] | None = None
    ) -> BaseModel:
        """Main analysis method."""
        prompt = self._build_prompt(unified_data, prior_outputs)

        response = await self.llm.generate_structured(
            system_prompt=self.get_system_prompt(),
            user_prompt=prompt,
            output_schema=self.get_output_schema()
        )

        return response

    def _build_prompt(
        self,
        unified_data: UnifiedDataInput,
        prior_outputs: dict[str, BaseModel] | None
    ) -> str:
        """Construct user prompt from data + context."""
        data_json = unified_data.model_dump_json(indent=2)

        prompt = f"""Analyze the following stock data:

{data_json}
"""

        if prior_outputs:
            prompt += "\n\nPrior Agent Analyses:\n"
            for agent_name, output in prior_outputs.items():
                prompt += f"\n{agent_name}:\n{output.model_dump_json(indent=2)}\n"

        return prompt
