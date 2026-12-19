"""Vercel AI Gateway fallback for NEXORA AI.

On Vercel the gateway authenticates with the deployment's short-lived OIDC
token (sent on every request as ``x-vercel-oidc-token``), so no API key has to
be stored anywhere. ``AI_GATEWAY_API_KEY`` is honoured as an explicit override.
"""
import json
import os
import urllib.request

GATEWAY_ENDPOINT = "https://ai-gateway.vercel.sh/v1/chat/completions"
DEFAULT_GATEWAY_MODEL = "google/gemini-3.5-flash-lite"
_PROVIDER_PREFIX = {"gemini": "google", "openai": "openai"}


def gateway_token():
    key = os.environ.get("AI_GATEWAY_API_KEY", "").strip()
    if key:
        return key
    try:
        from flask import has_request_context, request

        if has_request_context():
            header_token = request.headers.get("x-vercel-oidc-token", "").strip()
            if header_token:
                return header_token
    except Exception:
        pass
    return os.environ.get("VERCEL_OIDC_TOKEN", "").strip()


def gateway_model(provider, model):
    model = (model or "").strip()
    if "/" in model:
        return model
    prefix = _PROVIDER_PREFIX.get((provider or "").lower())
    if prefix and model:
        return f"{prefix}/{model}"
    return DEFAULT_GATEWAY_MODEL


def gateway_chat(messages, model, max_tokens, temperature, timeout=25):
    """Call the gateway's OpenAI-compatible chat API. Returns reply text."""
    token = gateway_token()
    if not token:
        raise RuntimeError("Vercel AI Gateway credentials are unavailable.")
    payload = {"model": model, "messages": messages, "max_tokens": max_tokens, "temperature": temperature}
    req = urllib.request.Request(
        GATEWAY_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
