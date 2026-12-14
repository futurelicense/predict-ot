// PREDICT-OT documentation diagrams: hand-laid SVG, generated from small helpers.
const C = {
  navy: "#0c1929", ink: "#193046", teal: "#007e81", cyan: "#15afbc", orange: "#bc7b2e",
  red: "#b95159", violet: "#6f65aa", green: "#20835f", blue: "#3f6f9f", line: "#8da3b4",
  muted: "#5d7084", soft: "#f2f6f8", white: "#ffffff",
};
const FONT = "'Noto Sans','Liberation Sans','DejaVu Sans',Arial,sans-serif";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg(w, h, body, label) {
  return `<svg class="diagram" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}" font-family="${FONT}">
<defs>
<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.ink}"/></marker>
<marker id="ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.red}"/></marker>
<marker id="aht" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.teal}"/></marker>
<marker id="ahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.line}"/></marker>
</defs>
<rect x="0" y="0" width="${w}" height="${h}" fill="${C.white}"/>
${body}
</svg>`;
}

function text(x, y, s, { size = 12, weight = 400, fill = C.ink, anchor = "start", italic = false } = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ""}>${esc(s)}</text>`;
}

// Box with coloured top/left accent, a title, optional tag and detail lines.
function box(x, y, w, h, { title, lines = [], color = C.teal, fill = C.white, tag, titleSize = 13, lineSize = 11, dash = false, center = false }) {
  const tx = center ? x + w / 2 : x + 14;
  const anchor = center ? "middle" : "start";
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="${color}" stroke-width="1.4"${dash ? ' stroke-dasharray="6 4"' : ""}/>`;
  if (!dash) out += `<rect x="${x}" y="${y}" width="6" height="${h}" rx="3" fill="${color}"/>`;
  let ty = y + 22;
  if (tag) { out += text(tx, ty - 2, tag, { size: 9.5, weight: 700, fill: color, anchor }); ty += 15; }
  out += text(tx, ty, title, { size: titleSize, weight: 700, anchor });
  ty += lineSize + 7;
  for (const l of lines) { out += text(tx, ty, l, { size: lineSize, fill: C.muted, anchor }); ty += lineSize + 4; }
  return out;
}

function arrow(points, { color = C.ink, label, labelAt = 0, dx = 0, dy = -6, dash = false, marker, width = 1.5, both = false, labelAnchor = "middle" } = {}) {
  const m = marker || (color === C.red ? "ahr" : color === C.teal ? "aht" : color === C.line ? "ahg" : "ah");
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  let out = `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ' stroke-dasharray="5 4"' : ""} marker-end="url(#${m})"${both ? ` marker-start="url(#${m})"` : ""}/>`;
  if (label) {
    const [a, b] = [points[labelAt], points[labelAt + 1] || points[labelAt]];
    const mx = (a[0] + b[0]) / 2 + dx, my = (a[1] + b[1]) / 2 + dy;
    const lines = Array.isArray(label) ? label : [label];
    lines.forEach((l, i) => {
      out += `<text x="${mx}" y="${my + i * 12}" font-size="10" font-weight="600" fill="${color === C.line ? C.muted : color}" text-anchor="${labelAnchor}" paint-order="stroke" stroke="#fff" stroke-width="4">${esc(l)}</text>`;
    });
  }
  return out;
}

function band(x, y, w, h, label, color) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${color}" fill-opacity="0.06" stroke="${color}" stroke-opacity="0.35"/>` +
    text(x + 14, y + 18, label, { size: 10, weight: 800, fill: color });
}

function pill(x, y, s, color) {
  const w = s.length * 6.4 + 18;
  return `<rect x="${x}" y="${y}" width="${w}" height="20" rx="10" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-opacity="0.5"/>` +
    text(x + w / 2, y + 14, s, { size: 10, weight: 700, fill: color, anchor: "middle" });
}

/* ---------------------------------------------------------------- A. Architecture */
export function architecture() {
  let b = "";
  // Layer bands
  b += band(20, 20, 760, 150, "1 · PRESENTATION LAYER  (React 19 + Vite, hash routing #/page)", C.blue);
  b += band(20, 190, 760, 120, "2 · STATE LAYER  (Zustand stores)", C.teal);
  b += band(20, 330, 760, 150, "3 · DOMAIN ENGINES  (pure TypeScript functions, unit-tested with Vitest)", C.violet);
  b += band(20, 500, 760, 130, "4 · PERSISTENCE & EXCHANGE  (browser only)", C.orange);
  // Presentation
  b += box(36, 46, 124, 108, { title: "Public surface", lines: ["Landing page", "Analyst sign-in", "(name, org, role)"], color: C.blue, lineSize: 10.5 });
  const groups = [
    ["COMMAND", ["Command Center", "Data & Sources"]],
    ["INTELLIGENCE", ["Asset Registry", "Risk Studio", "Dependencies"]],
    ["PREDICT", ["Forecasting", "Scenario Lab"]],
    ["RECOVER", ["Optimization", "Playbooks", "Exercises"]],
    ["GOVERN", ["Validation Lab", "Governance", "Reports"]],
    ["AI", ["Advisory Copilot", "(offline)"]],
  ];
  groups.forEach(([g, items], i) => {
    const x = 168 + i * 101;
    b += box(x, 46, 98, 108, { title: g, lines: items, color: C.blue, titleSize: 10, lineSize: 8.6 });
  });
  // State
  b += box(36, 216, 190, 82, { title: "Session store", lines: ["predict-ot.session.v1", "analyst name, org, role"], color: C.teal });
  b += box(238, 216, 150, 82, { title: "UI store", lines: ["active page, toasts,", "guided tour, filters"], color: C.teal });
  b += box(400, 216, 366, 82, { title: "Workspace store  (single source of truth)", lines: ["addAsset · importAssetFile · addScenario · saveModel · runForecast", "optimize · submitReview · decide · createPlaybook · toggleTask", "recordExercise · generateReport · ask · restore  →  withLog() audit"], color: C.teal, lineSize: 9.6 });
  // Engines
  const eng = [
    ["risk.ts", ["riskValue() priority index", "riskTier(), scenarioRisk()", "normalizeWeights()"]],
    ["forecast.ts", ["forecastFor(): hours,", "band, impact, breach", "exerciseError()"]],
    ["optimize.ts", ["selectPortfolio()", "exact 2ⁿ enumeration", "greedy fallback (n>20)"]],
    ["copilot.ts", ["explainWorkspace()", "intent-routed offline", "explanations"]],
    ["report.ts", ["buildReport()", "evidence summary text"]],
    ["csv · workspace", ["CSV parse + checks", "backup merge,", "service auto-link"]],
  ];
  eng.forEach(([t, l], i) => { b += box(36 + i * 124, 356, 116, 110, { title: t, lines: l, color: C.violet, titleSize: 11, lineSize: 8.6 }); });
  // Persistence
  b += box(36, 526, 230, 90, { title: "Browser localStorage", lines: ["predict-ot.workspace.v1 (versioned)", "in-memory fallback if blocked", "no server, no database"], color: C.orange });
  b += box(282, 526, 236, 90, { title: "Imports", lines: ["Asset CSV (10 required columns)", "JSON restore: store function,", "no UI control yet"], color: C.orange });
  b += box(534, 526, 232, 90, { title: "Exports", lines: ["Asset CSV · Audit CSV", "Workspace JSON backup", "Report .txt · Print view"], color: C.orange });
  // vertical arrows
  b += arrow([[400, 170], [400, 190]], { });
  b += arrow([[400, 310], [400, 330]], { });
  b += arrow([[150, 500], [150, 480]], { both: true });
  b += arrow([[400, 500], [400, 480]], { });
  b += arrow([[650, 480], [650, 500]], { });
  // Right: external, not connected
  b += `<rect x="800" y="20" width="280" height="610" rx="12" fill="#fff7f7" stroke="${C.red}" stroke-dasharray="7 5"/>`;
  b += text(816, 40, "OUTSIDE THE TRUST BOUNDARY", { size: 10, weight: 800, fill: C.red });
  b += text(816, 55, "Registered but NOT connected in this build", { size: 10, fill: C.red });
  b += box(816, 72, 248, 170, { title: "Public intelligence sources", lines: ["CISA Known Exploited Vulns (KEV)", "NIST NVD (CVE REST API)", "MITRE ATT&CK for ICS (STIX)", "CISA ICS Advisories", "NOAA Weather API", "EIA Open Data API"], color: C.red, dash: true });
  b += box(816, 262, 248, 110, { title: "Validated connector (future)", lines: ["snapshots, rate limits,", "schema checks, version tracking,", "CPE/product mapping to inventory"], color: C.red, dash: true });
  b += box(816, 392, 248, 120, { title: "Groq LLM (future)", lines: ["via authenticated server gateway", "approved tool results only:", "get_asset_profile, get_risk_run,", "get_forecast_run, get_review_status"], color: C.red, dash: true });
  b += box(816, 532, 248, 84, { title: "Live OT / ICS systems", lines: ["never contacted: no scans,", "commands, patches or restores"], color: C.red, dash: true });
  b += arrow([[940, 242], [940, 262]], { color: C.red, dash: true });
  b += arrow([[816, 318], [782, 318]], { color: C.red, dash: true, label: "future", dy: -6 });
  b += arrow([[816, 452], [782, 452]], { color: C.red, dash: true, label: "future", dy: -6 });
  return svg(1100, 650, b, "PREDICT-OT system architecture");
}

/* ---------------------------------------------------------------- B. End-to-end process flow */
export function processFlow() {
  let b = "";
  const W = 310, H = 132;
  const xs = [30, 395, 760], ys = [44, 250, 456];
  const steps = [
    [0, 0, "01 · ASSESS", "Register assets & services", ["Module: Asset & Service Registry, Data & Sources", "In: forms or asset CSV (criticality, exposure,", "restore difficulty 1–5, RTO, RPO, site)", "Out: Asset OT-*, Service (auto-linked)"], C.blue],
    [1, 0, "02 · MODEL", "Configure the priority index", ["Module: Exposure & Risk Studio", "In: 3 weights + uncertainty band (5–60%)", "Weights normalised to sum to 1", "Out: RiskModel vN, priority 0–100 + tier"], C.violet],
    [2, 0, "03 · SCENARIO", "Define a disruption case", ["Module: Scenario Laboratory", "In: target asset, severity 1–5, likelihood 1–5,", "unmitigated hours, readiness 1–10, owner", "Out: Scenario SC-* (becomes active)"], C.violet],
    [2, 1, "04 · PREDICT", "Forecast recovery vs RTO", ["Module: Disruption Forecasting", "In: active scenario + asset + service + model", "Out: ForecastRun FC-* : hours, band, impact,", "RTO breach flag, model version stamp"], C.teal],
    [1, 1, "05 · OPTIMISE", "Select a recovery portfolio", ["Module: Recovery Optimization", "In: 8 candidate actions, budget ($k), team-hours", "Exact 0/1 knapsack (2ⁿ subsets)", "Out: OptimRun OP-* (status Proposed)"], C.teal],
    [0, 1, "06 · APPROVE", "Human review gate", ["Module: Governance & Audit", "Submit portfolio → Review RV-* Under Review", "Approve / Reject needs a written rationale", "Out: decision + rationale in audit log"], C.orange],
    [0, 2, "07 · PLAYBOOK", "Turn approval into tasks", ["Module: Recovery Playbooks", "One task per approved action", "Tick tasks (simulation only, no device change)", "Out: Playbook PB-* Simulated → Completed"], C.green],
    [1, 2, "08 · REHEARSE", "Record a synthetic exercise", ["Module: Exercise & Outcomes", "Needs every task done", "recovery = forecast × (1 − 0.025 × actions)", "Out: Exercise EX-* within RTO / breach"], C.green],
    [2, 2, "09 · VALIDATE & REPORT", "Measure, explain, publish", ["Modules: Validation Lab, Reports, Copilot", "MAE & RMSE of forecast vs exercise", "Report RP-* from stored records", "Out: .txt report, CSV, JSON backup"], C.navy],
  ];
  for (const [cx, cy, tag, title, lines, color] of steps) {
    b += box(xs[cx], ys[cy], W, H, { tag, title, lines, color, lineSize: 10.4, titleSize: 13.5 });
  }
  // row 1 arrows → (y mid 119)
  const mid = (r) => ys[r] + H / 2;
  b += arrow([[xs[0] + W, mid(0)], [xs[1], mid(0)]], { label: "assets", dy: -7 });
  b += arrow([[xs[1] + W, mid(0)], [xs[2], mid(0)]], { label: "model vN", dy: -7 });
  b += arrow([[xs[2] + W / 2, ys[0] + H], [xs[2] + W / 2, ys[1]]], { label: "active scenario", dx: 8, labelAnchor: "start", dy: 4 });
  b += arrow([[xs[2], mid(1)], [xs[1] + W, mid(1)]], { label: "FC-* gap", dy: -7 });
  b += arrow([[xs[1], mid(1)], [xs[0] + W, mid(1)]], { label: "OP-* proposed", dy: -7 });
  b += arrow([[xs[0] + W / 2, ys[1] + H], [xs[0] + W / 2, ys[2]]], { label: "approved RV-*", dx: 8, labelAnchor: "start", dy: 4, color: C.green });
  b += arrow([[xs[0] + W, mid(2)], [xs[1], mid(2)]], { label: "tasks done", dy: -7 });
  b += arrow([[xs[1] + W, mid(2)], [xs[2], mid(2)]], { label: "EX-* outcome", dy: -7 });
  // rejection loop 06 → 05 (below)
  b += arrow([[xs[0] + W - 40, ys[1] + H], [xs[0] + W - 40, ys[1] + H + 26], [xs[1] + 60, ys[1] + H + 26], [xs[1] + 60, ys[1] + H]], { color: C.red, label: "Rejected → re-optimise with new limits", labelAt: 1, dy: 13 });
  // feedback 09 → 02 (recalibrate)
  b += arrow([[xs[2] + W, mid(2)], [1095, mid(2)], [1095, 20], [xs[1] + W / 2, 20], [xs[1] + W / 2, ys[0]]], { color: C.teal, dash: true, label: "Feedback: error metrics inform a new model version", labelAt: 2, dy: -5 });
  // audit band
  b += `<rect x="30" y="630" width="1040" height="44" rx="10" fill="${C.navy}"/>`;
  b += text(48, 649, "AUDIT TRAIL  —  every step calls withLog(): AuditEvent { id, type, details, when, actor } (latest 200 kept, exportable as CSV)", { size: 11.5, weight: 700, fill: "#e7fffb" });
  b += text(48, 665, "Advisory Copilot reads all stored records (scenario, forecast, portfolio, evidence limits) and answers offline. It never writes or acts.", { size: 10.5, fill: "#9fc4cf" });
  for (const x of [185, 550, 915]) b += arrow([[x, ys[2] + H], [x, 630]], { color: C.line, dash: true });
  return svg(1100, 685, b, "PREDICT-OT end-to-end process flow");
}

/* ---------------------------------------------------------------- C. Data flow diagram (level 1) */
export function dataFlow() {
  let b = "";
  const ent = (x, y, w, h, t, l) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.soft}" stroke="${C.ink}" stroke-width="1.6"/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" fill="none" stroke="${C.ink}" stroke-opacity="0.25"/>` + text(x + w / 2, y + 24, t, { size: 12, weight: 700, anchor: "middle" }) + l.map((s, i) => text(x + w / 2, y + 40 + i * 13, s, { size: 10, fill: C.muted, anchor: "middle" })).join("");
  const proc = (x, y, n, t, l, color) => `<rect x="${x}" y="${y}" width="230" height="92" rx="16" fill="#fff" stroke="${color}" stroke-width="1.6"/><rect x="${x}" y="${y}" width="230" height="22" rx="11" fill="${color}"/><rect x="${x}" y="${y + 11}" width="230" height="11" fill="${color}"/>` + text(x + 12, y + 16, n, { size: 10.5, weight: 800, fill: "#fff" }) + text(x + 12, y + 42, t, { size: 12.5, weight: 700 }) + l.map((s, i) => text(x + 12, y + 59 + i * 13, s, { size: 10, fill: C.muted })).join("");
  // External entities
  b += ent(20, 60, 150, 90, "Research analyst", ["signs in, enters assets,", "scenarios, weights"]);
  b += ent(20, 300, 150, 80, "Input files", ["asset CSV,", "workspace JSON backup"]);
  b += ent(20, 520, 150, 84, "Public sources", ["KEV · NVD · MITRE ICS", "(reference links only)"]);
  b += ent(930, 60, 150, 90, "Recovery reviewer", ["approves / rejects", "with a rationale"]);
  b += ent(930, 300, 150, 110, "Outputs", ["Report .txt", "Asset CSV · Audit CSV", "JSON backup", "Copilot answers"]);
  b += ent(930, 520, 150, 84, "Exercise lead", ["ticks playbook tasks,", "records rehearsal"]);
  // Processes
  b += proc(210, 40, "P1", "Capture & validate", ["clamp scores 1–5, RTO 1–168 h", "CSV column + range checks"], C.blue);
  b += proc(210, 170, "P2", "Score priority", ["weighted index 0–100", "tier: Critical/High/Elev./Mod."], C.violet);
  b += proc(210, 300, "P3", "Forecast recovery", ["hours, ± band, impact,", "breach = hours > service RTO"], C.violet);
  b += proc(210, 430, "P4", "Optimise portfolio", ["max benefit s.t. cost ≤ budget", "and hours ≤ team-hours"], C.teal);
  b += proc(660, 40, "P5", "Human review", ["Under Review → Approved/Rejected", "rationale mandatory"], C.orange);
  b += proc(660, 170, "P6", "Playbook & exercise", ["tasks from approved actions", "simulated recovery hours"], C.green);
  b += proc(660, 300, "P7", "Validate", ["MAE and RMSE across", "all recorded exercises"], C.green);
  b += proc(660, 430, "P8", "Report & explain", ["report text from stored runs", "offline copilot explanations"], C.navy);
  // Data store (open-ended)
  const sx = 470, sy = 40, sw = 160, sh = 560;
  b += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="#fffaf2"/><path d="M${sx + sw} ${sy} H${sx} V${sy + sh} H${sx + sw}" fill="none" stroke="${C.orange}" stroke-width="2"/><line x1="${sx + 34}" y1="${sy}" x2="${sx + 34}" y2="${sy + sh}" stroke="${C.orange}" stroke-width="1.2"/>`;
  b += text(sx + 17, sy + 24, "D1", { size: 12, weight: 800, fill: C.orange, anchor: "middle" });
  b += text(sx + 44, sy + 24, "Workspace store", { size: 12, weight: 700 });
  b += text(sx + 44, sy + 39, "localStorage v1", { size: 9.5, fill: C.muted });
  const cols = ["assets[]", "services[]", "scenarios[]", "model (vN)", "actions[]", "forecastRuns[]", "optimRuns[]", "reviews[]", "playbooks[]", "exercises[]", "reports[]", "comments[]", "audit[] ≤200"];
  cols.forEach((c, i) => { b += text(sx + 44, sy + 70 + i * 22, c, { size: 11, fill: C.ink }); });
  b += `<rect x="${sx}" y="${sy + sh - 62}" width="${sw}" height="62" fill="#f4fafa"/><path d="M${sx + sw} ${sy + sh - 62} H${sx}" stroke="${C.orange}"/>`;
  b += text(sx + 17, sy + sh - 38, "D2", { size: 12, weight: 800, fill: C.orange, anchor: "middle" });
  b += text(sx + 44, sy + sh - 38, "Session store", { size: 11.5, weight: 700 });
  b += text(sx + 44, sy + sh - 22, "written at sign-in", { size: 9.5, fill: C.muted });
  // flows: entities → P1
  b += arrow([[170, 95], [210, 85]], { label: "form data", dy: -8 });
  b += arrow([[170, 330], [190, 330], [190, 110], [210, 110]], { label: "CSV / JSON", labelAt: 1, dx: -14, dy: 0, labelAnchor: "end" });
  b += arrow([[95, 520], [95, 380]], { color: C.line, dash: true, label: "links only", dx: 8, labelAnchor: "start" });
  // P ↔ D1
  b += arrow([[440, 86], [470, 86]], { label: "write", dy: -6 });
  b += arrow([[470, 210], [440, 210]], { label: "read", dy: -6 });
  b += arrow([[470, 340], [440, 340]], { label: "read", dy: -6 });
  b += arrow([[440, 362], [470, 362]], { label: "FC-*", dy: 14 });
  b += arrow([[470, 470], [440, 470]], { label: "actions", dy: -6 });
  b += arrow([[440, 492], [470, 492]], { label: "OP-*", dy: 14 });
  b += arrow([[630, 80], [660, 80]], { label: "OP-*", dy: -6 });
  b += arrow([[660, 102], [630, 102]], { label: "RV-*", dy: 14 });
  b += arrow([[630, 210], [660, 210]], { label: "RV-*", dy: -6 });
  b += arrow([[660, 232], [630, 232]], { label: "PB,EX", dy: 14, dx: -3 });
  b += arrow([[630, 345], [660, 345]], { label: "EX-*", dy: -6 });
  b += arrow([[630, 476], [660, 476]], { label: "all", dy: -6 });
  b += arrow([[660, 498], [630, 498]], { label: "RP-*", dy: 14 });
  // P → entities
  b += arrow([[930, 105], [890, 90]], { both: true, label: "decision", dy: -8 });
  b += arrow([[930, 560], [910, 560], [910, 215], [890, 215]], { both: true, label: "task ticks", labelAt: 1, dx: 10, dy: 120, labelAnchor: "start" });
  b += arrow([[890, 470], [1005, 470], [1005, 410]], { label: "files", labelAt: 0, dx: 40, dy: -6 });
  b += arrow([[890, 345], [930, 345]], { label: "", dy: -6 });
  // legend
  const ly = 640;
  b += `<rect x="20" y="${ly - 14}" width="1060" height="38" rx="8" fill="${C.soft}"/>`;
  b += `<rect x="36" y="${ly - 4}" width="22" height="16" fill="${C.soft}" stroke="${C.ink}"/>` + text(64, ly + 8, "External entity", { size: 10.5 });
  b += `<rect x="170" y="${ly - 4}" width="26" height="16" rx="6" fill="#fff" stroke="${C.violet}"/>` + text(202, ly + 8, "Process (P1–P8)", { size: 10.5 });
  b += `<path d="M352 ${ly - 4} H330 V${ly + 12} H352" fill="none" stroke="${C.orange}" stroke-width="2"/>` + text(358, ly + 8, "Data store (D1–D2)", { size: 10.5 });
  b += arrow([[480, ly + 4], [520, ly + 4]], {}) + text(526, ly + 8, "Data flow", { size: 10.5 });
  b += arrow([[600, ly + 4], [640, ly + 4]], { color: C.line, dash: true }) + text(646, ly + 8, "Reference / non-data link", { size: 10.5 });
  b += text(820, ly + 8, "Every write to D1 also appends to audit[]", { size: 10.5, weight: 700, fill: C.orange });
  return svg(1100, 675, b, "PREDICT-OT level-1 data flow diagram");
}

/* ---------------------------------------------------------------- D. Governance state machine */
export function governance() {
  let b = "";
  const st = (x, y, w, t, sub, color) => `<rect x="${x}" y="${y}" width="${w}" height="64" rx="32" fill="${color}" fill-opacity="0.1" stroke="${color}" stroke-width="1.6"/>` + text(x + w / 2, y + 28, t, { size: 12.5, weight: 700, anchor: "middle" }) + text(x + w / 2, y + 45, sub, { size: 10, fill: C.muted, anchor: "middle" });
  const y = 96;
  b += st(20, y, 150, "Proposed", "OptimRun OP-*", C.teal);
  b += st(220, y, 160, "Under Review", "Review RV-*", C.orange);
  b += st(440, y, 150, "Approved", "rationale saved", C.green);
  b += st(640, y, 170, "Playbook: Simulated", "Playbook PB-*", C.green);
  b += st(860, y, 210, "Playbook: Completed", "all tasks ticked", C.green);
  b += st(440, 250, 150, "Rejected", "rationale saved", C.red);
  b += st(860, 250, 210, "Exercise recorded", "Exercise EX-*", C.navy);
  b += arrow([[170, y + 32], [220, y + 32]], { label: "Submit", dy: -8 });
  b += arrow([[380, y + 32], [440, y + 32]], { label: "Approve", dy: -8, color: C.green });
  b += arrow([[590, y + 32], [640, y + 32]], { label: "Create", dy: -8 });
  b += arrow([[810, y + 32], [860, y + 32]], { label: "tick all", dy: -8 });
  b += arrow([[965, y + 64], [965, 250]], { label: "Record outcome", dx: 8, labelAnchor: "start" });
  b += arrow([[300, y + 64], [300, 282], [440, 282]], { color: C.red, label: "Reject", labelAt: 1, dy: -8 });
  b += arrow([[440, 300], [95, 300], [95, y + 64]], { color: C.red, dash: true, label: "re-run optimiser → new OP-*", labelAt: 0, dy: 16 });
  b += arrow([[760, y + 52], [760, y + 120], [700, y + 120], [700, y + 64]], { color: C.line, label: "untick → back to Simulated", labelAt: 1, dy: 14 });
  // Gate annotations
  const gates = [
    [220, "Gate 1 · submit", ["optimiser has run;", "one submission per portfolio"]],
    [440, "Gate 2 · decide", ["non-empty written", "rationale required"]],
    [640, "Gate 3 · create playbook", ["Approved review with", "no playbook yet"]],
    [860, "Gate 4 · record exercise", ["all tasks ticked, ≥1 action,", "scenario asset linked to a service"]],
  ];
  gates.forEach(([x, g, s]) => {
    b += text(x + 4, 24, g, { size: 10, weight: 800, fill: C.orange }) + s.map((l, i) => text(x + 4, 40 + i * 13, l, { size: 9.5, fill: C.muted })).join("");
  });
  b += `<rect x="20" y="350" width="1050" height="40" rx="8" fill="${C.soft}"/>`;
  b += text(36, 375, "Each transition writes an AuditEvent (Review submitted · Human decision · Simulation playbook created · Playbook task updated · Exercise simulated) stamped with the signed-in analyst's name.", { size: 10.5 });
  return svg(1090, 400, b, "Governance state machine");
}

/* ---------------------------------------------------------------- E. Forecast computation pipeline */
export function forecastPipeline() {
  let b = "";
  b += band(20, 20, 300, 520, "INPUTS  (worked example: SC-100)", C.blue);
  b += band(340, 20, 440, 520, "COMPUTATION  (src/domain/forecast.ts, risk.ts)", C.violet);
  b += band(800, 20, 280, 520, "OUTPUTS  (ForecastRun)", C.teal);
  b += box(36, 48, 268, 116, { title: "Asset OT-101", tag: "ASSET", lines: ["Primary substation gateway", "exposure E = 4", "criticality K = 5", "restore difficulty D = 3"], color: C.blue, lineSize: 10.5 });
  b += box(36, 176, 268, 130, { title: "Scenario SC-100", tag: "SCENARIO", lines: ["Substation comms interruption", "severity S = 4 · likelihood L = 3", "unmitigated duration T = 7 h", "recovery readiness R = 6"], color: C.blue, lineSize: 10.5 });
  b += box(36, 318, 268, 96, { title: "Service", tag: "LINKED SERVICE", lines: ["Electric distribution", "demand = 900 · RTO = 4 h"], color: C.blue, lineSize: 10.5 });
  b += box(36, 426, 268, 100, { title: "RiskModel v1", tag: "MODEL", lines: ["wₑ = 0.30 · wₖ = 0.45 · w_d = 0.25", "uncertainty u = 18 %"], color: C.blue, lineSize: 10.5 });
  const f = [
    ["Priority index", "P = 100·(wₑ·E/5 + wₖ·K/5 + w_d·D/5)", "= 100·(0.24 + 0.45 + 0.15) = 84"],
    ["Scenario score", "Sc = 0.6·P + 0.4·(S/5·100)", "= 50.4 + 32 = 82"],
    ["Exposure × severity", "x = (E+L)/10 = 0.7 ;  s = S/5 = 0.8", "disruption index = 100·x·s = 56"],
    ["Base duration", "B = max(1, T·(0.55 + 0.45·D/3))", "= 7 · 1.00 = 7.0 h"],
    ["Recovery hours", "H = max(1, B − R/10)", "= 7.0 − 0.6 = 6.4 h"],
    ["Band & impact", "[H(1−u), H(1+u)] = [5.2, 7.6] h", "impact = demand·min(1,1.5xs)·B = 5,292"],
  ];
  f.forEach(([t, a, c], i) => { b += box(356, 48 + i * 80, 408, 70, { title: t, lines: [a, c], color: C.violet, lineSize: 10.8, titleSize: 12 }); });
  for (let i = 0; i < 5; i++) b += arrow([[560, 118 + i * 80], [560, 128 + i * 80]], { color: C.line });
  const o = [["Priority 84 · Critical", "tier: ≥80 Critical, ≥65 High, ≥45 Elevated"], ["Scenario score 82", "drives Critical/High badges"], ["Recovery 6.4 h", "band 5.2 – 7.6 h"], ["RTO breach: YES", "6.4 h > 4 h objective"], ["Impact 5,292", "service-demand-hours (relative units)"], ["Stamped model v1", "older runs keep their version"]];
  o.forEach(([t, s], i) => { b += box(816, 48 + i * 80, 248, 70, { title: t, lines: [s], color: i === 3 ? C.red : C.teal, lineSize: 10, titleSize: 12.5 }); });
  f.forEach((_, i) => { b += arrow([[764, 83 + i * 80], [816, 83 + i * 80]], { color: C.ink }); });
  return svg(1100, 560, b, "Forecast computation pipeline");
}

/* ---------------------------------------------------------------- F. Module / functionality map */
export function moduleMap() {
  let b = "";
  const cols = [
    ["COMMAND", C.navy, [["Command Center", "KPIs, sector risk bars, lifecycle, scenario table"], ["Data & Sources", "source registry, CSV template / import / export"]]],
    ["INTELLIGENCE", C.blue, [["Asset & Service Registry", "add/remove assets & services, inspect"], ["Exposure & Risk Studio", "weights, uncertainty, versioned model"], ["Dependency Explorer", "asset → service graph vs RTO"]]],
    ["PREDICT", C.violet, [["Scenario Laboratory", "create scenarios, set active"], ["Disruption Forecasting", "run forecast, sensitivity, saved runs"]]],
    ["RECOVER", C.teal, [["Recovery Optimization", "budget/hours → optimal portfolio"], ["Recovery Playbooks", "approved actions as tasks"], ["Exercise & Outcomes", "simulated recovery vs RTO"]]],
    ["GOVERN", C.orange, [["Validation Laboratory", "MAE, RMSE, readiness checklist"], ["Governance & Audit", "review queue, decisions, audit CSV"], ["Reports & Evidence", "5 templates, .txt, JSON backup"]]],
    ["AI", C.green, [["Advisory Copilot", "offline explanations, 4 quick prompts"]]],
  ];
  const cw = 172;
  cols.forEach(([name, color, mods], i) => {
    const x = 20 + i * (cw + 8);
    b += `<rect x="${x}" y="20" width="${cw}" height="30" rx="8" fill="${color}"/>` + text(x + cw / 2, 40, name, { size: 11.5, weight: 800, fill: "#fff", anchor: "middle" });
    mods.forEach(([t, s], j) => {
      const words = s.split(" "); const l1 = []; const l2 = [];
      words.forEach((w) => ((l1.join(" ") + " " + w).length < 27 && !l2.length ? l1 : l2).push(w));
      b += box(x, 62 + j * 96, cw, 86, { title: t, lines: [l1.join(" "), l2.join(" ")], color, titleSize: 11, lineSize: 9.6 });
    });
  });
  b += `<rect x="20" y="360" width="1060" height="96" rx="10" fill="${C.soft}" stroke="#cfdbe3"/>`;
  b += text(36, 382, "SHARED BY EVERY MODULE", { size: 10, weight: 800, fill: C.muted });
  const shared = [["Top bar", "Guide · analyst · LOCAL WORKSPACE · SYNTHETIC DEMO · MODEL vN · OT DISCONNECTED"], ["Footer bar", "data mode · model · Groq offline · feeds not connected · Backup · Blank workspace"], ["Guided tour", "animated walk-through of the six stations (Guide button)"]];
  shared.forEach(([t, s], i) => { b += text(36, 404 + i * 18, t + ":", { size: 11, weight: 700 }) + text(130, 404 + i * 18, s, { size: 11, fill: C.muted }); });
  return svg(1100, 470, b, "PREDICT-OT module map");
}

export const DIAGRAMS = { architecture, processFlow, dataFlow, governance, forecastPipeline, moduleMap };
