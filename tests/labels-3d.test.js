/*
 * Copyright (C) 2026 Johan Pieterse / Plain Sailing Information Systems
 * Email: johan@plainsailingisystems.co.za
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { init3D } from '../src/viewer-3d.js';

// A stand-in for 3d-force-graph that keeps what each setter was given.
test('a name is shown as it is written in 3D', () => {
  const set = {};
  const graph = new Proxy({}, { get: (_, name) => (value) => { set[name] = value; return graph; } });
  init3D({ clientWidth: 1, clientHeight: 1 }, { nodes: [{ id: 'a', label: 'a <b>' }], edges: [] }, { ForceGraph3D: () => () => graph });
  assert.equal(set.nodeLabel({ name: '<b>x</b>' }), '&lt;b&gt;x&lt;/b&gt;');
  assert.equal(set.linkLabel({ label: '<b>x</b>' }), '&lt;b&gt;x&lt;/b&gt;');
});
