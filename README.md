<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://openric.org/assets/img/openric-logo-dark.svg">
    <img src="https://openric.org/assets/img/openric-logo.svg" alt="OpenRiC, Records in Contexts" width="420">
  </picture>
</p>

# @openric/viewer

Standalone 2D/3D graph viewer for **[OpenRiC](https://openric.org)**-conformant servers. Implementation-neutral: it drives any server that implements the OpenRiC Viewing API, not just the reference implementation.

- **Spec:** [openric.org](https://openric.org)
- **Reference implementation:** [github.com/openric/service](https://github.com/openric/service), running at [ric.openric.org](https://ric.openric.org)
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
  server: 'https://ric.openric.org/api/ric/v1',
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


### Icons in 2D (0.7.0)

Each 2D node carries an icon inside its shape, from Phosphor's Fill weight (MIT; see `licences/phosphor-LICENSE`), as named on https://openric.org/spec/graph-drawing.html: a profile for a person, three figures for a family, an archive box for a record set, a bank for the holder, and so on. The icon is drawn white on dark fills and `#0f2328` on light ones (`iconInk`), so it keeps 3:1 contrast. Pass `icons: false` to leave them out. `ICONS`, `getIcon(node, fill)`, `getIconName(node)` and `iconInk(fill)` are exported.

### Solid shapes in 3D (0.6.0)

With three.js on the page (`options.THREE` or `window.THREE`), `init3D` draws each node as a solid of its 2D shape and colour, with its name beneath: a box for a round rectangle, six-, eight- and five-sided prisms for the hexagon, octagon and pentagon, an octahedron for the diamond, a three-sided cone for the triangle, a barrel and a dodecahedron, and a sphere otherwise. `options.focus` names the node drawn larger with white edges; shared-context links are dashed; the camera settles at an angle. Without three.js the 3D view draws name tags as before. `shapeGeometry(THREE, shape, r)` is exported. The convention is at https://openric.org/spec/graph-drawing.html.

## Portability proof

The [live demo](https://viewer.openric.org) points the same viewer at two different servers:

1. **The reference service** at [ric.openric.org](https://ric.openric.org), the OpenRiC reference implementation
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

Publishing is by hand from a maintainer's terminal; CI only builds and tests, tags included.

```bash
npm version patch     # or minor / major
git push --follow-tags
npm run build
npm publish --access public   # npm asks you to approve it in the browser
```

Then make a GitHub release for the tag.

## Licence

**AGPL-3.0-or-later**, the same as the reference implementation. The OpenRiC specification itself is CC-BY 4.0; this viewer is a separate work.
