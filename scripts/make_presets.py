# Builds data/presets.json: the fictional demo asset plus one backtest per published JCA.
# Ground truth comes from JCA Atlas (data/jca_core.json, data/access.json). Usage: python3 scripts/make_presets.py ../jca-atlas
import json, sys
from pathlib import Path

atlas = Path(sys.argv[1] if len(sys.argv) > 1 else '../jca-atlas')
core = json.load(open(atlas / 'data/jca_core.json'))
access = {a['jca']: a for a in json.load(open(atlas / 'data/access.json'))['items']}

# pre-scope inputs only: what a developer knows before the scope (no JCA content)
ASSETS = {
    'JCA-MP-2024-06': dict(ta='oncology', rare=True, mechanism='Oral, brain-penetrant type II pan-RAF inhibitor, once weekly.',
        evidence='FIREFLY-1: phase 2, open-label, single-arm trial in patients aged 6 months to 25 years with relapsed or progressive paediatric low-grade glioma harbouring an activating RAF alteration after at least one prior systemic therapy. Primary endpoint objective response rate (RANO-HGG, independent review); secondary endpoints include response by RAPNO, duration of response, progression-free survival and safety. No randomised comparator.'),
    'JCA-MP-2024-16': dict(ta='oncology', rare=True, mechanism='Alkylating agent that inhibits oncogenic transcription, given with atezolizumab (anti-PD-L1).',
        evidence='IMforte: phase 3, open-label, randomised trial in adults with extensive-stage SCLC without progression after four cycles of induction with atezolizumab, carboplatin and etoposide. Lurbinectedin + atezolizumab vs atezolizumab alone as maintenance. Co-primary endpoints progression-free survival (independent review) and overall survival.'),
    'JCA-MP-2024-17': dict(ta='oncology', rare=False, mechanism='Bispecific T-cell engager targeting DLL3 and CD3, intravenous.',
        evidence="DeLLphi-304: phase 3, open-label, randomised trial in adults with SCLC progressing on or after first-line platinum-based chemotherapy (with or without a PD-(L)1 inhibitor). Tarlatamab vs investigator's choice of topotecan, lurbinectedin or amrubicin. Primary endpoint overall survival; secondary endpoints include progression-free survival, response, patient-reported outcomes and safety."),
    'JCA-MP-2024-12': dict(ta='neurology', rare=True, mechanism='AAV9 gene therapy delivering SMN1, single intrathecal dose.',
        evidence='STEER: phase 3, randomised, sham-controlled trial in treatment-naive patients aged 2 to under 18 years with SMA type 2 who can sit but have never walked independently; primary endpoint change in HFMSE. STRENGTH: phase 3b, open-label, single-arm study in patients aged 2 to under 18 years who stopped nusinersen or risdiplam.'),
    'JCA-MP-2024-14': dict(ta='oncology', rare=False, mechanism='Oral selective oestrogen receptor degrader (SERD), combined with a CDK4/6 inhibitor.',
        evidence='SERENA-6: phase 3, double-blind, randomised trial in patients with HR+/HER2- advanced breast cancer on first-line aromatase inhibitor + CDK4/6 inhibitor, with an ESR1 mutation detected by serial ctDNA testing before disease progression. Switch to camizestrant + the same CDK4/6 inhibitor vs continued aromatase inhibitor + CDK4/6 inhibitor. Primary endpoint progression-free survival.'),
}

presets = [{
    'id': 'demo-nk',
    'kind': 'demo',
    'label': 'Fictional eye asset',
    'note': 'Fictional asset for demonstration. No real product, company or trial.',
    'asset': {
        'name': 'Corvelin (fictional)',
        'inn': 'lumicortide (fictional)',
        'ta': 'ophthalmology',
        'rare': True,
        'indication': 'Treatment of moderate (stage 2) or severe (stage 3) neurotrophic keratitis in adults.',
        'mechanism': 'Topical nerve growth factor mimetic peptide, eye drops four times daily for 8 weeks.',
        'evidence': 'Two phase 3, double-masked, randomised trials vs vehicle (8 weeks of treatment). Primary endpoint complete corneal healing on fluorescein staining at week 8; secondary endpoints corneal sensitivity, best-corrected visual acuity, time to healing, recurrence up to week 48 and safety. No active comparator.',
        'cutoff': '2028-06-30',
        'blind': False
    }
}]

for j in core['jcas']:
    a, x = ASSETS[j['id']], access[j['id']]
    picos = [p for p in core['picos'] if p['jca'] == j['id']]
    kept = [p for p in picos if p['comp_type'] != 'removed']
    pops = []
    for p in kept:
        if p['pop'] not in [q['id'] for q in pops]:
            full = next(q['population'] for q in kept if q['pop'] == p['pop'] and not q['population'].startswith('As Population'))
            pops.append({'id': p['pop'], 'label': p['pop_label'], 'definition': full})
    presets.append({
        'id': j['id'],
        'kind': 'backtest',
        'label': f"{j['inn'].split(' (')[0].capitalize()} backtest",
        'note': f"Blind backtest against the published JCA ({j['id']}). The scope is sealed in this file and is sent to the model only in the scoring step.",
        'asset': {
            'name': j['brand'], 'inn': j['inn'], 'ta': a['ta'], 'rare': a['rare'],
            'indication': x['claimed']['text'],
            'mechanism': a['mechanism'], 'evidence': a['evidence'],
            'cutoff': j['dates']['scope_to_htd'], 'blind': True
        },
        'truth': {
            'jca': j['id'],
            'source': j['pub_url'],
            'report': j['report_url'],
            'populations': pops,
            'picos': [{'n': p['pico'], 'pop': p['pop'], 'comparator': p['comparator'], 'comp_type': p['comp_type']} for p in kept],
            'removed': len(picos) - len(kept),
            'outcomes': j['outcomes_relative'],
            'outcomes_descriptive': j['outcomes_descriptive'],
            'subgroups': j['subgroups'],
            'extracted_by': 'JCA Atlas (santen-ipma.github.io/jca-atlas), from Section 1 and 3 of the published report'
        }
    })

Path('data/presets.json').write_text(json.dumps(presets, indent=1, ensure_ascii=False))
print(len(presets), 'presets;', sum(len(p.get('truth', {}).get('picos', [])) for p in presets), 'PICOs sealed')
