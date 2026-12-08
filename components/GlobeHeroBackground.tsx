'use client';

import { useEffect, useRef } from 'react';

/**
 * GlobeHeroBackground (v4 — realistic, India-centered)
 *
 * A 3D globe rendered on two stacked canvases, centered on India so the
 * arc origin nodes sit prominently front-and-center. The planet gently
 * sways (oscillates a few degrees) rather than fully rotating, so India
 * never drifts out of view.
 *
 *  - STATIC canvas: space, atmosphere, ocean, terrain shading, country
 *    fills + borders (depth-cued), city lights, arc base lines.
 *  - DYNAMIC canvas: moving arc dots/trails, pulsing nodes, twinkling
 *    lights. Re-projects every frame against the swaying orientation.
 *
 * Country borders are fetched at runtime from a CDN (world-atlas), with a
 * bundled, simplified Natural Earth layer for state/province boundaries.
 * A built-in coarse map is drawn first / if the country-boundary fetch fails.
 */

type LL = [number, number]; // [lon, lat]
type Ring = LL[];
type Vec3 = [number, number, number];
type Poly = {
  rings: Ring[];
  bbox: [number, number, number, number];
  india: boolean;
};
type IndiaPovAsset = {
  india: Ring[][];
};
type AdminBoundaryData = {
  world: Vec3[][];
  india: Vec3[][];
  pakistan: Vec3[][];
};
type Dot = { x: number; y: number; z: number; a: number; s: number };

const COPPER = '184,115,51';
const SEG = 128; // high segment count for buttery arcs

/* ---------------- helpers ---------------- */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function inRing(lon: number, lat: number, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

function toVec(lon: number, lat: number): [number, number, number] {
  const phi = (lat * Math.PI) / 180;
  const lam = (lon * Math.PI) / 180;
  return [
    Math.cos(phi) * Math.sin(lam),
    Math.sin(phi),
    Math.cos(phi) * Math.cos(lam),
  ];
}

/** Densify long edges so borders curve with the globe instead of cutting chords. */
function densify(r: Ring, step = 1): Ring {
  const out: Ring = [];
  for (let i = 0; i < r.length - 1; i++) {
    const [x0, y0] = r[i];
    const [x1, y1] = r[i + 1];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const n =
      Math.abs(dx) > 180
        ? 1
        : Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / step));
    for (let k = 0; k < n; k++) out.push([x0 + (dx * k) / n, y0 + (dy * k) / n]);
  }
  out.push(r[r.length - 1]);
  return out;
}

/** Decode world-atlas TopoJSON (countries) into polygons. */
function decodeWorld(topo: any): Poly[] {
  const [sx, sy] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;
  const arcs: LL[][] = topo.arcs.map((arc: number[][]) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * sx + tx, y * sy + ty] as LL;
    });
  });
  const buildRing = (idxs: number[]): Ring => {
    const out: LL[] = [];
    idxs.forEach((i) => {
      const a = i >= 0 ? arcs[i] : [...arcs[~i]].reverse();
      for (let k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]);
    });
    return densify(out);
  };
  const polys: Poly[] = [];
  const addPoly = (rings: number[][], india: boolean) => {
    const rs = rings.map(buildRing);
    let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
    rs[0].forEach(([x, y]) => {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    });
    polys.push({ rings: rs, bbox: [x0, x1, y0, y1], india });
  };
  topo.objects.countries.geometries.forEach((g: any) => {
    const name = g.properties?.name;
    if (name === 'Antarctica') return;
    const india = name === 'India' || g.id === '356' || g.id === 356;
    if (g.type === 'Polygon') addPoly(g.arcs, india);
    else if (g.type === 'MultiPolygon')
      g.arcs.forEach((p: number[][]) => addPoly(p, india));
  });
  return polys;
}

function polygonFromRings(rings: Ring[], india: boolean): Poly {
  let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
  rings[0].forEach(([x, y]) => {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  });
  return { rings, bbox: [x0, x1, y0, y1], india };
}

/* ---------------- geography for lights / arcs ---------------- */

const INDIA_CITIES: { ll: LL; n: number }[] = [
  { ll: [77.2, 28.6], n: 90 },
  { ll: [77.0, 28.45], n: 50 },
  { ll: [72.9, 19.1], n: 85 },
  { ll: [73.9, 18.5], n: 55 },
  { ll: [77.6, 13.0], n: 80 },
  { ll: [78.5, 17.4], n: 70 },
  { ll: [80.3, 13.1], n: 60 },
  { ll: [88.4, 22.6], n: 60 },
  { ll: [72.6, 23.0], n: 45 },
];
const WORLD_CITIES: LL[] = [
  [55.3, 25.2], [-0.1, 51.5], [8.7, 50.1], [103.8, 1.35], [139.7, 35.7],
  [151.2, -33.9], [36.8, -1.3], [37.6, 55.7], [-74, 40.7], [-122.4, 37.8],
  [121.5, 31.2],
];

const DELHI: LL = [77.2, 28.6];
const MUMBAI: LL = [72.9, 19.1];
const BLR: LL = [77.6, 13.0];
const HYD: LL = [78.5, 17.4];
const CHN: LL = [80.3, 13.1];
const KOL: LL = [88.4, 22.6];
const ARCS: [LL, LL][] = [
  [DELHI, MUMBAI], [DELHI, KOL], [MUMBAI, BLR], [HYD, CHN], [HYD, KOL], [BLR, CHN],
  [BLR, [55.3, 25.2]], [DELHI, [-0.1, 51.5]], [MUMBAI, [103.8, 1.35]], [HYD, [151.2, -33.9]],
  [CHN, [139.7, 35.7]], [MUMBAI, [36.8, -1.3]], [DELHI, [8.7, 50.1]], [DELHI, [37.6, 55.7]],
  [KOL, [121.5, 31.2]], [BLR, [-74, 40.7]], [MUMBAI, [-122.4, 37.8]],
];

/* ---------------- built-in fallback map ---------------- */

const FB_INDIA: LL[] = [
  [68.2, 23.7], [70, 20.8], [72.8, 19], [73.5, 16], [74.8, 12.9], [76.3, 9.5], [77.5, 8.1],
  [78.5, 8.8], [80.2, 11.5], [80.3, 13.5], [82, 16.5], [85, 19.8], [87, 21.5], [88.5, 22],
  [89, 25.5], [92, 25], [92.5, 27], [96, 28], [97, 28.3], [95, 29.3], [92, 28], [88.8, 27.5],
  [88, 28], [84, 28.8], [81, 30.2], [79, 31], [78.7, 32.5], [79, 34.5], [77, 35.5], [74.5, 34.8],
  [74, 32.5], [74.5, 31], [74, 30], [71, 28], [70, 26], [70.5, 24.5],
];
const FB_LAND: LL[][] = [
  [[74, 38], [80, 45], [88, 49], [100, 50], [118, 49], [128, 48], [122, 40], [120, 31], [110, 21], [100, 22], [92, 25], [88, 28], [79, 34], [74, 37]],
  [[44, 38], [60, 37], [62, 28], [57, 25], [59, 22], [52, 16], [43, 13], [35, 28], [36, 36]],
  [[61, 36], [71, 37], [74, 34], [71, 28], [68, 24], [62, 25], [61, 30]],
  [[92, 22], [100, 20], [105, 10], [103, 2], [100, 7], [98, 15]],
  [[95, 5], [105, -6], [115, -8], [110, -3], [100, 2]],
  [[-17, 15], [-10, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -12], [33, -27], [20, -34], [12, -17], [9, 4], [-8, 5]],
  [[-9, 37], [-9, 43], [0, 50], [10, 56], [28, 60], [40, 55], [30, 45], [26, 38], [14, 38], [3, 40]],
  [[114, -22], [122, -17], [136, -12], [145, -15], [153, -27], [147, -38], [135, -34], [115, -34]],
];
function fallbackPolys(): Poly[] {
  const mk = (r: LL[], india: boolean): Poly => {
    const ring = densify([...r, r[0]]);
    const xs = ring.map((p) => p[0]);
    const ys = ring.map((p) => p[1]);
    return {
      rings: [ring],
      bbox: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      india,
    };
  };
  return [mk(FB_INDIA, true), ...FB_LAND.map((r) => mk(r, false))];
}

const WORLD_SOURCES = [
  'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json',
  'https://unpkg.com/world-atlas@2.0.2/countries-110m.json',
  '/countries-110m.json',
];
async function loadWorld(): Promise<any> {
  for (const url of WORLD_SOURCES) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {
      /* try next source */
    }
  }
  throw new Error('no border source reachable');
}
/** Load the simplified Natural Earth 10m state/province layer bundled with the app. */
async function loadAdminBoundaries(): Promise<AdminBoundaryData> {
  const response = await fetch('/admin1-borders.json');
  if (!response.ok)
    throw new Error(`state/province boundaries returned HTTP ${response.status}`);
  const data = (await response.json()) as {
    world: Ring[];
    india: Ring[];
    pakistan: Ring[];
  };
  const decode = (rings: Ring[]) =>
    rings.map((ring) =>
      densify(ring, 1.5).map(([lon, lat]) => toVec(lon, lat))
    );
  return {
    world: decode(data.world),
    india: decode(data.india),
    pakistan: decode(data.pakistan),
  };
}
/** Natural Earth 10m India POV outline. */
async function loadIndiaPov(): Promise<Poly[]> {
  const response = await fetch('/india-pov-borders.json');
  if (!response.ok)
    throw new Error(`India-viewpoint boundaries returned HTTP ${response.status}`);
  const data = (await response.json()) as IndiaPovAsset;
  const decode = (polygons: Ring[][]) =>
    polygons.map((rings) =>
      polygonFromRings(rings.map((ring) => densify(ring, 1)), true)
    );
  return decode(data.india);
}

/* ease-in-out for smoother arc head motion */
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ---------------- component ---------------- */

export default function GlobeHeroBackground({
  className = '',
}: {
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const staticRef = useRef<HTMLCanvasElement>(null);
  const dynRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const sc = staticRef.current;
    const dc = dynRef.current;
    if (!wrap || !sc || !dc) return;
    const sctx = sc.getContext('2d');
    const dctx = dc.getContext('2d');
    if (!sctx || !dctx) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const rnd = mulberry32(7);
    let disposed = false;
    let countryPolys: Poly[] = fallbackPolys();
    let indiaPovPolys: Poly[] | undefined;
    let polys = countryPolys;
    let adminBoundaries: AdminBoundaryData = {
      world: [],
      india: [],
      pakistan: [],
    };

    /* ----- lights ----- */
    let indiaDots: Dot[] = [];
    let cityDots: Dot[] = [];
    let otherDots: Dot[] = [];
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 0.58;
    const mk = (lon: number, lat: number, a: number, s: number): Dot => {
      const [x, y, z] = toVec(lon, lat);
      return { x, y, z, a, s };
    };

    const buildLights = () => {
      indiaDots = [];
      cityDots = [];
      otherDots = [];
      const indiaPolys = polys.filter((p) => p.india);
      const others = polys.filter((p) => !p.india);

      // India: dim, sparse warm dots (less bright than before)
      if (indiaPolys.length) {
        for (let i = 0, n = 0; i < 12000 && n < 900; i++) {
          const lon = 68 + rnd() * 30;
          const lat = 6.5 + rnd() * 30;
          if (indiaPolys.some((p) => inRing(lon, lat, p.rings[0]))) {
            indiaDots.push(mk(lon, lat, 0.1 + rnd() * 0.22, 0.7 + rnd() * 0.5));
            n++;
          }
        }
      }
      INDIA_CITIES.forEach(({ ll, n }) => {
        for (let i = 0; i < n; i++)
          cityDots.push(
            mk(
              ll[0] + gauss() * 0.6,
              ll[1] + gauss() * 0.5,
              0.4 + rnd() * 0.4,
              1 + rnd() * 0.9
            )
          );
      });
      WORLD_CITIES.forEach((ll) => {
        for (let i = 0; i < 30; i++)
          cityDots.push(
            mk(ll[0] + gauss() * 0.9, ll[1] + gauss() * 0.7, 0.3 + rnd() * 0.4, 0.9 + rnd())
          );
      });
      for (let i = 0, n = 0; i < 18000 && n < 800; i++) {
        const lon = -30 + rnd() * 200;
        const lat = -38 + rnd() * 100;
        for (const p of others) {
          const b = p.bbox;
          if (lon < b[0] || lon > b[1] || lat < b[2] || lat > b[3]) continue;
          if (inRing(lon, lat, p.rings[0])) {
            otherDots.push(mk(lon, lat, 0.08 + rnd() * 0.2, 0.7 + rnd() * 0.4));
            n++;
          }
          break;
        }
      }
    };
    const updateGeography = () => {
      polys = indiaPovPolys
        ? [...countryPolys.filter((p) => !p.india), ...indiaPovPolys]
        : countryPolys;
      buildLights();
      layout();
    };

    /* ----- arcs (3D, pre-lifted) ----- */
    type Arc = { pts: Float32Array; dur: number; off: number };
    const arcs: Arc[] = ARCS.map(([from, to], idx) => {
      const a = toVec(from[0], from[1]);
      const b = toVec(to[0], to[1]);
      const d = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      const om = Math.acos(d);
      const lift = 0.08 + 0.36 * (om / Math.PI);
      const pts = new Float32Array((SEG + 1) * 3);
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG;
        const sa = Math.sin((1 - t) * om) / Math.sin(om);
        const sb = Math.sin(t * om) / Math.sin(om);
        const s = 1 + lift * Math.sin(Math.PI * t);
        pts[i * 3] = (a[0] * sa + b[0] * sb) * s;
        pts[i * 3 + 1] = (a[1] * sa + b[1] * sb) * s;
        pts[i * 3 + 2] = (a[2] * sa + b[2] * sb) * s;
      }
      return { pts, dur: 4.5 + om * 3 + (idx % 3) * 0.6, off: rnd() * 10 };
    });
    const nodeVecs: [number, number, number][] = [];
    const seen = new Set<string>();
    ARCS.forEach(([f, t]) =>
      [f, t].forEach((ll) => {
        const k = ll.join(',');
        if (!seen.has(k)) {
          seen.add(k);
          nodeVecs.push(toVec(ll[0], ll[1]));
        }
      })
    );

    /* ----- glow sprites ----- */
    const makeSprite = (stops: [number, string][]) => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d')!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      stops.forEach(([o, col]) => gr.addColorStop(o, col));
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return c;
    };
    const headSprite = makeSprite([
      [0, `rgba(${COPPER},1)`],
      [0.1, `rgba(${COPPER},0.95)`],
      [0.32, `rgba(${COPPER},0.4)`],
      [1, `rgba(${COPPER},0)`],
    ]);
    // smaller, softer node sprite for subtle origin pulses
    const nodeSprite = makeSprite([
      [0, `rgba(${COPPER},0.85)`],
      [0.22, `rgba(${COPPER},0.45)`],
      [1, `rgba(${COPPER},0)`],
    ]);

    /* ----- 3D projection state -----
     * Centered on India (lon 78, lat 22) with a gentle sway so India
     * stays front-and-center while the planet feels alive.
     */
    let w = 0, h = 0, cx = 0, cy = 0, R = 0;
    const CENTER_LON = 78 * (Math.PI / 180);
    const CENTER_LAT = 22 * (Math.PI / 180);
    let swayLon = 0;
    let swayLat = 0;

    const P = { x: 0, y: 0, z: 0, r2: 0 };
    const proj = (x: number, y: number, z: number) => {
      // rotate around Y to bring CENTER_LON + sway to front
      const lonR = CENTER_LON + swayLon;
      const cl = Math.cos(lonR);
      const sl = Math.sin(lonR);
      const xr = x * cl - z * sl;
      const zr = x * sl + z * cl;
      // rotate around X to bring CENTER_LAT + sway to center
      const latR = CENTER_LAT + swayLat;
      const ct = Math.cos(latR);
      const st = Math.sin(latR);
      const y2 = y * ct - zr * st;
      const z2 = y * st + zr * ct;
      // perspective foreshortening for 3D feel
      const persp = 1 + z2 * 0.14;
      P.x = cx + xr * R * persp;
      P.y = cy - y2 * R * persp;
      P.z = z2;
      P.r2 = xr * xr + y2 * y2;
    };

    // pre-projected data for the animation layer
    let arcX: Float32Array[] = [];
    let arcY: Float32Array[] = [];
    let arcV: Uint8Array[] = [];
    let nodeScr: { x: number; y: number; z: number }[] = [];
    let twinkle: { x: number; y: number; a: number; p: number; s: number }[] = [];

    /* ----- STATIC LAYER ----- */
    const drawStatic = () => {
      const g = sctx;
      g.clearRect(0, 0, w, h);

      // deep space gradient
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#040a1f');
      bg.addColorStop(0.55, '#030814');
      bg.addColorStop(1, '#02050f');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      // distant nebula glow for 3D depth
      const neb = g.createRadialGradient(
        cx + R * 0.3, cy - R * 0.4, R * 0.2,
        cx + R * 0.3, cy - R * 0.4, R * 2.4
      );
      neb.addColorStop(0, 'rgba(30,70,180,0.10)');
      neb.addColorStop(1, 'rgba(30,70,180,0)');
      g.fillStyle = neb;
      g.fillRect(0, 0, w, h);

      // stars (density scaled to area)
      const sr = mulberry32(99);
      g.fillStyle = '#9db8ff';
      const starN = Math.round((w * h) / 8500);
      for (let i = 0; i < starN; i++) {
        g.globalAlpha = 0.12 + sr() * 0.55;
        const r = 0.4 + sr() * 1.1;
        g.fillRect(sr() * w, sr() * h, r, r);
      }
      g.globalAlpha = 1;

      // outer atmosphere halo (soft 3D glow)
      const atm = g.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.28);
      atm.addColorStop(0, 'rgba(80,160,255,0.5)');
      atm.addColorStop(0.3, 'rgba(45,110,235,0.24)');
      atm.addColorStop(0.7, 'rgba(25,70,200,0.07)');
      atm.addColorStop(1, 'rgba(20,60,200,0)');
      g.fillStyle = atm;
      g.beginPath();
      g.arc(cx, cy, R * 1.3, 0, Math.PI * 2);
      g.fill();

      // ocean body with 3D radial shading (light from upper-left)
      const body = g.createRadialGradient(
        cx - R * 0.32, cy - R * 0.4, R * 0.08,
        cx, cy, R * 1.12
      );
      body.addColorStop(0, '#114a9c');
      body.addColorStop(0.45, '#0a2360');
      body.addColorStop(0.8, '#050f30');
      body.addColorStop(1, '#020615');
      g.fillStyle = body;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.fill();

      // faint graticule
      g.strokeStyle = 'rgba(95,155,255,0.07)';
      g.lineWidth = 1;
      const grat = (fn: (i: number) => [number, number], count: number) => {
        g.beginPath();
        let pen = false;
        for (let i = 0; i <= count; i++) {
          const [lon, lat] = fn(i);
          const v = toVec(lon, lat);
          proj(v[0], v[1], v[2]);
          if (P.z > 0) {
            pen ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
            pen = true;
          } else pen = false;
        }
        g.stroke();
      };
      for (let lat = -60; lat <= 60; lat += 30)
        grat((i) => [-180 + i * 4, lat], 90);
      for (let lon = -180; lon < 180; lon += 30)
        grat((i) => [lon, -88 + i * 4], 44);

      // countries
      if (polys.length) {
        const lw = Math.max(0.8, R / 620);
        const toScreen = (lon: number, lat: number, clamp: boolean) => {
          const v = toVec(lon, lat);
          proj(v[0], v[1], v[2]);
          if (clamp && P.z <= 0) {
            const dx = P.x - cx, dy = P.y - cy;
            const L = Math.hypot(dx, dy) || 1;
            P.x = cx + (dx / L) * R;
            P.y = cy + (dy / L) * R;
          }
        };
        const visibleSomewhere = (ring: Ring) => {
          for (let i = 0; i < ring.length; i += 2) {
            const v = toVec(ring[i][0], ring[i][1]);
            proj(v[0], v[1], v[2]);
            if (P.z > 0) return true;
          }
          return false;
        };
        const visiblePolys = polys.filter((p) => visibleSomewhere(p.rings[0]));
        const clipOutIndiaPov = () => {
          g.beginPath();
          g.rect(0, 0, w, h);
          indiaPovPolys?.forEach((polygon) =>
            polygon.rings.forEach((ring) => {
              ring.forEach(([lon, lat], i) => {
                toScreen(lon, lat, true);
                i ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
              });
              g.closePath();
            })
          );
          g.clip('evenodd');
        };
        const drawAdminLines = (lines: Vec3[][]) => {
          g.beginPath();
          lines.forEach((line) => {
            let pen = false;
            line.forEach(([x, y, z]) => {
              proj(x, y, z);
              if (P.z > 0.04) {
                pen ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
                pen = true;
              } else {
                pen = false;
              }
            });
          });
          g.stroke();
        };

        // land fills — India dimmer than other land
        const fillPass = (india: boolean) => {
          const excludeIndiaPov = !india && Boolean(indiaPovPolys?.length);
          if (excludeIndiaPov) {
            g.save();
            clipOutIndiaPov();
          }
          g.beginPath();
          visiblePolys.forEach((p) => {
            if (p.india !== india) return;
            p.rings.forEach((ring) => {
              ring.forEach(([lon, lat], i) => {
                toScreen(lon, lat, true);
                i ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
              });
              g.closePath();
            });
          });
          g.fillStyle = india
            ? 'rgba(60,55,45,0.14)'
            : 'rgba(35,70,135,0.42)';
          g.fill();
          if (excludeIndiaPov) g.restore();
        };
        fillPass(false);
        fillPass(true);

        // directional terrain shading clipped to land
        g.save();
        g.beginPath();
        visiblePolys.forEach((p) => {
          p.rings.forEach((ring) => {
            ring.forEach(([lon, lat], i) => {
              toScreen(lon, lat, true);
              i ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
            });
            g.closePath();
          });
        });
        const shade = g.createLinearGradient(
          cx - R * 0.6, cy - R * 0.6, cx + R * 0.6, cy + R * 0.6
        );
        shade.addColorStop(0, 'rgba(120,170,255,0.10)');
        shade.addColorStop(0.5, 'rgba(0,0,0,0)');
        shade.addColorStop(1, 'rgba(0,0,0,0.35)');
        g.fillStyle = shade;
        g.fill();
        g.restore();

        // State/province boundaries — subtle enough to keep country borders prominent.
        if (
          adminBoundaries.world.length ||
          adminBoundaries.india.length ||
          adminBoundaries.pakistan.length
        ) {
          g.strokeStyle = 'rgba(190,220,255,0.24)';
          g.lineWidth = Math.max(0.45, R / 1100);
          g.lineJoin = 'round';
          g.lineCap = 'round';
          drawAdminLines(adminBoundaries.india);
          if (indiaPovPolys?.length) {
            g.save();
            clipOutIndiaPov();
            drawAdminLines(adminBoundaries.world);
            drawAdminLines(adminBoundaries.pakistan);
            g.restore();
          } else {
            drawAdminLines(adminBoundaries.world);
            drawAdminLines(adminBoundaries.pakistan);
          }
        }

        // borders — soft underlay + crisp depth-faded edge
        const strokeSoft = (india: boolean, style: string, width: number) => {
          const excludeIndiaPov = !india && Boolean(indiaPovPolys?.length);
          if (excludeIndiaPov) {
            g.save();
            clipOutIndiaPov();
          }
          g.strokeStyle = style;
          g.lineWidth = width;
          g.lineJoin = 'round';
          g.lineCap = 'round';
          g.beginPath();
          visiblePolys.forEach((p) => {
            if (p.india !== india) return;
            p.rings.forEach((ring) => {
              let pen = false;
              ring.forEach(([lon, lat]) => {
                toScreen(lon, lat, false);
                if (P.z > 0.02) {
                  pen ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
                  pen = true;
                } else pen = false;
              });
            });
          });
          g.stroke();
          if (excludeIndiaPov) g.restore();
        };
        const strokeCrisp = (india: boolean, baseStyle: string, width: number) => {
          const excludeIndiaPov = !india && Boolean(indiaPovPolys?.length);
          if (excludeIndiaPov) {
            g.save();
            clipOutIndiaPov();
          }
          g.lineWidth = width;
          g.lineJoin = 'round';
          g.lineCap = 'round';
          visiblePolys.forEach((p) => {
            if (p.india !== india) return;
            p.rings.forEach((ring) => {
              for (let i = 0; i < ring.length - 1; i++) {
                const [lon0, lat0] = ring[i];
                const [lon1, lat1] = ring[i + 1];
                const v0 = toVec(lon0, lat0);
                proj(v0[0], v0[1], v0[2]);
                if (P.z <= 0.04) continue;
                const x0 = P.x, y0 = P.y, z0 = P.z;
                const v1 = toVec(lon1, lat1);
                proj(v1[0], v1[1], v1[2]);
                if (P.z <= 0.04) continue;
                const depth = Math.min(z0, P.z);
                const alpha = Math.min(1, depth * 2.4);
                g.strokeStyle = baseStyle.replace('ALPHA', alpha.toFixed(3));
                g.beginPath();
                g.moveTo(x0, y0);
                g.lineTo(P.x, P.y);
                g.stroke();
              }
            });
          });
          if (excludeIndiaPov) g.restore();
        };

        strokeSoft(false, 'rgba(150,205,255,0.18)', lw * 2.6);
        strokeSoft(true, 'rgba(255,210,140,0.14)', lw * 2.2);
        strokeCrisp(false, 'rgba(180,225,255,ALPHA)', lw * 1.05);
        strokeCrisp(true, 'rgba(255,214,140,ALPHA)', lw * 1.2);
      }

      // limb brightening (3D sphere edge)
      const rim = g.createRadialGradient(cx, cy, R * 0.84, cx, cy, R);
      rim.addColorStop(0, 'rgba(40,110,255,0)');
      rim.addColorStop(0.65, 'rgba(40,110,255,0.22)');
      rim.addColorStop(1, 'rgba(150,210,255,0.9)');
      g.fillStyle = rim;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.fill();

      // day/night shading from lower-right
      const shade2 = g.createLinearGradient(
        cx - R * 0.6, cy - R * 0.8, cx + R * 0.8, cy + R * 0.6
      );
      shade2.addColorStop(0, 'rgba(3,8,24,0)');
      shade2.addColorStop(1, 'rgba(3,8,24,0.5)');
      g.fillStyle = shade2;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.fill();

      // lights
      const scale = Math.min(1.35, Math.max(0.55, R / 560));
      const lights = (arr: Dot[], color: string) => {
        g.fillStyle = color;
        arr.forEach((d) => {
          proj(d.x, d.y, d.z);
          if (P.z < 0.04) return;
          g.globalAlpha = d.a * Math.min(1, P.z * 2.4);
          const s = d.s * (0.6 + 0.5 * P.z) * scale;
          g.fillRect(P.x - s / 2, P.y - s / 2, s, s);
        });
        g.globalAlpha = 1;
      };
      lights(otherDots, `rgb(${COPPER})`);
      lights(indiaDots, `rgb(${COPPER})`);
      lights(cityDots, '#B87333');

      // arc base lines + projected points for the animation layer
      arcX = [];
      arcY = [];
      arcV = [];
      g.strokeStyle = `rgba(${COPPER},0.22)`;
      g.lineWidth = 1;
      arcs.forEach((arc) => {
        const xs = new Float32Array(SEG + 1);
        const ys = new Float32Array(SEG + 1);
        const vs = new Uint8Array(SEG + 1);
        g.beginPath();
        let pen = false;
        for (let i = 0; i <= SEG; i++) {
          proj(arc.pts[i * 3], arc.pts[i * 3 + 1], arc.pts[i * 3 + 2]);
          xs[i] = P.x;
          ys[i] = P.y;
          const vis = P.z > 0 || P.r2 > 1;
          vs[i] = vis ? 1 : 0;
          if (vis) {
            pen ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y);
            pen = true;
          } else pen = false;
        }
        g.stroke();
        arcX.push(xs);
        arcY.push(ys);
        arcV.push(vs);
      });

      // limb highlight ring
      const stroke = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      stroke.addColorStop(0, 'rgba(150,210,255,0.95)');
      stroke.addColorStop(0.55, 'rgba(80,150,255,0.35)');
      stroke.addColorStop(1, 'rgba(80,150,255,0)');
      g.strokeStyle = stroke;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.stroke();

      // data for animation layer
      nodeScr = [];
      nodeVecs.forEach(([x, y, z]) => {
        proj(x, y, z);
        if (P.z > 0.05) nodeScr.push({ x: P.x, y: P.y, z: P.z });
      });
      twinkle = [];
      for (let i = 0; i < cityDots.length && twinkle.length < 80; i += 8) {
        const d = cityDots[i];
        proj(d.x, d.y, d.z);
        if (P.z > 0.1)
          twinkle.push({
            x: P.x,
            y: P.y,
            a: d.a,
            p: i,
            s: Math.max(1.4, d.s * scale * 0.8),
          });
      }
    };

    /* ----- DYNAMIC LAYER -----
     * Re-projects arc points, nodes, and twinkle lights EVERY frame so they
     * track the sway perfectly. Uses sub-pixel interpolation for the arc
     * head so it glides instead of stepping between segment indices. */
    const drawDynamic = (now: number) => {
      const t = now / 1000;
      const g = dctx;
      g.clearRect(0, 0, w, h);

      const scale = Math.min(1.35, Math.max(0.55, R / 560));

      // re-project all arc points every frame (tracks sway with zero stutter)
      for (let a = 0; a < arcs.length; a++) {
        const arc = arcs[a];
        let xs = arcX[a], ys = arcY[a], vs = arcV[a];
        if (!xs) { xs = new Float32Array(SEG + 1); arcX[a] = xs; }
        if (!ys) { ys = new Float32Array(SEG + 1); arcY[a] = ys; }
        if (!vs) { vs = new Uint8Array(SEG + 1); arcV[a] = vs; }
        for (let i = 0; i <= SEG; i++) {
          proj(arc.pts[i * 3], arc.pts[i * 3 + 1], arc.pts[i * 3 + 2]);
          xs[i] = P.x;
          ys[i] = P.y;
          vs[i] = P.z > 0 || P.r2 > 1 ? 1 : 0;
        }
      }

      // re-project nodes every frame
      const nodes: { x: number; y: number; z: number }[] = [];
      nodeVecs.forEach(([x, y, z]) => {
        proj(x, y, z);
        if (P.z > 0.05) nodes.push({ x: P.x, y: P.y, z: P.z });
      });

      // re-project twinkle lights every frame
      const twinkles: { x: number; y: number; a: number; p: number; s: number }[] = [];
      for (let i = 0; i < cityDots.length && twinkles.length < 80; i += 8) {
        const d = cityDots[i];
        proj(d.x, d.y, d.z);
        if (P.z > 0.1)
          twinkles.push({ x: P.x, y: P.y, a: d.a, p: i, s: Math.max(1.4, d.s * scale * 0.8) });
      }

      // twinkling lights — gentle breathing
      g.fillStyle = '#B87333';
      for (let i = 0; i < twinkles.length; i++) {
        const d = twinkles[i];
        g.globalAlpha = d.a * (0.4 + 0.6 * Math.sin(t * 1.6 + d.p));
        g.fillRect(d.x - d.s / 2, d.y - d.s / 2, d.s, d.s);
      }
      g.globalAlpha = 1;

      // nodes — smaller, softer origin pulses
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const depthScale = 0.45 + n.z * 0.5;
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3);
        const sz = (7 + pulse * 5) * depthScale;
        g.globalAlpha = Math.min(1, n.z * 2.4) * (0.6 + 0.4 * pulse);
        g.drawImage(nodeSprite, n.x - sz / 2, n.y - sz / 2, sz, sz);
      }
      g.globalAlpha = 1;

      // travelling dots with sub-pixel head interpolation
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      for (let a = 0; a < arcs.length; a++) {
        const arc = arcs[a];
        const raw = ((t + arc.off) / arc.dur) % 1.35;
        if (raw > 1) continue;
        const headT = easeInOut(raw);
        const headF = headT * SEG;
        const hi = Math.min(SEG - 1, Math.floor(headF));
        const frac = headF - hi;
        const trailLen = 26;
        const lo = Math.max(0, hi - trailLen);
        const xs = arcX[a], ys = arcY[a], vs = arcV[a];
        if (!xs || hi <= lo) continue;

        // sub-pixel interpolated head position — glides between segments
        const hiN = hi + 1;
        const hx = xs[hi] + (xs[hiN] - xs[hi]) * frac;
        const hy = ys[hi] + (ys[hiN] - ys[hi]) * frac;
        const hVis = vs[hi] || (frac > 0.5 && vs[hiN]);

        if (Math.abs(xs[hi] - xs[lo]) + Math.abs(ys[hi] - ys[lo]) > 2) {
          const grad = g.createLinearGradient(xs[lo], ys[lo], hx, hy);
          grad.addColorStop(0, 'rgba(184,115,51,0)');
          grad.addColorStop(0.5, 'rgba(184,115,51,0.3)');
          grad.addColorStop(1, 'rgba(184,115,51,0.95)');
          g.strokeStyle = grad;
          g.beginPath();
          let pen = false;
          for (let i = lo; i <= hi; i++) {
            if (vs[i]) {
              pen ? g.lineTo(xs[i], ys[i]) : g.moveTo(xs[i], ys[i]);
              pen = true;
            } else pen = false;
          }
          if (hVis && pen) g.lineTo(hx, hy);
          g.stroke();
        }
        if (hVis)
          g.drawImage(headSprite, hx - 9, hy - 9, 18, 18);
      }
    };

    /* ----- sizing / responsive layout ----- */
    const layout = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      sc.width = Math.round(w * dpr);
      sc.height = Math.round(h * dpr);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dc.width = Math.round(w);
      dc.height = Math.round(h);
      dctx.setTransform(1, 0, 0, 1, 0, 0);

      const mobile = w < 640;
      const tablet = w >= 640 && w < 1024;

      if (mobile) {
        R = Math.min(w * 0.85, h * 0.34);
        cx = w * 0.5;
        cy = h * 0.65;
      } else if (tablet) {
        R = Math.min(w * 0.5, h * 0.38);
        cx = w * 0.7;
        cy = h * 0.62;
      } else {
        R = Math.min(w * 0.38, h * 0.46);
        cx = w * 0.72;
        cy = h * 0.52;
      }

      drawStatic();
      if (reduceMotion) drawDynamic(0);
    };

    /* ----- load real borders ----- */
    loadWorld()
      .then((topo) => {
        if (disposed) return;
        countryPolys = decodeWorld(topo);
        updateGeography();
      })
      .catch((e) =>
        console.warn(
          'GlobeHeroBackground: using built-in map, real borders not loaded:',
          e
        )
      );
    loadIndiaPov()
      .then((india) => {
        if (disposed) return;
        indiaPovPolys = india;
        updateGeography();
      })
      .catch((e) =>
        console.warn(
          'GlobeHeroBackground: India-viewpoint borders not loaded:',
          e
        )
      );
    loadAdminBoundaries()
      .then((boundaries) => {
        if (disposed) return;
        adminBoundaries = boundaries;
        layout();
      })
      .catch((e) =>
        console.warn(
          'GlobeHeroBackground: state/province boundaries not loaded:',
          e
        )
      );

    /* ----- loop with gentle sway (India stays centered) ----- */
    let raf = 0;
    let running = false;
    let lastStatic = 0;
    const SWAY_AMP_LON = 4 * (Math.PI / 180); // ±4° longitude
    const SWAY_AMP_LAT = 2 * (Math.PI / 180); // ±2° latitude
    const SWAY_SPEED = 0.06; // very slow
    const STATIC_REFRESH_MS = 50; // re-rasterize borders/fills ~20×/sec

    const loop = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(loop);

      // update sway every frame so motion is continuous
      if (!reduceMotion) {
        const t = now / 1000;
        swayLon = SWAY_AMP_LON * Math.sin(t * SWAY_SPEED);
        swayLat = SWAY_AMP_LAT * Math.sin(t * SWAY_SPEED * 0.7 + 1.2);
        // heavy static layer (borders/fills/lights) on a throttle
        if (now - lastStatic >= STATIC_REFRESH_MS) {
          lastStatic = now;
          drawStatic();
        }
      }
      // dynamic layer runs every rAF frame — no frame cap, full smoothness
      drawDynamic(now);
    };
    const start = () => {
      if (reduceMotion || running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    buildLights();
    layout();

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(layout);
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? start() : stop()),
      { threshold: 0 }
    );
    io.observe(wrap);

    return () => {
      disposed = true;
      stop();
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`absolute inset-0 pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <canvas ref={staticRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={dynRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
