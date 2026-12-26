import json
import logging
import os
import random
import re

import google.generativeai as genai

log = logging.getLogger(__name__)


def load_gemini_keys():
    """Read keys from GEMINI_API_KEYS (comma-separated) or GEMINI_API_KEY. Fail fast if absent."""
    raw = os.getenv("GEMINI_API_KEYS") or os.getenv("GEMINI_API_KEY") or ""
    keys = [k.strip() for k in raw.split(",") if k.strip()]
    if not keys:
        raise RuntimeError("Missing Gemini key: set GEMINI_API_KEYS (comma-separated) or GEMINI_API_KEY.")
    return keys


class GeminiWrapper:
    def __init__(self, config_path="config/config.json"):
        with open(config_path, "r") as f:
            self.config = json.load(f)

        self.api_keys = load_gemini_keys()
        self.model_name = self.config["gemini"]["model"]

    def _configure_random_key(self):
        genai.configure(api_key=random.choice(self.api_keys))

    def _clean_response(self, text: str) -> str:
        text = re.sub(r"```(?:json)?", "", text)
        text = text.strip("` \n")

        match = re.search(r'nl_response\s*[:=]\s*["\']?(.*?)(["\'}\n]|$)', text)
        if match:
            return match.group(1).strip()

        return text.strip()

    def call(self, prompt: str) -> str:
        self._configure_random_key()
        model = genai.GenerativeModel(self.model_name)
        response = model.generate_content(prompt)

        if not response or not response.candidates:
            raise ValueError("No valid response from Gemini model.")

        return self._clean_response(response.text)
