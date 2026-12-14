import { useEffect, useState, type FormEvent } from "react";
import { labelFor } from "../nav";
import { SIM_STEPS, SPEEDS, useSimulation, type SimMetrics, type StepState } from "../store/simulation";
import { useData } from "../store/workspace";

/** Button that opens the simulation (or re-opens a running one). */
export function RunSimulationButton({ variant = "small" }: { variant?: "small" | "large" }) {
  const status = useSimulation((state) => state.status);
  const openSetup = useSimulation((state) => state.openSetup);
  const live = status === "running" || status === "paused" || status === "waiting";
  return (
    <button
      className={`btn ${variant === "small" ? "small" : ""} sim-launch${live ? " live" : ""}`}
      type="button"
      onClick={openSetup}
      title="Play the whole workflow step by step on this workspace"
    >
      <span className="sim-dot" aria-hidden="true" />
      {live ? "Simulating" : "Run simulation"}
    </button>
  );
}

export function Simulation() {
  const status = useSimulation((state) => state.status);
  const minimized = useSimulation((state) => state.minimized);
  const live = status === "running" || status === "paused" || status === "waiting";
  const consoleOpen = status !== "idle" && status !== "setup" && !minimized;
  useEffect(() => {
    document.body.classList.toggle("simulating", consoleOpen);
    return () => document.body.classList.remove("simulating");
  }, [consoleOpen]);
  if (status === "idle") return null;
  if (status === "setup") return <SimulationSetup />;
  return (
    <>
      {live ? <div className="sim-progressline" aria-hidden="true" /> : null}
      <SimulationConsole />
    </>
  );
}

function SimulationSetup() {
  const data = useData();
  const start = useSimulation((state) => state.start);
  const close = useSimulation((state) => state.closeSetup);
  const hasSnapshot = useSimulation((state) => state.hasSnapshot);
  const scenarios = data.scenarios;
  const [scenarioId, setScenarioId] = useState(data.activeScenario || scenarios[0]?.id || "");
  const [speed, setSpeed] = useState(1);
  const [budget, setBudget] = useState(data.optimization.budget);
  const [hours, setHours] = useState(data.optimization.hours);
  const [humanGate, setHumanGate] = useState(true);
  const scenario = scenarios.find((item) => item.id === scenarioId);
  const asset = data.assets.find((item) => item.id === scenario?.asset);
  const service = data.services.find((item) => item.name === asset?.service);
  const ready = Boolean(scenario && asset && service);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready) start({ scenarioId, speed, budget, hours, humanGate });
  };

  return (
    <div className="modalback" role="presentation" onClick={close}>
      <form className="modal sim-setup" role="dialog" aria-modal="true" aria-labelledby="sim-title" onClick={(event) => event.stopPropagation()} onSubmit={submit}>
        <p className="sim-kicker">Run simulation</p>
        <h3 id="sim-title">Watch one scenario travel the whole system</h3>
        <p>
          The simulation uses the real modules: it forecasts, optimises, submits for review, builds the playbook, rehearses, validates, reports and explains,
          moving through each page as it works. Nothing leaves this browser and no OT device is touched.
        </p>
        {scenarios.length ? (
          <div className="formgrid" style={{ marginTop: 14 }}>
            <div className="field full">
              <label htmlFor="sim-scenario">Scenario</label>
              <select id="sim-scenario" value={scenarioId} onChange={(event) => setScenarioId(event.target.value)}>
                {scenarios.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.name}</option>)}
              </select>
              <div className="tiny muted" style={{ marginTop: 5 }}>
                {asset && service ? `${asset.id} ${asset.name} → ${service.name}, RTO ${service.rto} h` : "This scenario's asset has no linked critical service. Fix it in the Asset Registry first."}
              </div>
            </div>
            <div className="field">
              <label htmlFor="sim-budget">Budget ($ thousands)</label>
              <input id="sim-budget" type="number" min={0} max={1000} value={budget} onChange={(event) => setBudget(Number(event.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="sim-hours">Team-hours</label>
              <input id="sim-hours" type="number" min={0} max={1000} value={hours} onChange={(event) => setHours(Number(event.target.value))} />
            </div>
            <div className="field full">
              <label>Speed</label>
              <div className="tabs">
                {SPEEDS.map((value) => (
                  <button key={value} type="button" className={value === speed ? "tab active" : "tab"} onClick={() => setSpeed(value)}>{value}×</button>
                ))}
              </div>
            </div>
            <label className="checkline sim-gate">
              <input type="checkbox" checked={humanGate} onChange={(event) => setHumanGate(event.target.checked)} />
              <span>
                <strong>Stop at the human gate for my decision</strong>
                <span className="tiny muted" style={{ display: "block" }}>
                  Recommended. If unticked, the simulation approves on its own, and the audit trail records it as a simulation approval, never as yours.
                </span>
              </span>
            </label>
          </div>
        ) : (
          <div className="note warn" style={{ marginTop: 14 }}>This workspace has no scenarios. Create one in the Scenario Laboratory, or load the demo workspace.</div>
        )}
        <div className="note" style={{ marginTop: 14 }}>
          {hasSnapshot
            ? "Results from an earlier run are still pending. Discarding at the end returns to the workspace as it was before the first run."
            : "Your workspace is snapshotted first. At the end you can keep the results or discard the run and restore the snapshot."}
        </div>
        <div className="toolbar" style={{ marginBottom: 0, justifyContent: "flex-end" }}>
          <button className="btn" type="button" onClick={close}>Cancel</button>
          <button className="btn primary" type="submit" disabled={!ready}>▶ Start simulation</button>
        </div>
      </form>
    </div>
  );
}

const ICON: Record<StepState, string> = { pending: "", active: "", waiting: "!", done: "✓", failed: "✕", skipped: "–" };

function SimulationConsole() {
  const sim = useSimulation();
  const live = sim.status === "running" || sim.status === "paused" || sim.status === "waiting";
  const finished = sim.status === "done" || sim.status === "failed" || sim.status === "stopped";
  const doneCount = sim.steps.filter((step) => step.state === "done").length;
  const pct = Math.round((doneCount / SIM_STEPS.length) * 100);
  const current = SIM_STEPS[sim.stepIndex];
  const speed = sim.options?.speed ?? 1;
  const elapsed = useElapsed(sim.startedAt, live);

  if (sim.minimized) {
    return (
      <button className={`sim-mini ${sim.status}`} type="button" onClick={() => sim.setMinimized(false)}>
        <span className="sim-dot" aria-hidden="true" />
        Simulation · {finished ? statusLabel(sim.status) : `${sim.stepIndex + 1}/${SIM_STEPS.length} ${current.station}`}
        {sim.status === "waiting" ? <b> · your decision</b> : null}
      </button>
    );
  }

  return (
    <aside className={`sim-console ${sim.status}`} aria-label="Simulation console" aria-live="polite">
      <header className="sim-head">
        <div>
          <p className="sim-kicker">Simulation · {sim.options?.scenarioId}</p>
          <strong>{finished ? statusLabel(sim.status) : `${current.station} · ${current.title}`}</strong>
        </div>
        <div className="sim-head-actions">
          <span className={`sim-status ${sim.status}`}>{statusLabel(sim.status)}</span>
          <button className="sim-icon" type="button" onClick={() => sim.setMinimized(true)} aria-label="Minimise">—</button>
        </div>
      </header>

      <div className="sim-bar"><span style={{ width: `${pct}%` }} /></div>
      <div className="sim-sub tiny">
        <span>{doneCount}/{SIM_STEPS.length} steps · {elapsed}</span>
        <span>On page: {labelFor(current.page)}</span>
      </div>

      {sim.status === "waiting" ? (
        <div className="sim-callout">
          <strong>Your turn at the human gate</strong>
          {sim.message} The simulation continues when the decision is recorded.
        </div>
      ) : null}

      <Metrics m={sim.metrics} />

      <ol className="sim-steps">
        {SIM_STEPS.map((step, index) => {
          const run = sim.steps[index];
          return (
            <li key={step.id} className={run.state}>
              <span className="sim-step-icon" aria-hidden="true">{ICON[run.state]}</span>
              <div>
                <div className="sim-step-title"><em>{step.station}</em> {step.title}</div>
                {run.detail ? <div className="sim-step-detail">{run.detail}</div> : null}
              </div>
            </li>
          );
        })}
      </ol>

      {finished ? (
        <div className="sim-end">
          <p>{sim.outcome}</p>
          <div className="btnrow">
            <button className="btn primary" type="button" onClick={sim.keep}>Keep results</button>
            <button className="btn red" type="button" onClick={sim.discard}>Discard &amp; restore workspace</button>
            <button className="btn" type="button" onClick={sim.openSetup}>Run again</button>
          </div>
        </div>
      ) : (
        <div className="sim-controls">
          {sim.status === "paused" ? (
            <>
              <button className="btn small primary" type="button" onClick={sim.resume}>▶ Resume</button>
              <button className="btn small" type="button" onClick={sim.stepOnce}>Next step ⏭</button>
            </>
          ) : (
            <button className="btn small" type="button" onClick={sim.pause} disabled={sim.status === "waiting"}>❚❚ Pause</button>
          )}
          <div className="tabs sim-speed" role="group" aria-label="Speed">
            {SPEEDS.map((value) => (
              <button key={value} type="button" className={value === speed ? "tab active" : "tab"} onClick={() => sim.setSpeed(value)}>{value}×</button>
            ))}
          </div>
          <button className="btn small red" type="button" onClick={sim.stop}>■ Stop</button>
        </div>
      )}
    </aside>
  );
}

function Metrics({ m }: { m: SimMetrics }) {
  const cells: [string, string, string?][] = [
    ["Priority", m.priority === undefined ? "—" : `${m.priority}`, m.tier],
    ["Forecast", m.forecast === undefined ? "—" : `${m.forecast} h`, m.low === undefined ? undefined : `${m.low}–${m.high} h`],
    ["RTO", m.rto === undefined ? "—" : `${m.rto} h`, m.breach === undefined ? undefined : m.breach ? "breach" : "met"],
    ["Portfolio", m.cost === undefined ? "—" : `$${m.cost}k`, m.usedHours === undefined ? undefined : `${m.usedHours}/${m.hourLimit} h · ${m.actions} actions`],
    ["Tasks", m.tasksDone === undefined ? "—" : `${m.tasksDone}/${m.actions ?? "?"}`, undefined],
    ["Rehearsed", m.simulated === undefined ? "—" : `${m.simulated} h`, m.withinRto === undefined ? undefined : m.withinRto ? "within RTO" : "breach"],
    ["MAE", m.mae === undefined || m.mae === null ? "—" : `${m.mae.toFixed(2)} h`, m.exercises ? `${m.exercises} exercise${m.exercises === 1 ? "" : "s"}` : undefined],
  ];
  return (
    <div className="sim-metrics">
      {cells.map(([label, value, foot]) => (
        <div key={label} className={value === "—" ? "" : "on"}>
          <span>{label}</span>
          <b className={foot === "breach" ? "bad" : undefined}>{value}</b>
          {foot ? <small className={foot === "breach" ? "bad" : undefined}>{foot}</small> : null}
        </div>
      ))}
    </div>
  );
}

function statusLabel(status: string) {
  return (
    { running: "Running", paused: "Paused", waiting: "Awaiting decision", done: "Finished", failed: "Stopped with an error", stopped: "Stopped", setup: "Setup", idle: "Idle" } as Record<string, string>
  )[status];
}

function useElapsed(startedAt: number, live: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [live]);
  if (!startedAt) return "0s";
  const seconds = Math.max(0, Math.round((now - startedAt) / 1000));
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}
