import json
import logging
import os

from groq import Groq

log = logging.getLogger(__name__)


class GroqWrapper:
    def __init__(self, config_path="Config/Config.json"):
        with open(config_path, "r") as f:
            self.config = json.load(f)

        self.api_key = os.getenv("GROQ_API_KEY", "").strip()
        if not self.api_key:
            raise RuntimeError("Missing GROQ_API_KEY environment variable.")
        self.model_name = self.config["groq"]["model"]

        self.client = Groq(api_key=self.api_key)

    def call(self, prompt: str) -> str:
        try:
            completion = self.client.chat.completions.create(
                model=self.model_name,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
            )

            if not completion or not completion.choices:
                raise ValueError("No valid response from Groq model.")

            return completion.choices[0].message.content

        except Exception:
            log.exception("Groq call failed")
            return None
