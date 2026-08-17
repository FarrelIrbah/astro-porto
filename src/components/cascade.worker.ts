/**
 * Threshold-contagion simulation over a small-world graph.
 *
 * Runs off the main thread so scrolling and input never contend with the model. The
 * main thread only draws; it never computes a step. Everything here is allocation-free
 * after init — the state buffers are reused and the neighbour list is a flat CSR pair,
 * because per-tick allocation is what turns a steady step into an unpredictable one.
 */
import { N, SEED, mulberry32, layout, smallWorld } from './cascade-core.mjs';

/** The worker global is typed as Window under the DOM lib; narrow it once here. */
const post = (message: unknown): void =>
  (self as unknown as { postMessage(m: unknown): void }).postMessage(message);

const TICK_MS = 55;

const rand = mulberry32(SEED);
const { offsets, neighbours } = smallWorld();

const threshold = new Float32Array(N);
const patience = new Float32Array(N); // how fast an agent drifts back to holding
for (let i = 0; i < N; i++) {
  // Heterogeneous thresholds. A uniform population never cascades; the spread is the
  // whole mechanism, so it is the parameter that matters most.
  threshold[i] = Math.min(0.85, Math.max(0.08, 0.34 + (rand() - 0.5) * 0.42));
  patience[i] = 0.012 + rand() * 0.05;
}

let state = new Float32Array(N); // 0 hold … 1 sell
let next = new Float32Array(N);

let price = 0.5;
let velocity = 0;
let tick = 0;
let timer: ReturnType<typeof setInterval> | undefined;

function step(): void {
  let selling = 0;

  for (let i = 0; i < N; i++) {
    const from = offsets[i]!;
    const to = offsets[i + 1]!;
    let pressure = 0;
    for (let n = from; n < to; n++) pressure += state[neighbours[n]!]!;
    const degree = to - from;
    const share = degree > 0 ? pressure / degree : 0;

    // Double-buffered: every agent in a tick observes the same world state. Reading
    // already-updated neighbours turns one seller into a full cascade inside one step.
    const current = state[i]!;
    next[i] = share > threshold[i]! ? Math.min(1, current + 0.34) : Math.max(0, current - patience[i]!);
    selling += next[i]!;
  }

  // A rare exogenous shock keeps the system from settling into a flat line.
  if (tick % 190 === 0) {
    for (let s = 0; s < 6; s++) next[Math.floor(rand() * N)] = 1;
  }

  const swap = state;
  state = next;
  next = swap;

  // Price is an output, not an input: it follows the imbalance and mean-reverts.
  const imbalance = selling / N - 0.18;
  velocity = velocity * 0.86 - imbalance * 0.022 + (rand() - 0.5) * 0.0035;
  price = Math.min(0.97, Math.max(0.03, price + velocity));
  tick++;

  post({ state, price, share: selling / N });
}

self.onmessage = (event: MessageEvent<{ cmd: 'start' | 'stop' | 'layout' }>) => {
  const { cmd } = event.data;

  if (cmd === 'layout') {
    post({ layout: layout() });
    return;
  }
  if (cmd === 'start' && timer === undefined) timer = setInterval(step, TICK_MS);
  if (cmd === 'stop' && timer !== undefined) {
    clearInterval(timer);
    timer = undefined;
  }
};
