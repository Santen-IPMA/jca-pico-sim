# JCA PICO Simulator

Simulates the PICO scope of an EU joint clinical assessment (Regulation (EU) 2021/2282) before it is written: one research step per Member State, then consolidation, critical review, evidence-gap assessment and, for published JCAs, a blind backtest against the real scope.

**Site:** https://santen-ipma.github.io/jca-pico-sim/

> **Status – model connection pending.**
> All parts of the tool are in place except the language model. Every model call goes through one placeholder file, `js/model-api.js`, which will be connected to the **Santen-approved internal model API** (to be confirmed with DIT). Until then the Run buttons are disabled and the site shows "Model connection pending". See [`model-api/README.md`](model-api/README.md) for what the connection needs.

## What works now and after connection

| | Now | After the model API is connected |
|---|---|---|
| Enter an asset, choose countries and depth | Yes | Yes |
| Fictional demo asset and five backtest presets | Yes | Yes |
| Method page | Yes | Yes |
| Open, compare and export runs imported as JSON | Yes | Yes |
| Run a simulation or all backtests | No (placeholder) | Yes |
| Shared run library across browsers | No (placeholder) | Yes, if the storage service is connected |

## Workflow

1. **Country research** – for each selected Member State, the model searches and reads that country's HTA, pricing and guideline sites first, plus EMA, trial registries and European guideline societies (`data/config.json`), and opens at least two national documents.
2. **Country PICO** – standard of care with reimbursement status, populations, comparators with a likelihood, outcomes and subgroups, each with its source.
3. **Consolidation** – merges the requests as in assessment scoping and records which countries asked for each item.
4. **Critical review** – lowers the likelihood of weak requests, merges near-duplicates, restores missing full populations, flags unsourced or late claims.
5. **Evidence gaps** – per PICO: evidence available, comparison method, feasibility, risks, data needed.
6. **Scoring** (backtests only) – the final scope is compared with the published scope.

Every cited URL is checked against the pages actually retrieved in the run (read, search result only, not retrieved, background knowledge). Sources dated after the cut-off and pages naming the medicine in blind runs are flagged.

## Run and publish

No build step and no dependencies. Open `index.html` through any static web server, or publish it with GitHub Pages: repository Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.

## Files

| Path | Content |
|---|---|
| `index.html` | The site (markup, styles, workflow, results, comparison) |
| `js/model-api.js` | **Placeholder** for the model API and the shared run library |
| `model-api/` | Connection guide, prompts and output schemas for the model service |
| `data/config.json` | Member States, allowed official domains, therapeutic areas |
| `data/presets.json` | Fictional demo asset and five backtests with sealed published scopes |
| `scripts/make_presets.py` | Rebuilds `presets.json` from JCA Atlas data |
| `cases/` | Runs published with the site (`index.json` lists the files) |
| `fonts/` | Local web fonts (SIL Open Font License) |

The site is fully static: no external fonts, scripts or services are loaded until the model API is connected.

## Backtests

Tovorafenib, lurbinectedin, tarlatamab, onasemnogene abeparvovec (intrathecal) and camizestrant. Inputs are the claimed indication and the pivotal trials only. The published scope (from [JCA Atlas](https://santen-ipma.github.io/jca-atlas/)) is sealed in `data/presets.json` and used only in the scoring step. Changing any preset input turns scoring off for that run.

## Lessons from prototype testing (Nov 2026)

- Published scopes keep a population for the full claimed indication and add subpopulations along the licences of the comparators.
- PICOs multiply inside a population (several individualised-treatment sets plus single comparators), but real consolidation merges near-identical requests; at most two individualised sets per population.
- Off-label standard of care is requested in rare and paediatric diseases.
- Covering more Member States raised comparator recall (38% with 8 countries to 57% with 27).
- Research tends to rely on search snippets; each country must open national documents.
- Blind runs can leak through search snippets; product-name searches are not allowed and possible leaks are flagged.
- Long structured answers can be cut off; results are checked for completeness and repaired once.

## Limits

- A simulation is an aid to evidence planning, not a forecast of the scope.
- Public information only.
- The list of official domains was assembled by hand; add domains in `data/config.json` where agencies publish elsewhere.
- Scoring is done by the model; check the side-by-side view before quoting a number.

## Sources and licence

Public sources only. Published scopes are extracted from JCA reports © European Union, reused under Commission Decision 2011/833/EU. Code MIT (`LICENSE`); fonts SIL Open Font License (`fonts/`). Not affiliated with or endorsed by the European Commission, the HTA Coordination Group, EMA or any national agency.
