/*
 * Copyright (C) 2026 Johan Pieterse / Plain Sailing Information Systems
 * Email: johan@plainsailingisystems.co.za
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shapeGeometry } from '../src/viewer-3d.js';
import { SHAPES } from '../src/colours.js';

// A stand-in for three.js that records which geometry was asked for and with what.
const THREE = new Proxy({}, { get: (_, name) => function (...args) { this.kind = name; this.args = args; } });

test('every 2D shape has its own 3D solid, the octagon an eight-sided prism', () => {
  const g = (s) => shapeGeometry(THREE, s, 4);
  assert.equal(g('round-rectangle').kind, 'BoxGeometry');
  assert.deepEqual([g('hexagon').kind, g('hexagon').args[3]], ['CylinderGeometry', 6]);
  assert.deepEqual([g('octagon').kind, g('octagon').args[3]], ['CylinderGeometry', 8]);
  assert.deepEqual([g('pentagon').kind, g('pentagon').args[3]], ['CylinderGeometry', 5]);
  assert.equal(g('diamond').kind, 'OctahedronGeometry');
  assert.deepEqual([g('triangle').kind, g('triangle').args[2]], ['ConeGeometry', 3]);
  assert.equal(g('tag').kind, 'DodecahedronGeometry');
  assert.equal(g('ellipse').kind, 'SphereGeometry');
  for (const shape of new Set(Object.values(SHAPES))) assert.ok(g(shape).kind, shape);
});
