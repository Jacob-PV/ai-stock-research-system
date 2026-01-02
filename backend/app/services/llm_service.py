import anthropic
from pydantic import BaseModel
from typing import Type
from app.config import settings
import json


class LLMService:
    """Wrapper for Claude API calls."""

    def __init__(self):
        self.client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        self.model = settings.llm_model

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        output_schema: Type[BaseModel],
        max_retries: int = 3
    ) -> BaseModel:
        """Generate structured output using Claude."""
        schema = output_schema.model_json_schema()

        for attempt in range(max_retries):
            try:
                enhanced_prompt = f"""{user_prompt}

IMPORTANT: Respond ONLY with valid JSON matching this schema:

{json.dumps(schema, indent=2)}

Do not include any explanation outside the JSON object."""

                response = self.client.messages.create(
                    model=self.model,
                    max_tokens=settings.llm_max_tokens,
                    temperature=settings.llm_temperature,
                    system=system_prompt,
                    messages=[
                        {"role": "user", "content": enhanced_prompt}
                    ]
                )

                content = response.content[0].text

                # Parse and validate
                parsed = output_schema.model_validate_json(content)
                return parsed

            except Exception as e:
                if attempt == max_retries - 1:
                    raise
                continue
