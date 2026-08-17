/**
 * The one runnable check. Covers the logic that would fail silently:
 * the shared simulation core (poster/worker agreement, graph structure) and the
 * external-link hardening plugin. Plain asserts, no framework.
 *
 *   node scripts/check.mjs
 */

import assert from 'node:assert/strict';
import { N, COLS, ROWS, layout, smallWorld, mulberry32 } from '../src/components/cascade-core.mjs';
import { rehypeSafeExternalLinks } from './rehype-safe-external-links.mjs';

// --- layout: deterministic, in range, and identical across calls -----------------
{
  const a = layout();
  const b = layout();
  assert.equal(a.xs.length, N);
  assert.deepEqual([...a.xs], [...b.xs], 'layout must be deterministic — the poster is the first frame');
  assert.deepEqual([...a.ys], [...b.ys], 'layout must be deterministic');

  for (let i = 0; i < N; i++) {
    assert.ok(a.xs[i] > -0.02 && a.xs[i] < 1.02, `x out of frame at ${i}`);
    assert.ok(a.ys[i] > -0.03 && a.ys[i] < 1.03, `y out of frame at ${i}`);
  }
  assert.equal(COLS * ROWS, N, 'grid must account for every agent');
}

// --- graph: CSR well-formed, undirected, and actually small-world ----------------
{
  const { offsets, neighbours } = smallWorld();
  assert.equal(offsets.length, N + 1);
  assert.equal(offsets[N], neighbours.length, 'CSR offsets must end at the buffer length');

  for (let i = 0; i < N; i++) {
    assert.ok(offsets[i + 1] >= offsets[i], 'CSR offsets must be non-decreasing');
    for (let n = offsets[i]; n < offsets[i + 1]; n++) {
      const j = neighbours[n];
      assert.ok(j >= 0 && j < N, `neighbour index ${j} out of range`);
      assert.notEqual(j, i, 'no self-edges — an agent must not read its own state as pressure');
    }
  }

  // Every agent must have neighbours, or its sell pressure is always zero and it can
  // never participate in a cascade.
  for (let i = 0; i < N; i++) {
    assert.ok(offsets[i + 1] - offsets[i] > 0, `agent ${i} is isolated`);
  }

  // Rewiring must actually produce some long-range edges; without them the lattice
  // never cascades, which is the failure the whole model is about.
  let longRange = 0;
  for (let i = 0; i < N; i++) {
    for (let n = offsets[i]; n < offsets[i + 1]; n++) {
      const hop = Math.abs(neighbours[n] - i);
      if (Math.min(hop, N - hop) > 8) longRange++;
    }
  }
  assert.ok(longRange > 0, 'no long-range edges: this is a pure lattice, not a small world');
}

// --- PRNG: same seed, same stream; different seed, different stream --------------
{
  const a = mulberry32(1);
  const b = mulberry32(1);
  const c = mulberry32(2);
  const first = a();
  assert.equal(first, b());
  assert.notEqual(first, c());
  assert.ok(first >= 0 && first < 1);
}

// --- external links: rel and target forced, internal links untouched -------------
{
  const tree = {
    type: 'root',
    children: [
      { type: 'element', tagName: 'a', properties: { href: 'https://example.com' }, children: [] },
      { type: 'element', tagName: 'a', properties: { href: '/work/sipp' }, children: [] },
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          { type: 'element', tagName: 'a', properties: { href: 'http://nested.example' }, children: [] },
        ],
      },
    ],
  };

  rehypeSafeExternalLinks()(tree);

  assert.deepEqual(tree.children[0].properties.rel, ['noopener', 'noreferrer']);
  assert.equal(tree.children[0].properties.target, '_blank');
  assert.equal(tree.children[1].properties.rel, undefined, 'internal links must not be rewritten');
  assert.deepEqual(tree.children[2].children[0].properties.rel, ['noopener', 'noreferrer'], 'nested links must be covered');
}

console.log('check: ok');
