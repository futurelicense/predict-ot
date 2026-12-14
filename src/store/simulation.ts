import { create } from "zustand";
import { exerciseError } from "../domain/forecast";
import { riskTier, riskValue } from "../domain/risk";
import type { WorkspaceData } from "../domain/types";
import type { PageId } from "../nav";
import { useSession } from "./session";
import { useUi } from "./ui";
import { setActorOverride, useWorkspace } from "./workspace";

/*
 * Run Simulation: plays the whole PREDICT-OT workflow on the live workspace,
 * step by step, by calling the same store actions a person would. Every page
 * updates as it happens. The workspace is snapshotted first so the run can be
 * discarded afterwards.
 */

export type SimStatus = "idle" | "setup" | "running" | "paused" | "waiting" | "done" | "failed" | "stopped";
export type StepState = "pending" | "active" | "waiting" | "done" | "failed" | "skipped";

export interface SimStepDef {
  id: string;
  station: string;
  title: string;
  page: PageId;
}

export const SIM_STEPS: SimStepDef[] = [
  { id: "assess", station: "01 Assess", title: "Read the asset and its service", page: "assets" },
  { id: "model", station: "02 Model", title: "Score the priority index", page: "risk" },
  { id: "scenario", station: "03 Scenario", title: "Activate the disruption scenario", page: "scenarios" },
  { id: "forecast", station: "04 Predict", title: "Forecast recovery against the RTO", page: "forecast" },
  { id: "optimize", station: "05 Optimise", title: "Select the recovery portfolio", page: "optimize" },
  { id: "submit", station: "06 Approve", title: "Submit the portfolio for review", page: "governance" },
  { id: "decide", station: "06 Approve", title: "Decision at the human gate", page: "governance" },
  { id: "playbook", station: "07 Playbook", title: "Create the playbook and work the tasks", page: "playbooks" },
  { id: "exercise", station: "08 Rehearse", title: "Record the rehearsal outcome", page: "exercises" },
  { id: "validate", station: "09 Validate", title: "Measure forecast error", page: "validation" },
  { id: "report", station: "09 Report", title: "Generate the evidence report", page: "reports" },
  { id: "explain", station: "AI", title: "Explain the result offline", page: "copilot" },
];

export const SPEEDS = [0.5, 1, 2, 4] as const;

export interface SimOptions {
  scenarioId: string;
  speed: number;
  budget: number;
  hours: number;
  /** Stop at the approval gate and wait for the person's own decision. */
  humanGate: boolean;
}

export interface SimMetrics {
  asset?: string;
  service?: string;
  priority?: number;
  tier?: string;
  forecast?: number;
  low?: number;
  high?: number;
  rto?: number;
  breach?: boolean;
  cost?: number;
  budget?: number;
  usedHours?: number;
  hourLimit?: number;
  benefit?: number;
  actions?: number;
  tasksDone?: number;
  simulated?: number;
  withinRto?: boolean;
  mae?: number | null;
  exercises?: number;
}

export interface SimStepRun {
  state: StepState;
  detail: string;
}

interface SimState {
  status: SimStatus;
  options: SimOptions | null;
  stepIndex: number;
  steps: SimStepRun[];
  metrics: SimMetrics;
  message: string;
  outcome: string;
  minimized: boolean;
  hasSnapshot: boolean;
  startedAt: number;
  openSetup: () => void;
  closeSetup: () => void;
  start: (options: SimOptions) => void;
  pause: () => void;
  resume: () => void;
  stepOnce: () => void;
  setSpeed: (speed: number) => void;
  stop: () => void;
  keep: () => void;
  discard: () => void;
  setMinimized: (value: boolean) => void;
}

class Cancelled extends Error {}

const AUTO_RATIONALE =
  "Simulation auto-approval: recorded only to demonstrate the workflow end to end. This is not a human decision.";

let token = 0;
let snapshot: WorkspaceData | null = null;
let singleStep = false;

const freshSteps = (): SimStepRun[] => SIM_STEPS.map(() => ({ state: "pending", detail: "" }));

export const useSimulation = create<SimState>((set, get) => {
  const patchStep = (index: number, patch: Partial<SimStepRun>) =>
    set((state) => ({ steps: state.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)) }));
  const metric = (patch: SimMetrics) => set((state) => ({ metrics: { ...state.metrics, ...patch } }));

  /** Wait `ms` (scaled by speed), honouring pause and cancellation. */
  async function wait(ms: number, my: number) {
    let left = ms;
    while (left > 0) {
      if (my !== token) throw new Cancelled();
      if (get().status === "paused") {
        await sleep(120);
        continue;
      }
      const slice = 80;
      await sleep(slice);
      left -= slice * (get().options?.speed ?? 1);
    }
    if (my !== token) throw new Cancelled();
  }

  /** Wait until the reviewer has decided, without a time limit. */
  async function waitForDecision(reviewId: string, my: number) {
    for (;;) {
      if (my !== token) throw new Cancelled();
      const review = useWorkspace.getState().data.reviews.find((item) => item.id === reviewId);
      if (!review) throw new Error("The review was removed from the workspace.");
      if (review.status !== "Under Review") return review;
      await sleep(200);
    }
  }

  const ws = () => useWorkspace.getState();
  const data = () => useWorkspace.getState().data;
  const go = (page: PageId) => useUi.getState().go(page);

  async function run(my: number) {
    const options = get().options!;
    const scenario = data().scenarios.find((item) => item.id === options.scenarioId);
    const ids: { portfolio?: string; review?: string; playbook?: string } = {};
    const steps: Record<string, () => Promise<string>> = {
      assess: async () => {
        if (!scenario) throw new Error("The selected scenario is no longer in this workspace.");
        const asset = data().assets.find((item) => item.id === scenario.asset);
        if (!asset) throw new Error(`Asset ${scenario.asset} is not registered.`);
        const service = data().services.find((item) => item.name === asset.service);
        if (!service) throw new Error(`Asset ${asset.id} has no linked critical service.`);
        useUi.getState().setSelectedAsset(asset.id);
        metric({ asset: asset.id, service: service.name, rto: service.rto });
        return `${asset.id} · ${asset.name} supports ${service.name} (RTO ${service.rto} h).`;
      },
      model: async () => {
        const asset = data().assets.find((item) => item.id === scenario!.asset)!;
        const priority = riskValue(asset, data().model);
        const tier = riskTier(priority);
        metric({ priority, tier });
        return `Priority index ${priority}/100, ${tier} (model v${data().model.version}).`;
      },
      scenario: async () => {
        ws().setActiveScenario(scenario!.id);
        if (data().activeScenario !== scenario!.id) throw new Error("The scenario could not be activated.");
        return `${scenario!.id} active: severity ${scenario!.severity}, likelihood ${scenario!.likelihood}, ${scenario!.duration} h unmitigated, readiness ${scenario!.recovery}/10.`;
      },
      forecast: async () => {
        const before = data().forecastRuns[0]?.id;
        ws().runForecast();
        const run = data().forecastRuns[0];
        if (!run || run.id === before) throw new Error("The forecast was refused. Check that the asset is linked to a service.");
        metric({ forecast: run.hours, low: run.low, high: run.high, breach: run.breach });
        const gap = +(run.hours - (get().metrics.rto ?? 0)).toFixed(1);
        return `${run.id}: ${run.hours} h (band ${run.low}–${run.high} h). ${run.breach ? `RTO missed by ${gap} h.` : "Within the RTO."}`;
      },
      optimize: async () => {
        const before = data().optimRuns[0]?.id;
        ws().optimize(options.budget, options.hours);
        const run = data().optimRuns[0];
        if (!run || run.id === before) throw new Error("The optimiser did not produce a portfolio.");
        if (!run.selected.length) throw new Error(`No action fits $${options.budget}k and ${options.hours} team-hours. Raise a limit and run again.`);
        ids.portfolio = run.id;
        metric({ cost: run.cost, budget: run.budget, usedHours: run.hours, hourLimit: run.hourLimit, benefit: run.benefit, actions: run.selected.length });
        return `${run.id}: ${run.selected.join(", ")} · $${run.cost}k of $${run.budget}k · ${run.hours}/${run.hourLimit} h · benefit ${run.benefit}.`;
      },
      submit: async () => {
        ws().submitReview();
        const review = data().reviews.find((item) => item.portfolio === ids.portfolio);
        if (!review) throw new Error("The portfolio could not be submitted for review.");
        ids.review = review.id;
        go("governance");
        return `${review.id} is in the human review queue (Under Review).`;
      },
      decide: async () => {
        const index = SIM_STEPS.findIndex((step) => step.id === "decide");
        if (options.humanGate) {
          // The person decides: their name goes on the audit event, not the simulation's.
          setActorOverride(null);
          set({ status: "waiting", message: "Your decision: Approve or Reject the submission in the review queue, with a rationale." });
          patchStep(index, { state: "waiting", detail: "Waiting for your decision in the review queue…" });
          const review = await waitForDecision(ids.review!, my);
          setActorOverride(simActor());
          set({ status: "running", message: "" });
          if (review.status === "Rejected") return `REJECTED · “${review.reason}”`;
          return `Approved by you · “${review.reason}”`;
        }
        ws().decide(ids.review!, "Approved", AUTO_RATIONALE);
        const review = data().reviews.find((item) => item.id === ids.review);
        if (review?.status !== "Approved") throw new Error("The decision could not be recorded.");
        return "Auto-approved by the simulation (labelled as such in the audit trail).";
      },
      playbook: async () => {
        ws().createPlaybook();
        const playbook = data().playbooks.find((item) => item.review === ids.review);
        if (!playbook) throw new Error("The playbook could not be created from this approval.");
        ids.playbook = playbook.id;
        go("playbooks");
        metric({ tasksDone: 0 });
        const index = SIM_STEPS.findIndex((step) => step.id === "playbook");
        for (const [n, task] of playbook.tasks.entries()) {
          await wait(750, my);
          ws().toggleTask(playbook.id, task.id);
          const name = data().actions.find((item) => item.id === task.id)?.name ?? task.id;
          metric({ tasksDone: n + 1 });
          patchStep(index, { detail: `${playbook.id}: task ${n + 1}/${playbook.tasks.length} done, ${name}.` });
        }
        const done = data().playbooks.find((item) => item.id === playbook.id);
        if (done?.status !== "Completed") throw new Error("Not every playbook task could be completed.");
        return `${playbook.id}: all ${playbook.tasks.length} tasks completed (simulation only, no device touched).`;
      },
      exercise: async () => {
        ws().recordExercise(ids.playbook!);
        const exercise = data().exercises.find((item) => item.playbook === ids.playbook);
        if (!exercise) throw new Error("The exercise outcome could not be recorded.");
        metric({ simulated: exercise.simulatedRecovery, withinRto: exercise.withinRto });
        return `${exercise.id}: forecast ${exercise.forecastHours} h → rehearsed ${exercise.simulatedRecovery} h vs RTO ${exercise.serviceRto} h · ${exercise.withinRto ? "within RTO" : "still a breach"}.`;
      },
      validate: async () => {
        const all = data().exercises;
        const { mae, rmse } = exerciseError(all);
        metric({ mae, exercises: all.length });
        return mae === null ? "No exercises to evaluate." : `MAE ${mae.toFixed(2)} h · RMSE ${rmse!.toFixed(2)} h over ${all.length} exercise${all.length === 1 ? "" : "s"}.`;
      },
      report: async () => {
        const before = data().reports[0]?.id;
        useUi.getState().setReportType("Scenario evaluation");
        ws().generateReport("Scenario evaluation");
        const report = data().reports[0];
        if (!report || report.id === before) throw new Error("The report could not be generated.");
        return `${report.id}: Scenario evaluation report built from the stored records.`;
      },
      explain: async () => {
        ws().ask("Explain the latest forecast and RTO gap");
        return "Offline explanation written from the workspace (nothing sent to an external AI).";
      },
    };

    for (let index = 0; index < SIM_STEPS.length; index += 1) {
      const def = SIM_STEPS[index];
      set({ stepIndex: index });
      patchStep(index, { state: "active", detail: "Working…" });
      if (def.id !== "submit") go(def.page);
      await wait(900, my);
      let detail: string;
      try {
        detail = await steps[def.id]();
      } catch (error) {
        if (error instanceof Cancelled) throw error;
        const message = error instanceof Error ? error.message : "Unknown error";
        patchStep(index, { state: "failed", detail: message });
        set({ status: "failed", outcome: `Stopped at ${def.station}: ${message}` });
        return;
      }
      patchStep(index, { state: "done", detail });
      if (def.id === "decide" && detail.startsWith("REJECTED")) {
        set((state) => ({
          steps: state.steps.map((step, i) => (i > index ? { state: "skipped", detail: "Not reached: the portfolio was rejected." } : step)),
          status: "done",
          outcome: "Rejected at the human gate. In practice: change the budget or team-hours and re-optimise.",
        }));
        return;
      }
      await wait(1300, my);
      if (singleStep) {
        singleStep = false;
        set({ status: "paused" });
      }
    }
    const m = get().metrics;
    set({
      status: "done",
      outcome:
        m.withinRto === undefined
          ? "Simulation complete."
          : m.withinRto
            ? `Complete. The rehearsal (${m.simulated} h) met the ${m.rto} h objective.`
            : `Complete. The rehearsal (${m.simulated} h) still misses the ${m.rto} h objective: preparation alone does not close this gap.`,
    });
  }

  return {
    status: "idle",
    options: null,
    stepIndex: 0,
    steps: freshSteps(),
    metrics: {},
    message: "",
    outcome: "",
    minimized: false,
    hasSnapshot: false,
    startedAt: 0,
    openSetup: () => {
      const status = get().status;
      if (status === "running" || status === "paused" || status === "waiting") return set({ minimized: false });
      set({ status: "setup" });
    },
    closeSetup: () => set({ status: snapshot ? "done" : "idle" }),
    start: (options) => {
      token += 1;
      const my = token;
      singleStep = false;
      // Keep the earliest snapshot if an earlier run was neither kept nor discarded,
      // so "Discard" always returns to the workspace as it was before simulating.
      snapshot ??= structuredClone(useWorkspace.getState().data);
      useUi.getState().closeTour();
      setActorOverride(simActor());
      set({
        status: "running",
        options,
        stepIndex: 0,
        steps: freshSteps(),
        metrics: {},
        message: "",
        outcome: "",
        minimized: false,
        hasSnapshot: true,
        startedAt: Date.now(),
      });
      run(my)
        .catch((error) => {
          if (!(error instanceof Cancelled)) set({ status: "failed", outcome: error instanceof Error ? error.message : "Simulation error" });
        })
        .finally(() => {
          if (my === token) setActorOverride(null);
        });
    },
    pause: () => {
      if (get().status === "running") set({ status: "paused" });
    },
    resume: () => {
      singleStep = false;
      if (get().status === "paused") set({ status: "running" });
    },
    stepOnce: () => {
      if (get().status !== "paused") return;
      singleStep = true;
      set({ status: "running" });
    },
    setSpeed: (speed) => set((state) => (state.options ? { options: { ...state.options, speed } } : {})),
    stop: () => {
      token += 1;
      setActorOverride(null);
      set((state) => ({
        status: "stopped",
        outcome: "Stopped. The steps already completed stay in the workspace unless you discard the run.",
        steps: state.steps.map((step) => (step.state === "active" || step.state === "waiting" ? { state: "skipped", detail: "Stopped." } : step)),
      }));
    },
    keep: () => {
      snapshot = null;
      set({ status: "idle", hasSnapshot: false, steps: freshSteps(), metrics: {} });
      useUi.getState().notify("Simulation results kept in the workspace");
    },
    discard: () => {
      if (snapshot) useWorkspace.setState({ data: snapshot });
      snapshot = null;
      set({ status: "idle", hasSnapshot: false, steps: freshSteps(), metrics: {} });
      useUi.getState().go("command");
      useUi.getState().notify("Simulation discarded. The workspace is back to how it was before the run.");
    },
    setMinimized: (minimized) => set({ minimized }),
  };
});

function simActor() {
  const name = useSession.getState().session?.name;
  return name ? `Simulation · ${name}` : "Simulation";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
