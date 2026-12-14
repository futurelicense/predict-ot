// Build the PREDICT-OT documentation PDFs.
// Usage: node docs/source/build.mjs   (needs playwright-core and Google Chrome / Chromium)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { DIAGRAMS } from "./diagrams.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS = join(HERE, "..");
const OUT = join(DOCS, "pdf");
const BUILD = join(HERE, "build");
mkdirSync(OUT, { recursive: true });
mkdirSync(BUILD, { recursive: true });
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const PW = process.env.PLAYWRIGHT_CORE || "playwright-core";
const { chromium } = await import(PW);

const css = readFileSync(join(HERE, "print.css"), "utf8");
const DATE = "8 December 2026";
const VERSION = "1.0";

const DOCS_LIST = [
  { src: "01-core-framework.html", out: "01_PREDICT-OT_Core_Framework_Document.pdf", title: "Core Framework Document", kicker: "Framework document", lead: "Problem, architecture and methodology, implementation process, use cases, inputs and outputs, limitations and expected impact of the PREDICT-OT cyber-resilience intelligence platform for operational technology." },
  { src: "02-process-flow.html", out: "02_PREDICT-OT_Technical_and_Process_Flow_Diagrams.pdf", title: "Technical & Process Flow Diagrams", kicker: "Diagram set with narrative", lead: "Six annotated diagrams that link every PREDICT-OT function: system architecture, end-to-end process, level-1 data flow, governance state machine, forecast computation and module map, each with a step-by-step reading guide.", landscape: true },
  { src: "03-methodology-white-paper.html", out: "03_PREDICT-OT_Methodology_White_Paper.pdf", title: "Methodology White Paper", kicker: "White paper", lead: "A transparent, auditable method for prioritising OT assets, forecasting service recovery against recovery-time objectives, optimising preparedness portfolios under budget and staffing limits, and governing the result with human approval." },
  { src: "04-user-guide.html", out: "04_PREDICT-OT_README_User_Guide.pdf", title: "README & User Guide", kicker: "User guide", lead: "Install, sign in and work through every module of PREDICT-OT, from registering an asset to exporting an evidence report, with screenshots of each step." },
  { src: "05-screenshots.html", out: "05_PREDICT-OT_Screenshot_Atlas.pdf", title: "Screenshot Atlas", kicker: "Screenshots", lead: "Captured from the running application (synthetic demonstration workspace) during one complete pass through the workflow: assess, model, predict, optimise, approve, rehearse, validate and report." },
];

function render(doc) {
  let body = readFileSync(join(HERE, doc.src), "utf8");
  let fig = 0;
  body = body.replace(/\{\{fig:(\w+)\|([^}]*)\}\}/g, (_, name, cap) => {
    fig += 1;
    if (!DIAGRAMS[name]) throw new Error(`Unknown diagram ${name}`);
    return `<figure>${DIAGRAMS[name]()}<figcaption><b>Figure ${fig}.</b> ${cap}</figcaption></figure>`;
  });
  body = body.replace(/\{\{shot:([\w-]+)\|([^}]*)\}\}/g, (_, file, cap) => {
    fig += 1;
    return `<figure><img class="shot" src="../../screenshots/${file}.png" alt="${cap.replace(/"/g, "")}"><figcaption><b>Figure ${fig}.</b> ${cap}</figcaption></figure>`;
  });
  // table of contents from h2
  const heads = [...body.matchAll(/<h2[^>]*>(?:<span class="num">([^<]*)<\/span>)?([^<]*)<\/h2>/g)];
  const toc = `<div class="toc"><h2>Contents</h2><ol>${heads.map(([, n, t]) => `<li><span>${n || ""}</span><span>${t.trim()}</span></li>`).join("")}</ol></div>`;
  body = body.replace("{{toc}}", toc);
  const landscapeCss = doc.landscape ? `@page { size: A4 landscape; margin: 13mm 14mm 15mm 14mm; } @page :first { margin: 0; }` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>PREDICT-OT | ${doc.title}</title><style>${css}${landscapeCss}</style></head>
<body class="${doc.landscape ? "landscape-doc" : ""}">
<div class="cover">
  <div class="brand"><i>⌁</i><span>PREDICT-OT<small>RESILIENCE INTELLIGENCE</small></span></div>
  <div>
    <div class="kicker">${doc.kicker}</div>
    <h1>${doc.title}</h1>
    <p class="lead">${doc.lead}</p>
  </div>
  <div>
    <table>
      <tr><td>Platform</td><td>PREDICT-OT: Cyber-Resilience Intelligence for Operational Technology</td></tr>
      <tr><td>Document</td><td>${doc.title}</td></tr>
      <tr><td>Version</td><td>${VERSION} · ${DATE}</td></tr>
      <tr><td>Build</td><td>predict-ot (React 19 · TypeScript · Vite 6 · Zustand 5)</td></tr>
      <tr><td>Status</td><td>Draft for review · research prototype</td></tr>
    </table>
    <p class="band">Synthetic demonstration data. PREDICT-OT has no live connection to industrial control systems; scores are prioritisation indices, not verified probabilities. All real-world interventions require authorised OT operators.</p>
  </div>
</div>
${body}
</body></html>`;
}

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const page = await browser.newPage();
const made = [];
for (const doc of DOCS_LIST) {
  const htmlPath = join(BUILD, doc.src);
  writeFileSync(htmlPath, render(doc));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  const pdfPath = join(OUT, doc.out);
  await page.pdf({
    path: pdfPath,
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="width:100%;font-family:Arial,sans-serif;font-size:7.5px;color:#7a8c9c;padding:0 14mm;display:flex;justify-content:space-between"><span>PREDICT-OT · ${doc.title} · v${VERSION}</span><span class="pageNumber"></span></div>`,
  });
  made.push(pdfPath);
  console.log("pdf", doc.out);
}
await browser.close();
try {
  execFileSync("pdfunite", [...made, join(OUT, "00_PREDICT-OT_Complete_Documentation_Pack.pdf")]);
  console.log("pdf 00_PREDICT-OT_Complete_Documentation_Pack.pdf");
} catch {
  console.log("pdfunite not available; skipped the combined pack");
}
