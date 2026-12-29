# Fixed public Lagos map excerpt

`lagosCorridor.json` is **real OpenStreetMap data**, with attribution to © OpenStreetMap contributors, distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) ([attribution and licensing](https://www.openstreetmap.org/copyright)). This license applies to the included OSM-derived geographic data, not the surrounding app code.

- Source: Overpass API, https://overpass-api.de/api/interpreter
- Snapshot: 2026-12-29T13:19:36Z; bbox south 6.503, west 3.368, north 6.535, east 3.408.
- Raw source SHA-256 `3474122ebac6bbe0bc67057b3b8c26cbe02480de510feddf6da9804af0244c5b`.
- Output SHA-256 `fb93ce2bcc0e6c0b69de468f82f7ef17d9700acb94d8bae293e8bb464e642d92`.
- Extract includes local-to-motorway roads, water, and parks. Features preserve OSM way IDs; converted to compact decimal coordinate arrays. The qualifying practice scenario snaps both fictional fixture endpoints to real road nodes and walks connecting ways (3,528 m; snap offsets 56 m / 13 m). This is a synthetic visualization on real geography, not a routing service, live GPS, facility verification, or proof of a real entrance. Routing does not claim full turn restrictions or traffic.
- Runtime loads the bundled excerpt only; it does not call tiles or Overpass, request an API key, or read any user coordinates. Imagery exists only inside the bounded excerpt. Current authoritative live and private-location modes are not changed.

Source query:

```overpass
[out:json][timeout:18];
(
way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$"](6.503,3.368,6.535,3.408);
way["waterway"~"^(river|canal|stream)$"](6.503,3.368,6.535,3.408);
way["leisure"="park"](6.503,3.368,6.535,3.408);
way["natural"="water"](6.503,3.368,6.535,3.408);
);
out geom;
```
