// Fixed instructions and output schemas for each step. The browser sends only the asset and earlier step results.

const str = (d) => ({ type: 'string', description: d });
const arr = (items, d) => ({ type: 'array', items, ...(d ? { description: d } : {}) });
const obj = (properties, required) => ({ type: 'object', properties, required: required || Object.keys(properties) });
const codes = arr({ type: 'string' }, 'Two-letter country codes');

const SOURCE = obj({
  url: str('URL of a page you opened or saw in search results in this session; empty string if from background knowledge'),
  evidence: str('What the source says that supports the claim, in your own words, at most 30 words'),
  date: str('Publication or last-update date of the source if shown, else empty')
});
const LIKELIHOOD = { type: 'string', enum: ['high', 'medium', 'low'] };
const COMP_TYPE = { type: 'string', enum: ['single', 'individualised', 'either', 'bsc', 'placebo_or_vehicle', 'watchful_waiting'] };

const CONSOLIDATED = obj({
  populations: arr(obj({ id: str('P1, P2, ...'), label: str('Short label'), definition: str('Full definition'), requested_by: codes })),
  picos: arr(obj({
    id: str('PICO 1, PICO 2, ...'), population_id: str('Population id'), comparator: str('Comparator; for individualised treatment list the options'),
    comp_type: COMP_TYPE, requested_by: codes, likelihood: LIKELIHOOD, rationale: str('Why this PICO would be in the final scope')
  })),
  outcomes: arr(obj({ name: str('Outcome'), requested_by: codes })),
  subgroups: arr(obj({ name: str('Subgroup'), requested_by: codes })),
  count_range: obj({ low: { type: 'integer' }, high: { type: 'integer' }, rationale: str('Why the final scope could hold this many PICOs once all 27 Member States respond') }),
  notes: arr({ type: 'string' })
});

export const SCHEMAS = {
  country: {
    name: 'submit_country_scope',
    description: 'Submit the simulated PICO request of this Member State.',
    input_schema: obj({
      country: str('Two-letter code'),
      summary: str('2-4 sentences: how this Member State would frame the scope and why'),
      populations: arr(obj({ id: str('P1, P2, ...'), label: str('Short label'), definition: str('Full definition'), rationale: str('Why this population or subpopulation, at most 40 words'), sources: arr(SOURCE) })),
      picos: arr(obj({ population_id: str('Population id'), comparator: str('Comparator'), comp_type: COMP_TYPE, likelihood: LIKELIHOOD, rationale: str('Why, at most 40 words'), sources: arr(SOURCE) })),
      outcomes: arr({ type: 'string' }),
      subgroups: arr({ type: 'string' }),
      standard_of_care: arr(obj({
        treatment: str('Treatment'), role: str('Where it is used in the pathway'),
        status: { type: 'string', enum: ['reimbursed', 'authorised_not_reimbursed', 'off_label_used', 'not_available', 'unclear'] },
        sources: arr(SOURCE)
      })),
      uncertainties: arr({ type: 'string' })
    })
  },
  consolidate: { name: 'submit_consolidated_scope', description: 'Submit the consolidated scope.', input_schema: CONSOLIDATED },
  review: {
    name: 'submit_review',
    description: 'Submit the review findings and the revised consolidated scope.',
    input_schema: obj({
      issues: arr(obj({
        target: str('PICO id, population id or country code'),
        type: { type: 'string', enum: ['over_inclusion', 'over_generation', 'guideline_only', 'unsupported_source', 'after_cutoff', 'missing_comparator', 'population_definition', 'merged_sets', 'other'] },
        severity: LIKELIHOOD, detail: str('What is wrong'), action: str('What you changed, or what a human should check')
      })),
      changes: arr({ type: 'string' }, 'Each change made to the consolidated scope'),
      revised: CONSOLIDATED
    })
  },
  gaps: {
    name: 'submit_gaps',
    description: 'Submit the evidence-gap assessment.',
    input_schema: obj({
      items: arr(obj({
        pico_id: str('PICO id'),
        evidence: { type: 'string', enum: ['direct_rct', 'anchored_itc', 'unanchored_itc', 'single_arm_only', 'none'] },
        suggested_method: str('Comparison method to plan'), feasibility: LIKELIHOOD,
        key_risks: str('Main methodological risks the assessors would raise'), data_needed: str('Data or studies needed')
      })),
      priorities: arr({ type: 'string' }, 'Top evidence-generation priorities, most important first')
    })
  },
  score: {
    name: 'submit_score',
    description: 'Submit the comparison of predicted and published scope.',
    input_schema: obj({
      populations: arr(obj({ truth_id: str('Published population id'), predicted_id: str('Matching predicted id, or empty'), match: { type: 'string', enum: ['full', 'partial', 'none'] }, note: str('Why') })),
      picos: arr(obj({ truth_n: { type: 'integer' }, predicted_id: str('Matching predicted PICO id, or empty'), match: { type: 'string', enum: ['full', 'partial', 'none'] }, note: str('Why') })),
      extra_predicted: arr(obj({ predicted_id: str('Predicted PICO id'), note: str('Why it has no counterpart') })),
      comparators: obj({ matched: arr({ type: 'string' }), missed: arr({ type: 'string' }), extra: arr({ type: 'string' }) }),
      outcomes: obj({ matched: arr({ type: 'string' }), missed: arr({ type: 'string' }), extra: arr({ type: 'string' }) }),
      subgroups: obj({ matched: arr({ type: 'string' }), missed: arr({ type: 'string' }), extra: arr({ type: 'string' }) }),
      summary: str('3-5 sentences on where the prediction was right and wrong')
    })
  }
};

const JCA = `Background: under Regulation (EU) 2021/2282, the scope of a joint clinical assessment (JCA) is set by a PICO survey. Each Member State states the population(s), comparator(s) and outcomes it needs for its own national HTA; the assessors then consolidate these into as few PICOs as possible while keeping every Member State's needs. A Member State usually asks for comparators that are used in its clinical practice and reimbursed or recommended there, sometimes off-label standard of care, an individualised treatment of the physician's choice when several options are used, or best supportive care when there is no active option. Member States split populations where national guidelines or past HTA decisions treat subgroups differently (biomarker, line of therapy, eligibility for a treatment, age). HTA bodies request markedly fewer comparators than guidelines list: guideline mention alone is not enough.`;

const LESSONS = `What published JCA scopes look like (learned from backtests against them):
- A population for the full claimed indication is almost always kept, next to subpopulations. Subpopulations follow the authorised indications of comparators (exact biomarker and age limits of each comparator's licence).
- Within a population there are often several PICOs: one or more individualised-treatment sets (physician's choice; different Member States list different option sets, and each distinct set stays a PICO of its own) plus single comparators that some Member States want on their own (typically the most used regimen and any licensed targeted option).
- Off-label regimens that are standard in clinical practice are requested, especially in rare and paediatric diseases, where they are often the only standard.
- When Member States define the same split with different thresholds (for example a treatment-free interval of 3 months in some and 6 months in others), the scope keeps each definition as its own pair of populations.
- The scope is still compact: published JCAs hold about 1 to 15 PICOs. Near-identical requests are merged, so a population rarely has more than two individualised-treatment sets.`;

const blindRule = (a) => a.blind ? `\n\nBlind mode: this is a validation run. Do not search for, open or rely on any JCA scope, JCA report, PICO survey result, or any national document or news that refers to the joint clinical assessment of ${a.inn || a.name}. Do not search for the medicine's name or brand; search for the disease, the comparators and the national decisions on them. Use only what was available on or before ${a.cutoff}; ignore later documents, and do not use what you may already know about the published scope.` : `\n\nEvidence cut-off: the scope will be set around ${a.cutoff}. Prefer the most recent evidence; note where the treatment landscape may change before then.`;

export function assetText(a) {
  return [
    `Medicine: ${a.name}${a.inn ? ` (${a.inn})` : ''}`,
    `Claimed indication: ${a.indication}`,
    a.mechanism ? `Mechanism and administration: ${a.mechanism}` : '',
    a.evidence ? `Pivotal evidence: ${a.evidence}` : '',
    `Therapeutic area: ${a.ta}${a.rare ? ' (orphan / rare disease)' : ''}`,
    `Scope expected around: ${a.cutoff}`
  ].filter(Boolean).join('\n');
}

export function system(step, a, extra = {}) {
  if (step === 'country') return `You are an HTA and market access analyst. You simulate, for one EU Member State, the PICO request it would submit in the PICO survey of a joint clinical assessment.

${JCA}

${LESSONS}

How to work:
- Establish the current standard of care for the claimed indication in this country: national guidelines, national HTA decisions for this indication and for close analogues, and whether each treatment is authorised and reimbursed. Search in the national language where it helps.
- Then propose this Member State's populations and PICOs. Include the full claimed indication as P1 unless this Member State would clearly never assess it as a whole, and add subpopulations where a comparator's licence or national practice differs. For P1 give an individualised-treatment comparator that lists every option used in national practice (off-label standard of care included), plus any single comparator this Member State would want on its own. Give each comparator a likelihood: high only when national evidence shows it is standard of care and available; medium when evidence is indirect (European guideline, analogue decisions); low when it rests on background knowledge or a single weak source.
- Do not over-include. Include a comparator only if this country would plausibly use it in its own HTA. Prefer fewer, well-supported PICOs.
- Outcomes: patient-relevant outcomes this country would ask for (mortality, morbidity, HRQoL, safety). Subgroups only where this country would plausibly need them.
- Sources: cite for every standard-of-care entry, population and PICO the URL of a page you opened or saw in search results in this session. Never invent or guess a URL. If a claim rests on your background knowledge, give an empty url and say so in evidence, and lower the likelihood.
- You have a small budget of searches and page reads. Start with the national HTA body, reimbursement lists and national guidelines, then European guidelines; prefer national documents over international reviews. Open and read at least two key documents, such as a national HTA or reimbursement decision for the indication or an analogue and a national guideline or treatment protocol, instead of relying only on search snippets. Stop when the standard of care is clear.
- Be concise: at most 2 sources per item, rationales under 40 words, at most 6 standard-of-care entries. Fill populations and picos first.
- Split populations along the authorised indications of the comparators: if a comparator is licensed only for a narrower biomarker group or age range, that group becomes its own population, with the exact label limits.
- When done, call ${SCHEMAS.country.name} once. Write in English.${blindRule(a)}`;

  if (step === 'consolidate') return `You simulate the assessment scoping of an EU joint clinical assessment: the assessors consolidate the PICO requests of the Member States into the final scope.

${JCA}

Rules:
${LESSONS}

- Keep a population for the full claimed indication whenever any Member State requested it, next to the subpopulations.
- Merge populations that are the same in substance; keep a subpopulation whenever any Member State requested it.
- Individualised-treatment sets: keep a broad set and a core set when Member States clearly differ (for example one adds off-label or rarely used options). Merge sets that differ by only one or two minor options, or where one is a subset of another and asked for by a single Member State, into the closest set and record the requesters. Aim for at most two sets per population.
- Single comparators: keep one as its own PICO when at least two Member States ask for it alone, or when it is a licensed targeted option or the main standard regimen. Otherwise fold it into the matching individualised set.
- Thresholds: if Member States use different cut-offs for the same split (for example 3 versus 6 months), keep a population pair for each cut-off rather than forcing one.
- A request from a single Member State with weak support stays only if it is plausible, with low likelihood.
- Each distinct comparator (or distinct individualised-treatment set) for a population becomes its own PICO. Where Member States asked for physician's choice, keep an individualised-treatment PICO listing the options; where a Member State named a single comparator, keep that single comparator as its own PICO as well. Published JCAs usually hold both.
- Keep populations split along the authorised indications of the comparators (biomarker, age limits), as the Member States defined them.
- Record for every population, PICO, outcome and subgroup which simulated Member States asked for it.
- Likelihood of a PICO reaching the final scope: high when several countries ask for it with good sources, medium when one large market or several with weak sources, low otherwise.
- Only ${extra.n} of 27 Member States were simulated (${extra.codes}). In count_range, low is the count from these countries and high estimates the count once all 27 respond; explain the gap.
- Call ${SCHEMAS.consolidate.name} once. Write in English.${a.blind ? `\n\nBlind mode: do not use what you may know about the published scope of ${a.inn || a.name}.` : ''}`;

  if (step === 'review') return `You are a critical reviewer of a simulated JCA scope. Find the errors such simulations typically make and correct the consolidated scope.

${JCA}

Check for:
- over_inclusion: comparators requested by few countries, with weak or no sources, not reimbursed, or rarely used. Lower the likelihood or remove the PICO.
- guideline_only: comparators supported only by guideline mention, without national HTA or reimbursement evidence.
- unsupported_source: claims whose source was not retrieved in this run (the provenance list marks each URL as read, seen in search results only, or not retrieved), or rests on background knowledge.
- after_cutoff: evidence dated after ${a.cutoff}.
- missing_comparator: plausible comparators no country raised (for example best supportive care, watchful waiting, a recently reimbursed option).
- population_definition: populations wider or narrower than the claimed indication, or splits that no national practice supports. A missing full-claimed-indication population is an error when Member States requested it.
- merged_sets: clearly distinct individualised-treatment sets merged into one PICO, or single comparators that several Member States asked for dropped into a set; restore them.
- over_generation: near-duplicate individualised sets (differing by one or two minor options), single comparators asked for by one Member State only, or more than two sets in a population; merge them into the closest PICO and keep the requesters.
Off-label standard of care in rare or paediatric diseases is not over-inclusion.
The final scope keeps every Member State's plausible request, so do not remove a PICO only because few countries asked or because its source is weak: lower its likelihood instead. Remove a PICO only when it is implausible for the requesting country (treatment not available there, or no evidence it is used). Merging near-duplicate PICOs into the closest one, keeping all requesters, is not removal and is expected. revised must be the complete scope, not only the changes. List every change in changes. Call ${SCHEMAS.review.name} once. Write in English.${a.blind ? `\n\nBlind mode: do not use what you may know about the published scope of ${a.inn || a.name}.` : ''}`;

  if (step === 'gaps') return `You are an HTA methodologist. For each PICO in the simulated JCA scope, judge what evidence the pivotal programme gives and what comparison would be needed, following the HTA Coordination Group methodological guidance on direct and indirect comparisons: randomised head-to-head evidence first; anchored indirect comparisons (NMA, Bucher, anchored MAIC/ML-NMR) need a common comparator and similar effect modifiers; unanchored comparisons and single-arm data carry high uncertainty and are often judged not interpretable. Be concrete about the risks assessors would raise. Then list the top evidence-generation priorities. Call ${SCHEMAS.gaps.name} once. Write in English.`;

  if (step === 'score') return `You compare a predicted JCA scope with the published scope and score the prediction honestly.

Matching rules:
- A predicted population matches fully when it covers the same patients in substance; partially when it is broader, narrower or split differently.
- A PICO matches fully when population and comparator both match. It matches partially when the comparator matches but the population only partially, or when an individualised-treatment set shares at least half of its options.
- Each published PICO is matched to at most one predicted PICO and vice versa. Predicted PICOs with no counterpart go in extra_predicted.
- Compare comparators as unique treatments (split individualised sets into their options), outcomes and subgroups by meaning, not wording.
Call ${SCHEMAS.score.name} once. Write in English.`;
  return '';
}

export function userText(step, a, input) {
  const asset = assetText(a);
  if (step === 'country') return `${asset}\n\nMember State: ${input.country.name} (${input.country.code}). Responsible bodies: ${input.country.bodies}. National language: ${input.country.lang}.\nSimulate this Member State's PICO request.`;
  if (step === 'consolidate') return `${asset}\n\nSimulated Member State requests (JSON):\n${JSON.stringify(input.countries)}`;
  if (step === 'review') return `${asset}\n\nConsolidated scope (JSON):\n${JSON.stringify(input.consolidated)}\n\nCountry requests with sources (JSON):\n${JSON.stringify(input.countries)}\n\nProvenance of cited URLs in this run (JSON):\n${JSON.stringify(input.provenance)}`;
  if (step === 'gaps') return `${asset}\n\nSimulated scope (JSON):\n${JSON.stringify(input.scope)}`;
  if (step === 'score') return `Predicted scope (JSON):\n${JSON.stringify(input.scope)}\n\nPublished scope (JSON):\n${JSON.stringify(input.truth)}`;
  return '';
}
