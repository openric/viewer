# @openric/viewer

Standalone 2D/3D graph viewer for **[OpenRiC](https://openric.org)**-conformant servers. Implementation-neutral: it drives any server that implements the OpenRiC Viewing API, not just the reference implementation.

- **Spec:** [openric.org](https://openric.org)
- **Reference implementation:** [github.com/openric/service](https://github.com/openric/service), running at [ric.theahg.co.za](https://ric.theahg.co.za)
- **This repo:** [github.com/openric/viewer](https://github.com/openric/viewer)

## Install

```bash
npm install @openric/viewer
```

Peer dependencies (install what you need):

```bash
npm install cytoscape                   # 2D
npm install 3d-force-graph three three-spritetext   # 3D
```

Or via CDN:

```html
<script src="https://unpkg.com/cytoscape@3"></script>
<script src="https://unpkg.com/three@0.160"></script>
<script src="https://unpkg.com/three-spritetext@1"></script>
<script src="https://unpkg.com/3d-force-graph@1"></script>
<script src="https://unpkg.com/@openric/viewer"></script>
```

## Use

```js
import { mount } from '@openric/viewer';

const handle = mount(document.getElementById('viewer'), {
  server: 'https://ric.theahg.co.za/api/ric/v1',
  start: '/records/my-fonds',
  mode: '2d',          // '2d' | '3d'
  depth: 2,
  onNodeClick: (node) => console.log(node),
});

// Later...
handle.setRoot('/agents/some-actor');
handle.setMode('3d');
handle.unmount();
```

### Shapes, shared context and layout (0.5.0)

Each kind of entity has a shape as well as a colour, so the kinds can be told apart without colour: records are rounded squares, people and families hexagons, organisations circles, places pentagons, dates diamonds, activities triangles, rules barrels and concepts tags (`SHAPES`, `getShape(node)`). A node may carry its own `shape`, a Cytoscape shape name, to override its type's.

An edge with `style: 'dashed'` is drawn as a faint dashed line without a name or arrow: a record that shares a creator, holder, place or date with the one in focus, rather than a relation between them.

`init2D(container, graph, options)` also takes `focus` (the id of the node drawn larger), `layout` (any Cytoscape layout object), and `edgeFontSize` (default `8px`). Without `layout`, nodes that carry numeric `x` and `y` are placed there; otherwise the force layout is used as before. The lines' names are drawn on a dark band so they stay readable where lines cross.

## Portability proof

The [live demo](https://viewer.openric.org) points the same viewer at two different servers:

1. **The reference service** at [ric.theahg.co.za](https://ric.theahg.co.za), the OpenRiC reference implementation
2. **Static fixture backend**, which serves the OpenRiC [conformance fixture pack](https://github.com/openric/spec/tree/main/fixtures) as if it were a live API

If both render correctly, the viewer depends only on the OpenRiC spec contract, not on any one server's behaviour.

Run the static fixture backend locally:

```bash
# from this repo
npm run fixture-backend -- /path/to/openric/spec/fixtures
# serves on http://localhost:5181
```

## Develop

```bash
npm install
npm run dev              # vite dev server with live reload on http://localhost:5180
npm test                 # node --test
npm run build            # produces dist/openric-viewer.esm.js + .umd.js + .css
```

## Publish (maintainers)

Tag and push; GitHub Actions publishes to npm with provenance:

```bash
npm version patch     # or minor / major
git push --follow-tags
```

## Licence

**AGPL-3.0-or-later**, the same as the reference implementation. The OpenRiC specification itself is CC-BY 4.0; this viewer is a separate work.
