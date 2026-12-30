# The Wizards of Expert Ops

**Play it in the browser:** https://kiborisov.github.io/wizards-of-expert-ops/ (laptop or phone)

A short 3D game about the expert lifecycle behind an AI benchmark. You walk a snowy village and complete one task at each building:

1. **Outreach Post:** choose sourcing channels and see what they cost and yield.
2. **Registry Hall:** vet candidates on a verifiable licence and a paid work sample, not on their CV.
3. **Contract House:** onboard the experts you admitted.
4. **Review Lab:** send each submitted answer to the right expert. The answers are real items from FinanceBench's public sample.
5. **Observatory:** turn the kinds of mistake you caught into safeguards, then clear the Murk.

The live ops strip tracks the funnel, the cost per expert, the time to onboard and the errors caught. The funnel and cost numbers are illustrative assumptions; the review items and their errors are real.

The Review Lab is based on a separate, reproducible audit of FinanceBench's open sample: https://github.com/kiborisov/financebench-audit

An independent, non-commercial personal project. Not affiliated with or endorsed by Patronus AI, which published FinanceBench.

## Running it locally

It is a static site with no build step:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Credits

- 3D village models: [Medieval Village MegaKit](https://quaternius.com) by Quaternius, CC0 (`models/mk/`)
- Nature and town models: [Kenney](https://www.kenney.nl) Nature Kit and Fantasy Town Kit, CC0 (`models/nature/`, `models/town/`)
- Rendering: [three.js](https://threejs.org) r170, MIT licence (`lib/`)
- Benchmark items: FinanceBench (Islam et al., 2023), https://huggingface.co/datasets/PatronusAI/financebench
