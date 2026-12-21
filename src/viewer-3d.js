/*
 * Copyright (C) 2026 Johan Pieterse / Plain Sailing Information Systems
 * Email: johan@plainsailingisystems.co.za
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { escapeHtml } from './tooltip.js';
import { getColour, getShape } from './colours.js';
import { fromSubgraph } from './adapt-subgraph.js';
import { resolveTooltip } from './tooltip.js';

/**
 * A solid for each 2D shape, so 3D reads the same way (v0.6.0, after Heratio's RiC explorer, heratio#1806;
 * the octagon added for the holder). See https://openric.org/spec/graph-drawing.html section 4.
 */
export function shapeGeometry(THREE, shape, r) {
  switch (shape) {
    case 'round-rectangle': return new THREE.BoxGeometry(r * 1.5, r * 1.5, r * 1.5);
    case 'hexagon': return new THREE.CylinderGeometry(r, r, r * 1.2, 6);
    case 'octagon': return new THREE.CylinderGeometry(r, r, r * 1.2, 8);
    case 'pentagon': return new THREE.CylinderGeometry(r, r, r * 1.2, 5);
    case 'diamond': return new THREE.OctahedronGeometry(r * 1.1);
    case 'triangle': return new THREE.ConeGeometry(r, r * 1.8, 3);
    case 'barrel': return new THREE.CylinderGeometry(r * 0.8, r * 0.8, r * 1.6, 16);
    case 'tag': return new THREE.DodecahedronGeometry(r);
    default: return new THREE.SphereGeometry(r, 16, 12);
  }
}

/**
 * Initialise a 3D ForceGraph3D viewer.
 *
 * Requires `3d-force-graph` and `three-spritetext` resolvable via
 * `options.ForceGraph3D` / `options.SpriteText` or on `window`.
 *
 * With three.js resolvable (`options.THREE` or `window.THREE`), each node is a solid of its shape
 * (getShape) and colour with its name beneath, and shared-context links are dashed; without it,
 * each node is its name on a tag of its colour, as before v0.6.0.
 *
 * Options:
 *   focus                   — id of the node in focus, drawn larger with white edges
 *   onNodeClick(node)       — click handler, called with node data
 *   onNodeHover(node)       — optional hover handler, in addition to tooltip
 *   tooltip                 — true|false|{render: fn}. Default: true.
 */
export function init3D(container, graphData, options = {}) {
  const { nodes, edges } = fromSubgraph(graphData);
  if (!nodes.length) return null;

  const ForceGraph3D =
    options.ForceGraph3D ||
    (typeof window !== 'undefined' && window.ForceGraph3D);
  const SpriteText =
    options.SpriteText ||
    (typeof window !== 'undefined' && window.SpriteText);
  const THREE = options.THREE || (typeof window !== 'undefined' && window.THREE) || null;

  if (!ForceGraph3D) {
    console.error('[openric-viewer] ForceGraph3D not found. Pass via options.ForceGraph3D or load 3d-force-graph before the viewer.');
    return null;
  }

  const mappedNodes = nodes.map((n) => ({
    id: n.id,
    name: n.label || 'Unknown',
    colour: getColour(n), // pass whole node — dual-read across spec v0.37 boundary
    val: 1,
    shape: getShape(n),
    focus: options.focus != null && n.id === options.focus,
    type: n.type,
    atomUrl: n.atomUrl || null,
  }));
  const mappedLinks = edges.map((e) => ({
    source: e.source,
    target: e.target,
    label: e.label || e.predicate || '',
    dashed: e.style === 'dashed',
  }));

  try {
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 500;

    const graph = ForceGraph3D()(container)
      .graphData({ nodes: mappedNodes, links: mappedLinks })
      .nodeColor('colour')
      .nodeVal('val')
      .nodeLabel((n) => escapeHtml(n.name))
      .nodeThreeObject((node) => {
        if (THREE) {
          const group = new THREE.Group();
          const r = node.focus ? 7 : 4;
          const mesh = new THREE.Mesh(shapeGeometry(THREE, node.shape, r), new THREE.MeshLambertMaterial({ color: node.colour }));
          if (node.focus) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })));
          group.add(mesh);
          if (SpriteText) {
            const label = new SpriteText(node.name.length > 22 ? `${node.name.substring(0, 22)}…` : node.name);
            label.color = '#ffffff';
            label.textHeight = node.focus ? 3.4 : 2.6;
            label.position.y = -(r + 4);
            group.add(label);
          }
          return group;
        }
        if (!SpriteText) return undefined;
        const name = node.name.length > 18 ? `${node.name.substring(0, 18)}…` : node.name;
        const sprite = new SpriteText(name);
        sprite.color = '#ffffff';
        sprite.textHeight = 3;
        sprite.backgroundColor = node.colour;
        sprite.padding = 0.5;
        sprite.borderRadius = 1;
        return sprite;
      })
      .nodeThreeObjectExtend(false)
      // A shared-context line (v0.5.0) is fainter and carries no particle.
      .linkColor((l) => (l.dashed ? 'rgba(156,163,175,0.35)' : 'rgba(255,255,255,0.6)'))
      .linkDirectionalParticles((l) => (l.dashed ? 0 : 1))
      .linkDirectionalArrowLength((l) => (THREE && !l.dashed ? 3 : 0))
      .linkDirectionalArrowRelPos(0.9)
      // Shared-context links dashed, as in 2D (needs three.js).
      .linkThreeObject((l) => (THREE && l.dashed
        ? new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x9ca3af, dashSize: 3, gapSize: 2, transparent: true, opacity: 0.8 }))
        : null))
      .linkPositionUpdate((obj, pos, l) => {
        if (!THREE || !l.dashed || !obj) return false;
        obj.geometry.setFromPoints([new THREE.Vector3(pos.start.x, pos.start.y, pos.start.z), new THREE.Vector3(pos.end.x, pos.end.y, pos.end.z)]);
        obj.computeLineDistances();
        return true;
      })
      .linkLabel((l) => escapeHtml(l.label))
      .backgroundColor('#111827')
      .warmupTicks(THREE ? 150 : 0)
      .width(w)
      .height(h);

    // Seen head-on the depth disappears: once the layout has settled, look at the solids from an angle, fitted
    // (after Heratio's RiC explorer).
    if (THREE) {
      setTimeout(() => {
        const ns = graph.graphData().nodes;
        if (!ns.length || typeof graph.cameraPosition !== 'function') return;
        const c = { x: 0, y: 0, z: 0 };
        ns.forEach((n) => { c.x += (n.x || 0) / ns.length; c.y += (n.y || 0) / ns.length; c.z += (n.z || 0) / ns.length; });
        const r = Math.max(...ns.map((n) => Math.hypot((n.x || 0) - c.x, (n.y || 0) - c.y, (n.z || 0) - c.z))) + 10;
        const d = 1.6 * r, k = 1 / Math.hypot(0.55, 0.35, 0.75);
        graph.cameraPosition({ x: c.x + d * 0.55 * k, y: c.y + d * 0.35 * k, z: c.z + d * 0.75 * k }, c, 800);
      }, 1500);
    }

    if (typeof options.onNodeClick === 'function') {
      graph.onNodeClick((node) => {
        options.onNodeClick(node);
        const distance = 120;
        const dist = Math.hypot(node.x || 0, node.y || 0, node.z || 0) || 1;
        graph.cameraPosition(
          {
            x: ((node.x || 0) * (distance + dist)) / dist,
            y: ((node.y || 0) * (distance + dist)) / dist,
            z: ((node.z || 0) * (distance + dist)) / dist,
          },
          node,
          800,
        );
      });
    }

    // Hover tooltip (v0.2.0). Looks up the originating node from the raw
    // subgraph to render richer context than ForceGraph3D's view of the node.
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    const tooltip = resolveTooltip(options.tooltip);
    let track = null;
    if (tooltip) {
      let lastMouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      track = (e) => { lastMouse = { x: e.clientX, y: e.clientY }; };
      window.addEventListener('mousemove', track);

      graph.onNodeHover((node) => {
        if (node) {
          tooltip.show(lastMouse.x, lastMouse.y, nodeById.get(node.id) || node);
          if (typeof options.onNodeHover === 'function') options.onNodeHover(node);
        } else {
          tooltip.hide();
          if (typeof options.onNodeHover === 'function') options.onNodeHover(null);
        }
      });
    }

    // Same contract as the 2D view (audit VIEW-02): destroy() lets go of the
    // window listener, the tooltip, the animation loop and the WebGL scene.
    graph.destroy = () => {
      if (track) window.removeEventListener('mousemove', track);
      if (tooltip) tooltip.remove();
      if (typeof graph.pauseAnimation === 'function') graph.pauseAnimation();
      if (typeof graph._destructor === 'function') graph._destructor();
    };

    return graph;
  } catch (e) {
    console.error('[openric-viewer] 3D init error:', e);
    return null;
  }
}
