# neeti-kurulkar.github.io

My portfolio: a scroll-driven tour of a room at night, built and lit in Blender,
with the Manhattan skyline through the glass.

**[neeti-kurulkar.github.io](https://neeti-kurulkar.github.io/)**

![The room at night: the desk lamp lit, the monitors on, the skyline beyond the window](public/stills/hero.webp)

## What it does

**The room stays put; the camera moves.** One fixed 3D scene sits behind the
page. Scrolling carries the camera through eight stops (desk, monitors,
bookshelves, certificates, lanyards, awards shelf, window), and each stop's
content scrolls over it.

**The monitors show the work.** Each featured project is a floppy disk in the
crate on the desk. Click one, or a project title, and its readings open on the
monitors and the laptop. Scrolling through the project panels does the same.

**Skill books slide out.** The left bookcase holds one run of books per skill
group, each spine lettered with a skill. The group you are reading pulls out
towards the room.

**The lamp works.** The switch in the bar blends between two baked lightmaps,
lamp on and lamp off.

Everything written on the page or drawn into the room comes from
`src/content.js`.

## How it is built

- **Room:** `public/room/room.glb` (130k triangles, exported from Blender with a
  second UV channel, `Lightmap`). Every static mesh is drawn with a small shader
  that reads the baked lightmaps (`lightmap_on.webp`, `lightmap_off.webp`) on
  `TEXCOORD_1`; nothing in the room is lit in real time.
- **City:** `public/room/city.glb`, the skyline photograph on a plane 2.5 km out.
- **Rain:** two tiling normal maps (`rain_drops_normal.webp`,
  `rain_streaks_normal.webp`) drawn faintly on the glass.
- **Runtime objects:** monitors, disk labels, book spines, certificates, badges
  and plaques are drawn into canvases from `content.js`
  (`src/three/textures.js`) and placed on the GLB's anchor empties.
- **Camera stops:** `src/three/stops.js`. Each stop has a field of view, a
  sideways shift (so the subject sits beside the text) and an exposure.
- **Stack:** React 19, Vite, three.js, React Three Fiber, drei and
  postprocessing (bloom, AgX tone mapping).

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes `dist/`. Pushing to `main` deploys to GitHub Pages
(`.github/workflows/deploy.yml`).

## Credits

- Skyline photograph by Mike Chavarri, Unsplash Licence.
- Desk lamp, lantern, plants, glasses, stationery, notepads and the wood, wall,
  floor and linen textures from Poly Haven (CC0).
- Everything else in the room was modelled in Blender for this site. Book spines
  carry made-up titles.
