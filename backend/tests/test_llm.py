import asyncio
from types import SimpleNamespace

import httpx
import pytest
from openai import APITimeoutError

from app.core.config import settings
from app.services import llm


def test_parse_json_handles_fences_and_extra_text():
    assert llm._parse_json('```json\n{"a": 1}\n```') == {"a": 1}
    assert llm._parse_json('Sure! Here it is: {"a": 2} hope that helps') == {"a": 2}
    with pytest.raises(ValueError):
        llm._parse_json("no json here")


def test_thinking_is_split_from_the_answer():
    message = SimpleNamespace(content="<think>step 1</think>{\"ok\": true}", model_extra={})
    content, thinking = llm._split_thinking(message)
    assert content == '{"ok": true}' and thinking == "step 1"


def reply(text):
    return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(
        content=text, model_extra={}))])


class FakeCompletions:
    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.calls = []

    async def create(self, **params):
        self.calls.append(params)
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return reply(outcome)


def fake_client(monkeypatch, outcomes):
    completions = FakeCompletions(outcomes)
    client = SimpleNamespace(chat=SimpleNamespace(completions=completions))
    monkeypatch.setattr(llm, "_client", lambda: client)
    return completions


def test_answer_length_is_capped(monkeypatch):
    calls = fake_client(monkeypatch, ['{"summary": "ok"}'])
    result = asyncio.run(llm.generate("system", "user"))
    assert result["data"] == {"summary": "ok"}
    assert calls.calls[0]["max_tokens"] == settings.llm_max_tokens
    assert calls.calls[0]["response_format"] == {"type": "json_object"}


def test_broken_json_is_retried_once(monkeypatch):
    calls = fake_client(monkeypatch, ["not json", '{"fixed": true}'])
    assert asyncio.run(llm.generate("s", "u"))["data"] == {"fixed": True}
    assert len(calls.calls) == 2


def test_timeout_becomes_a_clear_error(monkeypatch):
    request = httpx.Request("POST", "http://localhost:11434/v1/chat/completions")
    fake_client(monkeypatch, [APITimeoutError(request=request)])
    with pytest.raises(llm.LLMError, match="took longer than"):
        asyncio.run(llm.generate("s", "u"))


def test_local_model_is_never_retried_by_the_client():
    assert llm._client().max_retries == 0
