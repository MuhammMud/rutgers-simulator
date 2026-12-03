# Rutgers Simulator · College Avenue

An unofficial storybook campus simulator by **Muhammad Mudassir (@MuhammMud)**.
Walk or bike through College Avenue, starting at Scott Hall, and use the map to visit familiar Rutgers landmarks. Made for desktop and laptop browsers.

Play: https://rutgers-simulator.netlify.app/

## Reuse and credit

You are welcome to reuse, modify and share the original code and original visual assets, including commercially, as long as you credit **Muhammad Mudassir (@MuhammMud)** and link to **this repository**. See [LICENSE](LICENSE) for the project-specific attribution terms and [CREDITS.md](CREDITS.md) for a ready-to-use credit and third-party exclusions. Map data and third-party software retain their separate licenses. This project is not affiliated with or endorsed by Rutgers University.

## Run locally

Use Node.js 22.12 or newer:

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. To check the production build:

```sh
npm test
npm run build
npm run preview
```

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move in mouse/drag mode |
| Mouse / drag | Look around |
| E or B | Walk / bike |
| F | First / third person |
| V | First person |
| Q | Swap camera shoulder |
| Shift | Move faster |
| Space | Bike brake |
| M | Full map and teleport |
| Escape | Pause / release mouse |

A laptop-only mode is available on the welcome screen: up/down move, left/right
turn, A/D sidestep. Page Up/Page Down looks vertically; 0 levels the view.

## Hosting

The first release is hosted on Netlify at https://rutgers-simulator.netlify.app/.

This is a Vite static app. To configure a Git-based Netlify deployment, use
`npm run build`, publish directory `dist`, and Node 22.12+. Alternatively, build locally and upload the contents of `dist` to the existing Netlify project.
The site must be served from the domain root because asset/data URLs begin
with `/`. A conventional GitHub Pages project subdirectory needs additional
base-path changes; do not publish `dist` there unchanged.

## Accuracy and scope

The official Rutgers College Avenue map guides landmark relationships. OSM
footprints and paths, geographic data and reference-informed original models
are combined with interpreted facade details, stairs, planting and furniture.
This is exterior exploration, not a surveyed as-built or accessible-route guide. The first beta covers College Avenue only and building heights were built via a mixture of LIDAR, and geospatial data from publicly available sources. Some sources may be out of date, and as such certain building models may not reflect the most up to date aesthetics/architectural design.

Live weather comes from Open-Meteo. The first startup can take time: world modeling still happens upfront, while nearby scenery rendering is managed as you move. Mobile controls are not yet included.

Full provenance: [SOURCES.txt](public/data/SOURCES.txt). Runtime software notices:
[THIRD_PARTY_NOTICES.txt](public/data/THIRD_PARTY_NOTICES.txt). Some historical source notes refer to local development review documents not distributed here; reference photographs are not included or relicensed.

## Contributing

Use issues to report misplaced landmarks, stair/collision problems, or browser issues. Include the location, browser and a screenshot where useful. Submit changes in a branch and pull request; preserve source attribution and distinguish measured geometry from interpretation. The included checks exercise navigation, map behavior, camera clearance and scene planning.

Optional Python data-preparation scripts require additional geospatial libraries; checked-in runtime data is sufficient to build and play. Large local reference collections and development screenshot history are intentionally not included.
