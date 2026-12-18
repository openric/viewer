/*
 * Copyright (C) 2026 Johan Pieterse / Plain Sailing Information Systems
 * Email: johan@plainsailingisystems.co.za
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { getColour, getShape } from './colours.js';
import { getIcon } from './icons.js';
import { fromSubgraph } from './adapt-subgraph.js';
import { resolveTooltip } from './tooltip.js';

/**
 * Initialise a 2D Cytoscape graph.
 *
 * Requires `cytoscape` to be resolvable — either as an ES import
 * (passed via `options.cytoscape`) or present on `window.cytoscape`.
 *
 * Options:
 *   onNodeClick(data)       — click handler, called with node data
 *   onNodeHover(data|null)  — optional hover handler, in addition to tooltip
 *   tooltip                 — true|false|{render: fn}. Default: true.
 *   focus                   — id of the node drawn larger, at the centre of attention (v0.5.0)
 *   layout                  — a Cytoscape layout object, in place of the default force layout (v0.5.0).
 *                             A node with numeric x and y is placed there when no layout is given.
 *   edgeFontSize            — font size of the lines' names (default '8px', v0.5.0)
 *   icons                   — false to leave out the Phosphor icon inside each node (default true, v0.7.0)
 *
 * A node may carry `shape` (a Cytoscape shape name) to override the shape of its type, and an
 * edge `style: 'dashed'` for a line that shows a shared context rather than a relation (v0.5.0).
 */
export function init2D(container, graphData, options = {}) {
  const { nodes, edges } = fromSubgraph(graphData);
  if (!nodes.length) return null;

  const cy = options.cytoscape || (typeof window !== 'undefined' && window.cytoscape);
  if (!cy) {
    console.error('[openric-viewer] cytoscape not found. Pass via options.cytoscape or load cytoscape.min.js before the viewer.');
    return null;
  }

  const nodeSize = options.nodeSize || 28;
  const fontSize = options.fontSize || '10px';
  const maxLabelLen = options.maxLabelLen || 30;

  const elements = [];
  for (const node of nodes) {
    elements.push({
      data: {
        id: node.id,
        label: node.label ? String(node.label).substring(0, maxLabelLen) : 'Unknown',
        type: node.type,
        colour: getColour(node), // pass whole node — dual-read across spec v0.37 boundary
        shape: getShape(node),
        icon: options.icons === false ? null : getIcon({ ...node, shape: getShape(node) }, getColour(node)),
        size: node.id === options.focus ? Math.round(nodeSize * 1.6) : nodeSize,
        atomUrl: node.atomUrl || null,
      },
      ...(Number.isFinite(node.x) && Number.isFinite(node.y) ? { position: { x: node.x, y: node.y } } : {}),
    });
  }
  edges.forEach((edge, idx) => {
    elements.push({
      data: {
        id: `e${idx}`,
        source: edge.source,
        target: edge.target,
        label: edge.style === 'dashed' ? '' : (edge.label || edge.predicate || ''),
        dashed: edge.style === 'dashed',
      },
    });
  });

  try {
    const instance = cy({
      container,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(colour)',
            label: 'data(label)',
            color: '#eee',
            'font-size': fontSize,
            'text-valign': 'bottom',
            'text-margin-y': '5px',
            shape: 'data(shape)',
            width: 'data(size)',
            height: 'data(size)',
            'text-wrap': 'ellipsis',
            'text-max-width': '120px',
          },
        },
        {
          selector: 'node[icon]',
          style: { 'background-image': 'data(icon)', 'background-width': '58%', 'background-height': '58%', 'background-clip': 'none' },
        },
        {
          selector: 'edge',
          style: {
            width: 1,
            'line-color': '#6b7280',
            'target-arrow-color': '#6b7280',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            label: 'data(label)',
            'font-size': options.edgeFontSize || '8px',
            color: '#9ca3af',
            'text-rotation': 'autorotate',
            'text-background-color': '#0f2328',
            'text-background-opacity': 0.7,
            'text-background-padding': '1px',
          },
        },
        {
          selector: 'edge[?dashed]',
          style: {
            'line-style': 'dashed',
            'line-color': '#9ca3af',
            'line-opacity': 0.75,
            'target-arrow-shape': 'none',
          },
        },
      ],
      layout: options.layout || (nodes.some(n => Number.isFinite(n.x) && Number.isFinite(n.y))
        ? { name: 'preset', padding: options.padding || 20 }
        : {
            name: 'cose',
            animate: false,
            nodeRepulsion: () => options.nodeRepulsion || 5000,
            idealEdgeLength: options.idealEdgeLength || 90,
            padding: options.padding || 20,
          }),
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
    });

    if (typeof options.onNodeClick === 'function') {
      instance.on('tap', 'node', (evt) => options.onNodeClick(evt.target.data()));
    }

    // Hover tooltip (v0.2.0). Render from the raw subgraph node so we keep
    // the untruncated label + any extras the API returned.
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    const tooltip = resolveTooltip(options.tooltip);
    if (tooltip) {
      let lastMouse = { x: 0, y: 0 };
      const track = (e) => { lastMouse = { x: e.clientX, y: e.clientY }; };
      window.addEventListener('mousemove', track);

      instance.on('mouseover', 'node', (evt) => {
        const id = evt.target.data('id');
        const src = nodeById.get(id) || evt.target.data();
        tooltip.show(lastMouse.x, lastMouse.y, src);
        if (typeof options.onNodeHover === 'function') options.onNodeHover(src);
      });
      instance.on('mouseout', 'node', () => {
        tooltip.hide();
        if (typeof options.onNodeHover === 'function') options.onNodeHover(null);
      });

      const origDestroy = instance.destroy.bind(instance);
      instance.destroy = () => {
        window.removeEventListener('mousemove', track);
        tooltip.remove();
        return origDestroy();
      };
    }

    return instance;
  } catch (e) {
    console.error('[openric-viewer] 2D init error:', e);
    return null;
  }
}
