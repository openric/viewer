/*
 * Copyright (C) 2026 Johan Pieterse / Plain Sailing Information Systems
 * Email: johan@plainsailingisystems.co.za
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * mount(): an error message is shown as text, never parsed as HTML (audit
 * VIEW-01); a graph that cannot be drawn says so instead of leaving a blank
 * box (VIEW-03); every redraw and unmount destroys the previous instance
 * (VIEW-02).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mount } from '../src/index.js';

/** A container that records what is assigned to it. */
function fakeElement() {
  const el = { html: [], text: null };
  Object.defineProperty(el, 'innerHTML', { set(v) { el.html.push(v); }, get() { return ''; } });
  Object.defineProperty(el, 'textContent', { set(v) { el.text = v; }, get() { return el.text; } });
  return el;
}

const tick = () => new Promise((r) => setTimeout(r, 10));
const SERVER = 'https://example.org/api/ric/v1';

test('a server error with markup in it is shown as inert text', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 500, statusText: '<img src=x onerror=alert(1)>' });
  const el = fakeElement();
  mount(el, { server: SERVER, start: '/records/x' });
  await tick();

  assert.match(el.text, /<img src=x onerror=alert\(1\)>/);
  assert.ok(el.html.every((h) => !h.includes('<img')), 'no markup assigned to innerHTML');
});

test('a missing drawing library gives a message, not a blank box', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ nodes: [{ id: 'a', label: 'A', type: 'rico:Record' }], edges: [] }),
  });
  const el = fakeElement();
  mount(el, { server: SERVER, start: '/records/x' });
  await tick();

  assert.match(el.text, /2D graph could not be drawn/);
});

test('every redraw and unmount destroys the instance before', async () => {
  let made = 0;
  let destroyed = 0;
  const cytoscape = () => {
    made++;
    return { on() {}, destroy() { destroyed++; } };
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ nodes: [{ id: 'a', label: 'A', type: 'rico:Record' }], edges: [] }),
  });
  const el = fakeElement();
  const viewer = mount(el, { server: SERVER, start: '/records/x', libs: { cytoscape, tooltip: false } });
  await tick();
  await viewer.setRoot('/records/y');
  await viewer.setRoot('/records/z');
  viewer.unmount();

  assert.equal(made, 3);
  assert.equal(destroyed, 3);
});
