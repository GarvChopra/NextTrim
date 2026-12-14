# AI storyboards and campaign copy

No network access or credentials are needed to render. The browser uses local rules if the director is disabled or unavailable. To opt in, copy .env.example to .env next to server.mjs, keep FREE_ONLY=true, and supply keys only for accounts you have verified are on free plans with billing disabled. Set FREE_ACCOUNT_CONFIRMED=true and restart Node. Never commit .env. Account status cannot be established from an API key string. Recheck provider terms before each deployment. Do not use keys tied to paid projects.

PromoCut requests one combined four-scene storyboard and marketing pack from the first available service below. Errors, invalid structured output or quota exhaustion can send the same request to the next configured provider. Configure only providers approved for the material. Changes to the model IDs outside this list disable the corresponding adapter.

1. [Google AI Studio keys](https://aistudio.google.com/apikey) · [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) supports structured JSON. [Free tier pricing and data use](https://ai.google.dev/gemini-api/docs/pricing) indicate that inputs and outputs may be used for product improvement. Keep confidential material offline.
2. [Groq keys](https://console.groq.com/keys) · openai/gpt-oss-20b supports [strict structured output](https://console.groq.com/docs/structured-outputs) with [free plan limits](https://console.groq.com/docs/rate-limits). [Groq data controls](https://console.groq.com/docs/your-data) describe possible temporary retention for reliability or abuse review and optional zero data retention.
3. [OpenRouter keys](https://openrouter.ai/settings/keys) · [openrouter/free](https://openrouter.ai/docs/guides/routing/routers/free-router) filters free models by requested features. [Privacy settings and policy](https://openrouter.ai/docs/guides/privacy/data-collection) describe upstream provider processing, logging choices and safety exceptions. The selected processor can vary per request.

The endpoint accepts descriptive text, lyrics, asset labels, artist and release metadata, style and numerical audio summaries. It never reads the media uploads. Lyrics are capped at 12,000 characters. The model can select only a measured excerpt or the current editor selection. Validate all copy before publication. Remote results are cached in process memory by request hash for ten minutes or until shutdown. Stop the server to clear the cache immediately. Creative plans time out after 35 seconds per provider and quick ideas after 15 seconds. No remote connectivity tests run at startup.


## Local setup

1. Keep an existing .env file intact. If missing, create it from .env.example in the same folder as server.mjs.
2. Open .env privately in a text editor. Enter the Google key in GEMINI_API_KEY. Optionally add GROQ_API_KEY and OPENROUTER_API_KEY for failover. One configured free account is enough. Never paste any secret into the browser, chat, code or screenshots.
3. Keep GEMINI_MODEL=gemini-3.1-flash-lite, GROQ_MODEL=openai/gpt-oss-20b and OPENROUTER_MODEL=openrouter/free. These IDs were checked against the provider documentation linked above on 14 December 2026. Published free access does not guarantee quota or eligibility for a particular account or region.
4. Confirm billing is disabled before setting FREE_ACCOUNT_CONFIRMED=true. Keep FREE_ONLY=true. Restart the server with node server.mjs. On the direction screen, request AI direction only for material you may share with all configured providers.
5. A successful response identifies the provider. If no eligible service returns a valid plan, the endpoint returns HTTP 503. Check spelling, service availability, free quota and model eligibility. A local render is still possible. A saved project can contain a previous plan, so check that the direction matches any changes to the song.

## Plan and privacy

The request includes metadata and a compact summary of the music. It may include up to 64 energy samples, a section summary, and up to 12 excerpt candidates. Vocal or chorus estimates are uncertain. The service receives no audio signal, images or video. The model chooses a candidate index and explains its choice. The server resolves the index to an actual supplied start time, and rejects invalid choices. Lyric highlights must appear in the supplied text.

The plan describes visual themes, emotional progression and a sequence of four shots. Each shot specifies a supported environment, camera move, transition, font family, motion strength and color. Creative notes are descriptive text. The renderer uses bounded controls and local audio timing. The APIs produce no footage. A plan with missing fields, extra properties, unsupported controls, identical environments throughout or invalid colors is rejected. Timings and technical metadata cannot be added to the plan by the model.

Run node --test providers.test.mjs to check validation, excerpt bounds, media exclusion, quota handling and request deduplication. Tests use mock HTTP responses and synthetic keys. They verify quota handling, marketing copy caching, model restrictions and usage reporting without contacting live services.


## Quick Idea Machine and quota protection

POST /idea takes a song or film kind and a topic of 1–1,000 characters. Only the normalized topic and kind go to the provider. No uploaded files or project notes are required. It requests five unique titles, one description and a string of hashtags. POST /ai still uses the combined campaign plan. Both return HTTP 503 when no free service can supply validated content. The browser can continue with local processing.

The server uses one AI request at a time. Concurrent duplicates share the same promise. Other new requests receive HTTP 429 while that request is in progress. The cache holds up to 100 successful responses across both modes, keyed by operation and normalized input. Entries expire after ten minutes or at restart. Errors are discarded.

Each eligible provider receives at most one attempt per generation. An error moves the current request to the next eligible provider. Subsequent requests skip the failed provider for at least five seconds. Consecutive failures double that interval up to five minutes. An HTTP 429 without a usable Retry-After header imposes a minimum of one minute. Retry-After delays in either seconds or HTTP date format take precedence over shorter delays. HTTP 401, 403 and 404 impose a five-minute cooldown. A successful request resets the breaker.

GET /health uses local state and consumes no provider quota. Active means the first eligible service for a new request. Not tested means the account has no observed result in this process. Connected means a previous response passed validation. Availability indicates eligibility under the server settings and cooldown, with no live account probe. Local means all services are currently ineligible. Request and rate-limit counts are local observations since server startup. Token totals sum only values actually returned by providers and stay null until a usage field is received. These numbers cannot determine remaining credits, daily quota or usage across other instances.

On a public deployment, visitors can consume the configured accounts' shared quota. Restrict access at the hosting layer before enabling private keys for a public demo. Keep the existing free-plan guards enabled and avoid sharing unreleased material with third parties.
