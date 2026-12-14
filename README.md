# PREDICT-OT: Cyber-Resilience Intelligence for Operational Technology

PREDICT-OT is a browser-based research workspace that takes operational-technology (OT) resilience from **asset evidence** to a **recovery forecast**, then to an **optimised, human-approved recovery plan**, and finally to a **rehearsal whose error is measured**. Every step is recorded in an audit trail.

> **Safety:** PREDICT-OT never connects to industrial equipment. It cannot scan, configure, patch, isolate or restore anything. The demonstration data is synthetic, and scores are prioritisation indices, not probabilities.

![Command Center](docs/screenshots/03-command-center.png)

## Documentation pack

| # | Document | File |
|---|----------|------|
| 0 | Complete pack (all documents in one PDF) | [`docs/pdf/00_PREDICT-OT_Complete_Documentation_Pack.pdf`](docs/pdf/00_PREDICT-OT_Complete_Documentation_Pack.pdf) |
| 1 | Core Framework Document: problem, architecture and methodology, implementation, use cases, inputs and outputs, limitations, impact | [`docs/pdf/01_PREDICT-OT_Core_Framework_Document.pdf`](docs/pdf/01_PREDICT-OT_Core_Framework_Document.pdf) |
| 2 | Technical & Process Flow Diagrams, each with a step-by-step reading guide | [`docs/pdf/02_PREDICT-OT_Technical_and_Process_Flow_Diagrams.pdf`](docs/pdf/02_PREDICT-OT_Technical_and_Process_Flow_Diagrams.pdf) |
| 3 | Methodology White Paper | [`docs/pdf/03_PREDICT-OT_Methodology_White_Paper.pdf`](docs/pdf/03_PREDICT-OT_Methodology_White_Paper.pdf) |
| 4 | README & User Guide (illustrated) | [`docs/pdf/04_PREDICT-OT_README_User_Guide.pdf`](docs/pdf/04_PREDICT-OT_README_User_Guide.pdf) |
| 5 | Screenshot Atlas | [`docs/pdf/05_PREDICT-OT_Screenshot_Atlas.pdf`](docs/pdf/05_PREDICT-OT_Screenshot_Atlas.pdf) |
| – | Raw screenshots (PNG) | [`docs/screenshots/`](docs/screenshots/) |

## What it does

| Framework phase | Station | Module(s) | Output |
|---|---|---|---|
| ASSESS / MODEL | 01 Assess | Asset & Service Registry, Data & Sources | Asset and service register with RTO/RPO |
| | 02 Model | Exposure & Risk Studio | Priority index 0–100 and tier (versioned model) |
| PREDICT | 03 Predict | Scenario Laboratory, Disruption Forecasting | Recovery hours, uncertainty band, impact, RTO verdict |
| PRIORITISE & OPTIMISE | 04 Fit | Recovery Optimization | Best portfolio of safe actions within budget and team-hours |
| DELIVER | 05 Approve | Governance & Audit | Human decision with a mandatory rationale |
| | 06 Rehearse | Recovery Playbooks, Exercise & Outcomes, Validation Laboratory, Reports | Exercise result, MAE/RMSE, report, exports |

The **Advisory Copilot** explains the stored results offline; it sends nothing to an external AI provider.

## Run simulation

Click **Run simulation** (top bar or Command Center) to watch one scenario travel the whole system live. It forecasts, optimises, submits for review, builds and works the playbook, rehearses, validates, reports and explains, opening each page as it goes. A console shows every station, live values and results, with pause, next-step, speed (0.5–4×) and stop controls.

- **Human gate:** by default the run stops at Governance & Audit and waits for *your* approve/reject decision, which is recorded under your name. If you turn the gate off, the simulation approves on its own and the audit trail records it as `Simulation · <name>`.
- **Safe to try:** the workspace is snapshotted first. At the end choose **Keep results**, **Discard & restore workspace** or **Run again**.

![Run simulation at the human gate](docs/screenshots/23-simulation-human-gate.png)

Code: `src/store/simulation.ts` (runner) and `src/components/Simulation.tsx` (setup dialog and console).

## Quick start

**No installation:** open `PREDICT-OT_V2_Interactive_Platform.html` in a modern browser.

**From source** (Node.js 20+):

```bash
npm install
npm run dev        # open the printed URL (usually http://localhost:5173)
npm test           # 12 unit tests (Vitest)
npm run build      # type-check, then build a static site in dist/
npm run preview    # serve the built site
```

Data is saved in **this browser's local storage** (`predict-ot.workspace.v1`, `predict-ot.session.v1`). Use **Backup** in the footer to export the workspace as JSON.

## The workflow in ten steps (demonstration data)

1. **Sign in** with your name, organisation and role (Research analyst, Sector planner, Recovery reviewer or Exercise lead).
2. **Command Center:** review the KPIs (12 assets, average priority 73/100, 9 high-priority assets).
3. **Exposure & Risk Studio:** keep the default weights (0.30 / 0.45 / 0.25) or save a new model version.
4. **Scenario Laboratory:** SC-100 “Substation communications interruption” is active.
5. **Disruption Forecasting:** *Run predictive scenario* gives **6.4 h** (band 5.2–7.6) against a **4 h** RTO, so a breach.
6. **Recovery Optimization:** budget **90** ($k) and **35** team-hours, then *Calculate optimal portfolio* picks AC-02, AC-04, AC-05 and AC-08 ($86k, 34 h, benefit 93). Then *Submit portfolio for human review*.
7. **Governance & Audit:** *Approve*, write a rationale, then *Record decision*.
8. **Recovery Playbooks:** *+ Create playbook from approval*, then tick all four tasks.
9. *Record synthetic exercise outcome* gives **5.8 h** against 4 h, still a breach.
10. **Validation Laboratory** shows MAE 0.60 h. **Reports & Evidence** lets you *Generate report*, then export the report, the audit CSV and a backup.

See the full [User Guide](docs/pdf/04_PREDICT-OT_README_User_Guide.pdf) for every module, field and message.

## Core calculations

```
Priority index    P  = 100 · (wE·E/5 + wK·K/5 + wD·D/5),   Σw = 1
Scenario score    Sc = 0.6·P + 0.4·(S/5·100)
Base duration     B  = max(1, T · (0.55 + 0.45·D/3))
Recovery          H  = max(1, B − R/10);  band H·(1 ± u);  breach ⇔ H > service RTO
Impact            I  = demand · min(1, 1.5·x·σ) · B,  x = (E+L)/10, σ = S/5
Portfolio         max Σb·x  s.t.  Σc·x ≤ budget, Σh·x ≤ hours, x ∈ {0,1}, unsafe excluded
Exercise (sim.)   H_sim = max(0.5, H · (1 − 0.025·n_actions))
Validation        MAE, RMSE of H_sim − H across exercises
```

The derivation, worked examples and sensitivity analysis are in the [Methodology White Paper](docs/pdf/03_PREDICT-OT_Methodology_White_Paper.pdf).

## Asset CSV format

```
id,name,sector,service,criticality,exposure,condition,site,rto,rpo,cve
OT-701,Reservoir level RTU,Water & Wastewater,Drinking water supply,4,3,3,East Basin,4,1,
```

`criticality`, `exposure` and `condition` (restore difficulty) must be 1–5; `rto` and `rpo` must be ≥ 0; `cve` is optional. Rows whose ID already exists are skipped, and the whole file is rejected if any row is invalid.

## Project layout

```
src/
  App.tsx, nav.ts       routing and the 14-module navigation
  pages/                landing, login and the 14 modules
  store/                Zustand stores: session, ui, workspace (all state changes + audit)
  domain/               risk, forecast, optimize, copilot, report, csv, workspace, seed, types
  components/           shell, shared UI, guided tour
docs/
  pdf/                  generated documentation (PDF)
  screenshots/          PNG screenshots from the running app
  source/               HTML sources, diagrams (diagrams.mjs), stylesheet, build script
```

## Rebuilding the documentation

The PDFs are generated from `docs/source/` with headless Chrome:

```bash
npm i -D playwright-core          # or point PLAYWRIGHT_CORE at an existing install
node docs/source/build.mjs        # CHROME_PATH defaults to /usr/bin/google-chrome
```

## Known limitations

- Synthetic demonstration data; the priority index and forecast coefficients are not yet calibrated.
- Single-asset scenarios (no cascading failures); illustrative action benefits; a deterministic exercise rule.
- Public sources (CISA KEV, NIST NVD, MITRE ATT&CK for ICS, CISA ICS Advisories, NOAA, EIA) are registered but not connected.
- Local sign-in and a browser-stored audit log (capped at 200 events) are demonstration controls, not enterprise security.
- The single-file `PREDICT-OT_V2_Interactive_Platform.html` is an earlier build and does not include Run simulation; use `npm run dev` or `npm run build`.
- JSON backups export correctly, but the build has **no button to restore a backup** (the store's `restore()` function exists but nothing in the interface calls it).

See the Core Framework Document §10 for the full list.
