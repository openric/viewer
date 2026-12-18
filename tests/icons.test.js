/*
 * Copyright (C) 2026 Johan Pieterse / Plain Sailing Information Systems
 * Email: johan@plainsailingisystems.co.za
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getIcon, getIconName, iconInk, ICONS, PHOSPHOR } from '../src/icons.js';

test('each kind has its Phosphor icon, the holder the bank', () => {
  assert.equal(getIconName({ type: 'rico:Person' }), 'user-circle');
  assert.equal(getIconName({ type: 'rico:RecordSet' }), 'archive');
  assert.equal(getIconName({ type: 'rico:CorporateBody' }), 'buildings');
  assert.equal(getIconName({ type: 'rico:CorporateBody', shape: 'octagon' }), 'bank');
  assert.equal(getIconName({ type: 'rico:DateRange' }), 'calendar-blank');
  assert.equal(getIconName({ type: 'rico:Language' }), null);
  for (const name of new Set(Object.values(ICONS))) assert.ok(PHOSPHOR[name], name);
});

test('the ink keeps 3:1 against the fill: dark on yellow, white on red', () => {
  assert.equal(iconInk('#ffc107'), '#0f2328');
  assert.equal(iconInk('#dc3545'), '#ffffff');
  assert.equal(iconInk('#6f42c1'), '#ffffff');
});

test('the icon is an SVG data URI in that ink, or null', () => {
  const uri = decodeURIComponent(getIcon({ type: 'rico:Person' }, '#dc3545'));
  assert.match(uri, /^data:image\/svg\+xml;utf8,<svg /);
  assert.match(uri, /fill="#ffffff"/);
  assert.equal(getIcon({ type: 'rico:Language' }, '#0d6efd'), null);
});
