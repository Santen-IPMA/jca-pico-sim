# Model API – connection guide (placeholder)

**Status: not connected.** The site calls a language model through one file, `js/model-api.js`. That file is a placeholder. It will be connected to the Santen-approved internal model API once DIT confirms the service (for example a model deployed in Azure AI Foundry, called through an Azure Function that holds the keys).

This folder describes what that service has to do. It contains:

- `prompts.js` – the instructions and output schemas for each step (`system()`, `userText()`, `SCHEMAS`). They do not depend on a model vendor.
- this guide – the request and response contract, the model capabilities needed, and the processing rules learned in testing.

## 1. What the service does

The browser runs the workflow and sends one request per step. The service adds the fixed instructions from `prompts.js`, calls the approved model, and returns structured JSON. The browser never sees keys or instructions.

| Step | Input from the browser | Output (schema in `prompts.js`) | Web access |
|---|---|---|---|
| `country` | asset, country code | `submit_country_scope`: standard of care, populations, PICOs with likelihood and sources, outcomes, subgroups | Yes, limited to allowed domains |
| `consolidate` | country results | `submit_consolidated_scope` | No |
| `review` | consolidated scope, country results, provenance of cited URLs | `submit_review`: issues, changes, revised scope | No |
| `gaps` | final scope | `submit_gaps` | No |
| `score` | final scope, published scope (backtests only) | `submit_score` | No |

## 2. Request and response

`POST {ENDPOINT}/run`

```json
{
  "step": "country",
  "asset": { "name": "", "inn": "", "indication": "", "mechanism": "", "evidence": "", "ta": "oncology", "rare": true, "blind": false, "cutoff": "2028-06-30" },
  "model": "balanced",
  "input": { "country": "DE" },
  "prior": null,
  "finalize": false
}
```

Finished step:

```json
{ "done": true, "result": { }, "retrieved": [ { "url": "", "title": "", "kind": "search | read", "date": "" } ], "usage": { "input": 0, "output": 0, "cache_read": 0, "searches": 0, "reads": 0, "model": "" } }
```

Search paused (long country research): return `{ "done": false, "prior": [...], "retrieved": [...], "usage": {...} }`. The browser sends `prior` back unchanged. If the model stopped without submitting, add `"finalize": true`; the browser then asks once more with `finalize: true`.

Errors: HTTP status with `{ "error": "", "detail": "" }`. Set `"stop": true` when a usage limit is reached, so the browser stops the run instead of retrying.

`retrieved` must list every page the model saw (search results and opened pages). The site uses it to check each cited URL: read, search result only, not retrieved, or background knowledge.

## 3. Model capabilities needed

1. **Structured output**: function or tool calling with a JSON schema (the `SCHEMAS` in `prompts.js`).
2. **Web search and page reading** for the `country` step, restricted to the domains in `data/config.json` (country domains + `eu_domains` + the therapeutic-area domains + `rare_domains` for orphan assets + `jca_domains` unless blind mode is on). Per call in testing: up to 4 searches and 4 page reads, each page capped at about 12,000 tokens.
3. **Tiers**: the Depth option sends `fast`, `balanced` or `thorough`.
   - `fast`: smaller model for all steps
   - `balanced`: smaller model for `country`, larger model for the other steps
   - `thorough`: larger model for all steps
   - `score`: always the larger model
4. **Output length**: allow about 24,000 output tokens for `country`, 20,000 for `consolidate`, 28,000 for `review`, 12,000 for `gaps` and `score`.

If no approved web search is available, the `country` step can instead read from a curated library of national HTA decisions and guidelines. The output schema stays the same.

## 4. Processing rules learned in testing

- **Forced tool choice**: some models refuse it. Ask for the submission in the instructions; if the model ends without it, send one follow-up message asking it to submit now.
- **Completeness check**: check the required lists in each result (for example `populations` and `picos` for `country`, the complete `revised` scope for `review`). If something is missing or the output was cut off at the length limit, send the result back once with the list of problems and ask for a complete, shorter answer.
- **Lenient parsing**: models sometimes return nested lists as JSON strings or add a stray bracket. Parse strings that start with `[` or `{`, keeping the first complete JSON value.
- **Continuation**: when a search pauses, return the model's own blocks (including any reasoning blocks) as `prior`, unchanged.

## 5. Security and operation

- Keys in Azure Key Vault or app settings, never in the site.
- Authentication with Microsoft Entra ID; allowed origin `https://santen-ipma.github.io`.
- Rate limit per user and a monthly usage cap.
- Log usage per run (tokens, searches, page reads) for cost tracking; `ModelAPI.costOf()` can turn it into a cost shown in the Compare view.
- Public information only, unless the service is approved for confidential inputs.

## 6. Shared run library (optional, also a placeholder)

`GET /runs` (list with summary metadata), `GET /runs/{id}`, `PUT /runs/{id}` (whole run JSON), `DELETE /runs/{id}`. Storage suggestion: Azure Table Storage or Blob Storage behind the same service. Set `RunStorage.configured = true` in `js/model-api.js` once it works.
