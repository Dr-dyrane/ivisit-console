// Original schematic art from the approved Gemini Canvas backup, SHA-256
// 381a03250312273984262945e4733b8d1f7df886c055ae29fbe656b4972d8df0.
// Geometry and palette only: no standalone Canvas UI, tracking, or providers.

function roundPolyline(pts, radius = 22, segments = 7) {
  if (!pts || pts.length < 3) return pts || [];
  const out = [pts[0]];

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const len1 = Math.hypot(v1x, v1y) || 1;

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y) || 1;

    const r = Math.min(radius, len1 * 0.42, len2 * 0.42);
    const pStart = { x: curr.x + (v1x / len1) * r, y: curr.y + (v1y / len1) * r };
    const pEnd = { x: curr.x + (v2x / len2) * r, y: curr.y + (v2y / len2) * r };

    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const mt = 1 - t;
      out.push({
        x: mt * mt * pStart.x + 2 * mt * t * curr.x + t * t * pEnd.x,
        y: mt * mt * pStart.y + 2 * mt * t * curr.y + t * t * pEnd.y
      });
    }
  }

  out.push(pts[pts.length - 1]);
  return out;
}

const WATER_POLYGONS = [
  // Mainland Lagoon (eastern shoreline)
  [
    { x: 845, y: 0 },
    { x: 1000, y: 0 },
    { x: 1000, y: 1000 },
    { x: 785, y: 1000 },
    { x: 810, y: 810 },
    { x: 775, y: 635 },
    { x: 825, y: 430 },
    { x: 805, y: 215 }
  ]
];

// East-West Canal crossing beneath Corridor Ave Bridge
const CANAL_PATH = roundPolyline(
  [
    { x: 0, y: 492 },
    { x: 245, y: 484 },
    { x: 445, y: 465 },
    { x: 645, y: 455 },
    { x: 830, y: 465 }
  ],
  50,
  8
);

const PARK_POLYGONS = [
  // Jubilee Green (near pickup)
  {
    name: 'Jubilee Green',
    kind: 'park',
    labelPos: { x: 162, y: 705 },
    pts: [
      { x: 110, y: 660 },
      { x: 210, y: 655 },
      { x: 215, y: 755 },
      { x: 115, y: 765 }
    ]
  },
  // Civic Gardens (mid-corridor)
  {
    name: 'Civic Gardens',
    kind: 'park',
    labelPos: { x: 350, y: 405 },
    pts: [
      { x: 295, y: 365 },
      { x: 405, y: 360 },
      { x: 412, y: 442 },
      { x: 300, y: 448 }
    ]
  },
  // Cedar Reserve (northwest)
  {
    name: 'Cedar Woods',
    kind: 'park',
    labelPos: { x: 175, y: 210 },
    pts: [
      { x: 105, y: 155 },
      { x: 235, y: 150 },
      { x: 245, y: 265 },
      { x: 115, y: 270 }
    ]
  },
  // Northside Medical Campus Grounds
  {
    name: 'Northside Medical Campus',
    kind: 'campus',
    labelPos: { x: 618, y: 228 },
    pts: [
      { x: 530, y: 205 },
      { x: 695, y: 205 },
      { x: 702, y: 338 },
      { x: 535, y: 342 }
    ]
  }
];

// Subtle architectural building footprints revealed at medium-high zoom
const BUILDING_FOOTPRINTS = [
  // Northside Hospital Wings (ED Trauma Wing, ICU Tower, Outpatient Pavilion)
  { x: 586, y: 256, w: 46, h: 24, angle: -0.12, label: 'ED Trauma Wing', isHospital: true },
  { x: 635, y: 242, w: 42, h: 32, angle: -0.12, label: 'ICU Tower', isHospital: true },
  { x: 562, y: 232, w: 34, h: 20, angle: -0.12, label: 'Triage', isHospital: true },
  // Urban corridor blocks
  { x: 252, y: 718, w: 26, h: 18, angle: 0.1 },
  { x: 268, y: 752, w: 32, h: 20, angle: 0.05 },
  { x: 335, y: 678, w: 38, h: 22, angle: -0.15 },
  { x: 382, y: 582, w: 28, h: 34, angle: 0.08 },
  { x: 458, y: 565, w: 32, h: 26, angle: 0.08 },
  { x: 468, y: 515, w: 30, h: 24, angle: 0.08 },
  { x: 492, y: 418, w: 36, h: 22, angle: -0.35 },
  { x: 538, y: 388, w: 34, h: 22, angle: -0.45 },
  { x: 348, y: 535, w: 36, h: 24, angle: 0 },
  { x: 262, y: 562, w: 34, h: 24, angle: 0 },
  { x: 642, y: 378, w: 40, h: 24, angle: 0 },
  { x: 595, y: 525, w: 38, h: 26, angle: 0 },
  { x: 268, y: 292, w: 34, h: 22, angle: 0.1 }
];

// 4-Tier Road Hierarchy (Expressway -> Primary -> Secondary -> Local)
const RAW_ROADS = [
  // Tier 1: Motorways / Expressways
  {
    id: 'r-expy-1',
    name: 'Mainland Expy',
    tier: 'expressway',
    minLabelZoom: 0.85,
    pts: [
      { x: 45, y: 920 },
      { x: 140, y: 610 },
      { x: 235, y: 350 },
      { x: 345, y: 85 }
    ]
  },
  {
    id: 'r-expy-2',
    name: 'Lagoon Pkwy',
    tier: 'expressway',
    minLabelZoom: 0.9,
    pts: [
      { x: 745, y: 45 },
      { x: 765, y: 360 },
      { x: 735, y: 645 },
      { x: 720, y: 940 }
    ]
  },

  // Tier 2: Primary Arterials (Active Trip Spine & Cross Corridors)
  {
    id: 'r-prim-surulere',
    name: 'Surulere Blvd',
    tier: 'primary',
    minLabelZoom: 1.0,
    pts: [
      { x: 75, y: 685 },
      { x: 290, y: 660 },
      { x: 398, y: 640 },
      { x: 585, y: 632 },
      { x: 755, y: 645 }
    ]
  },
  {
    id: 'r-prim-corridor',
    name: 'Corridor Ave',
    tier: 'primary',
    minLabelZoom: 0.95,
    pts: [
      { x: 375, y: 900 },
      { x: 398, y: 640 },
      { x: 422, y: 540 },
      { x: 445, y: 465 },
      { x: 472, y: 388 },
      { x: 495, y: 120 }
    ]
  },
  {
    id: 'r-prim-hospway',
    name: 'Hospital Way',
    tier: 'primary',
    minLabelZoom: 1.0,
    pts: [
      { x: 215, y: 342 },
      { x: 472, y: 388 },
      { x: 542, y: 352 },
      { x: 645, y: 348 },
      { x: 765, y: 358 }
    ]
  },
  {
    id: 'r-prim-cedar',
    name: 'Cedar Pkwy',
    tier: 'primary',
    minLabelZoom: 1.1,
    pts: [
      { x: 185, y: 295 },
      { x: 320, y: 255 },
      { x: 488, y: 235 },
      { x: 752, y: 195 }
    ]
  },
  {
    id: 'r-prim-harbor',
    name: 'Harbor Rd',
    tier: 'primary',
    minLabelZoom: 1.1,
    pts: [
      { x: 365, y: 805 },
      { x: 565, y: 785 },
      { x: 726, y: 795 }
    ]
  },

  // Tier 3: Secondary Collectors
  {
    id: 'r-sec-demo',
    name: 'Demo Junction Rd',
    tier: 'secondary',
    minLabelZoom: 1.25,
    pts: [
      { x: 192, y: 815 },
      { x: 230, y: 740 },
      { x: 290, y: 660 },
      { x: 295, y: 515 }
    ]
  },
  {
    id: 'r-sec-trauma-entry',
    name: 'Northside Dr',
    tier: 'secondary',
    minLabelZoom: 1.35,
    pts: [
      { x: 542, y: 352 },
      { x: 576, y: 312 },
      { x: 605, y: 290 },
      { x: 658, y: 285 },
      { x: 652, y: 348 }
    ]
  },
  {
    id: 'r-sec-yaba',
    name: 'Yaba Link',
    tier: 'secondary',
    minLabelZoom: 1.3,
    pts: [
      { x: 165, y: 550 },
      { x: 295, y: 545 },
      { x: 422, y: 540 },
      { x: 610, y: 538 },
      { x: 748, y: 542 }
    ]
  },
  {
    id: 'r-sec-benevolent',
    name: 'Benevolent St',
    tier: 'secondary',
    minLabelZoom: 1.35,
    pts: [
      { x: 610, y: 175 },
      { x: 612, y: 348 },
      { x: 610, y: 538 },
      { x: 585, y: 632 },
      { x: 565, y: 785 }
    ]
  },

  // Tier 4: Quiet Local Grid Streets (fade in as user zooms in)
  {
    id: 'r-loc-1',
    name: 'Junction Mews',
    tier: 'local',
    minLabelZoom: 1.75,
    pts: [
      { x: 145, y: 742 },
      { x: 230, y: 740 },
      { x: 392, y: 735 }
    ]
  },
  {
    id: 'r-loc-2',
    name: 'Clinic Ln',
    tier: 'local',
    minLabelZoom: 1.75,
    pts: [
      { x: 338, y: 650 },
      { x: 342, y: 542 },
      { x: 345, y: 452 }
    ]
  },
  {
    id: 'r-loc-3',
    name: 'Canal Quay',
    tier: 'local',
    minLabelZoom: 1.75,
    pts: [
      { x: 280, y: 506 },
      { x: 440, y: 486 },
      { x: 612, y: 478 }
    ]
  },
  {
    id: 'r-loc-4',
    name: 'Parkside Walk',
    tier: 'local',
    minLabelZoom: 1.8,
    pts: [
      { x: 288, y: 358 },
      { x: 292, y: 455 }
    ]
  },
  {
    id: 'r-loc-5',
    name: 'Trauma Bay Loop',
    tier: 'local',
    minLabelZoom: 1.7,
    pts: [
      { x: 542, y: 268 },
      { x: 605, y: 290 },
      { x: 648, y: 255 }
    ]
  },
  {
    id: 'r-loc-6',
    name: 'Elm Cross',
    tier: 'local',
    minLabelZoom: 1.85,
    pts: [
      { x: 485, y: 590 },
      { x: 695, y: 588 }
    ]
  },
  {
    id: 'r-loc-7',
    name: 'Quay North',
    tier: 'local',
    minLabelZoom: 1.85,
    pts: [
      { x: 460, y: 432 },
      { x: 685, y: 428 }
    ]
  },
  {
    id: 'r-loc-8',
    name: 'Station Row',
    tier: 'local',
    minLabelZoom: 1.85,
    pts: [
      { x: 505, y: 635 },
      { x: 502, y: 788 }
    ]
  }
];

const ROADS = RAW_ROADS.map((r) => ({
  ...r,
  smoothPts: roundPolyline(r.pts, r.tier === 'expressway' ? 36 : 20, 7)
}));



const MAP_THEMES = {
  dark: {
    land: '#0B0D12',
    water: '#060A11',
    waterLine: '#101B2D',
    waterText: 'rgba(125, 162, 209, 0.42)',
    park: '#0E1714',
    parkText: 'rgba(110, 175, 142, 0.62)',
    campus: '#14121A',
    building: '#121620',
    buildingHospital: '#1B1622',
    buildingStroke: '#1A202E',
    districtText: 'rgba(148, 163, 184, 0.34)',
    roadCasing: {
      local: '#0F131B',
      secondary: '#121722',
      primary: '#151C29',
      expressway: '#192233'
    },
    roadFill: {
      local: '#161B25',
      secondary: '#1D2432',
      primary: '#252E40',
      expressway: '#2E3950'
    },
    roadLabel: 'rgba(203, 213, 225, 0.78)',
    roadLabelHalo: 'rgba(11, 13, 18, 0.94)',
    traveledRoute: 'rgba(148, 163, 184, 0.36)',
    remainingCasing: '#082F49',
    remainingFill: '#38BDF8',
    remainingStale: 'rgba(245, 158, 11, 0.42)',
    otherUnitFill: '#1E2636',
    otherUnitStroke: '#64748B',
    otherUnitText: '#94A3B8'
  },
  light: {
    land: '#F2F4F7',
    water: '#CBE0F2',
    waterLine: '#B5D0E8',
    waterText: 'rgba(59, 108, 158, 0.58)',
    park: '#DCECE2',
    parkText: 'rgba(42, 107, 73, 0.72)',
    campus: '#EFE8EE',
    building: '#E5E9F0',
    buildingHospital: '#E9DFE7',
    buildingStroke: '#D8DEE8',
    districtText: 'rgba(100, 116, 139, 0.48)',
    roadCasing: {
      local: '#DCE1EA',
      secondary: '#CFD6E2',
      primary: '#C0C9D8',
      expressway: '#DEC59B'
    },
    roadFill: {
      local: '#FFFFFF',
      secondary: '#FFFFFF',
      primary: '#FFFFFF',
      expressway: '#FBF0D9'
    },
    roadLabel: 'rgba(51, 65, 85, 0.86)',
    roadLabelHalo: 'rgba(255, 255, 255, 0.94)',
    traveledRoute: 'rgba(100, 116, 139, 0.42)',
    remainingCasing: '#0369A1',
    remainingFill: '#0EA5E9',
    remainingStale: 'rgba(217, 119, 6, 0.48)',
    otherUnitFill: '#FFFFFF',
    otherUnitStroke: '#64748B',
    otherUnitText: '#475569'
  }
};


export { WATER_POLYGONS, CANAL_PATH, PARK_POLYGONS, BUILDING_FOOTPRINTS, ROADS, MAP_THEMES };
