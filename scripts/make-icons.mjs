// Author  : Sean Ryan
// Company : BagPipes
//
// Draws TillyTally's app icon and writes every icon file the app uses. Run it after changing the
// design, then commit the files it writes; never edit those files by hand:
//
//   node scripts/make-icons.mjs
//
// Follows the vault's App-Icon-Standards.md (AA Pictogram style, § Mobile icons): a pictogram on
// the near-black #07070B background, drawn on a 256-unit reference canvas with 4x4 supersampling,
// and the accent ribbon flush on the top and right edges in the 180-degree HSL complement of the
// pictogram's colour, drawn last as a hard edge. Plain Node, no packages: PNGs are written with
// the built-in zlib.

import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ── Colours ───────────────────────────────────────────────────────────────────

const BACKGROUND = '#07070b';
// The ribbon is DarkRoom's aqua (its "you" colour, #2dd4bf, as on the BagPipes site). The castle
// is its 180-degree HSL complement, so the ribbon is the castle's complement as the standard asks.
const RIBBON = '#2dd4bf';
const CASTLE = complement(RIBBON); // #d42d42
const TEETH_COLOUR = '#e5e8f7'; // DarkRoom's text colour: the teeth and the glint in the eyes

function hexToRgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }

function complement(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : (l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn));
  let h = d === 0 ? 0 : mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 180) % 360;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

// ── The castle, on the 256-unit reference canvas ──────────────────────────────
// Two towers with battlements and a lower wall between them, with a pennant flying from the left
// tower (Carcassonne's pennants) in the ribbon's aqua. The castle grins (Sean, 2026-12-29: "a
// smiling face with teeth"): round eyes with a glint in the towers, and a wide toothy smile in the
// wall where the gate was, with aqua eyebrows and lips. Shapes stay 8 units or more, so they
// still read in the 48px favicon.

const SOLID = [
  { x: 40, y: 92, w: 52, h: 128, r: 4 },     // left tower
  { x: 164, y: 92, w: 52, h: 128, r: 4 },    // right tower
  { x: 40, y: 70, w: 18, h: 30, r: 4 },      // tower battlements
  { x: 74, y: 70, w: 18, h: 30, r: 4 },
  { x: 164, y: 70, w: 18, h: 30, r: 4 },
  { x: 198, y: 70, w: 18, h: 30, r: 4 },
  { x: 88, y: 124, w: 80, h: 96, r: 0 },     // wall
  { x: 101, y: 106, w: 18, h: 24, r: 4 },    // wall battlements
  { x: 137, y: 106, w: 18, h: 24, r: 4 },
  { x: 62, y: 30, w: 8, h: 70, r: 3 },       // flag pole
];
const EYES = [{ cx: 66, cy: 146, r: 13 }, { cx: 190, cy: 146, r: 13 }];
const GLINTS = [{ cx: 71, cy: 140, r: 4.5 }, { cx: 195, cy: 140, r: 4.5 }];
const MOUTH = { cx: 128, cy: 160, rx: 36, ry: 32 }; // the lower half of this ellipse
const TEETH = [                              // cut to the mouth's shape
  { x: 101, y: 160, w: 11, h: 13, r: 2 },    // top row
  { x: 115, y: 160, w: 11, h: 13, r: 2 },
  { x: 129, y: 160, w: 11, h: 13, r: 2 },
  { x: 143, y: 160, w: 11, h: 13, r: 2 },
  { x: 112, y: 178, w: 11, h: 16, r: 2 },    // bottom row
  { x: 133, y: 178, w: 11, h: 16, r: 2 },
];
const BROWS = [                              // aqua, raised a little at the inside ends (friendly)
  { ax: 50, ay: 125, bx: 80, by: 119, r: 4.5 },
  { ax: 176, ay: 119, bx: 206, by: 125, r: 4.5 },
];
const LIP = 7;                               // aqua lips: this wide around the mouth
const FLAG = [[70, 32], [70, 62], [114, 47]];   // pennant, a triangle off the pole

// Centre the whole picture (pole top to base) on the canvas
const TOP = 30, BOTTOM = 220, DY = 128 - (TOP + BOTTOM) / 2;

function inRoundRect(x, y, b) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + DY;
  const qx = Math.max(Math.abs(x - cx) - (b.w / 2 - b.r), 0);
  const qy = Math.max(Math.abs(y - cy) - (b.h / 2 - b.r), 0);
  return Math.abs(x - cx) <= b.w / 2 && Math.abs(y - cy) <= b.h / 2 && Math.hypot(qx, qy) <= b.r;
}

function inTriangle(x, y, [[ax, ay], [bx, by], [cx, cy]]) {
  ay += DY; by += DY; cy += DY;
  const s = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
  const d1 = s(x, y, ax, ay, bx, by), d2 = s(x, y, bx, by, cx, cy), d3 = s(x, y, cx, cy, ax, ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

const inCircle = (x, y, c) => Math.hypot(x - c.cx, y - (c.cy + DY)) <= c.r;
const inMouth = (x, y) =>
  y >= MOUTH.cy + DY && ((x - MOUTH.cx) / MOUTH.rx) ** 2 + ((y - MOUTH.cy - DY) / MOUTH.ry) ** 2 <= 1;

function inCapsule(x, y, c) {
  const ay = c.ay + DY, by = c.by + DY, dx = c.bx - c.ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (c.ax + t * dx), y - (ay + t * dy)) <= c.r;
}
// The lips: a band along the top of the mouth and a rim round its lower curve
const LIP_TOP = { x: MOUTH.cx - MOUTH.rx - LIP, y: MOUTH.cy - LIP, w: 2 * (MOUTH.rx + LIP), h: LIP, r: LIP / 2 };
const inLips = (x, y) => inRoundRect(x, y, LIP_TOP) || (y >= MOUTH.cy + DY &&
  ((x - MOUTH.cx) / (MOUTH.rx + LIP)) ** 2 + ((y - MOUTH.cy - DY) / (MOUTH.ry + LIP)) ** 2 <= 1);

// What a sample point shows: 'flag' (aqua), 'teeth', 'castle' or nothing (the background)
function shapeAt(x, y) {
  if (inTriangle(x, y, FLAG)) return 'flag';
  if (!SOLID.some(b => inRoundRect(x, y, b))) return null;
  if (BROWS.some(c => inCapsule(x, y, c))) return 'flag';
  if (inLips(x, y) && !inMouth(x, y)) return 'flag';
  if (GLINTS.some(c => inCircle(x, y, c))) return 'teeth';
  if (EYES.some(c => inCircle(x, y, c))) return null;
  if (inMouth(x, y)) return TEETH.some(b => inRoundRect(x, y, b)) ? 'teeth' : null;
  return 'castle';
}

// ── Drawing ───────────────────────────────────────────────────────────────────
// The ribbon follows the standard's Border Accent rule, as on every other BagPipes icon: the top
// rows and right columns, flush to the edges, max(1, round(size / 16)) px thick, drawn last.
// (Sean, 2026-12-29: "all the way to the right and top", like the others. The § Mobile icons inset
// layout was tried first; an iPhone's rounded corners trim the ribbon's ends a little.)

const SCALE = { full: 0.8, adaptive: 0.5 }; // adaptive: Android crops it to its own shape

function draw(size, layoutName) {
  const scale = SCALE[layoutName];
  const bg = hexToRgb(BACKGROUND);
  const colours = { castle: hexToRgb(CASTLE), flag: hexToRgb(RIBBON), teeth: hexToRgb(TEETH_COLOUR) };
  const ribbon = hexToRgb(RIBBON);
  const band = Math.max(1, Math.round(size / 16));
  const px = new Uint8Array(size * size * 4);
  const S = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Each sample adds the colour it lands on; the average is the pixel (multi-colour AA)
      const sum = [0, 0, 0];
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const u = 128 + (((x + (sx + 0.5) / S) / size) * 256 - 128) / scale;
          const v = 128 + (((y + (sy + 0.5) / S) / size) * 256 - 128) / scale;
          const c = colours[shapeAt(u, v)] ?? bg;
          for (let i = 0; i < 3; i++) sum[i] += c[i];
        }
      }
      let c = sum.map(v => Math.round(v / (S * S)));
      if (y < band || x >= size - band) c = ribbon;
      px.set([...c, 255], (y * size + x) * 4);
    }
  }
  return px;
}

// ── PNG writer ────────────────────────────────────────────────────────────────

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    Buffer.from(rgba.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ── SVG (the same geometry, full layout) ──────────────────────────────────────

function svg() {
  const rect = (b, fill) =>
    `<rect x="${b.x}" y="${b.y + DY}" width="${b.w}" height="${b.h}"${b.r ? ` rx="${b.r}"` : ''} fill="${fill}"/>`;
  const flag = FLAG.map(([x, y]) => `${x},${y + DY}`).join(' ');
  const circle = (c, fill) => `<circle cx="${c.cx}" cy="${c.cy + DY}" r="${c.r}" fill="${fill}"/>`;
  const { cx, cy, rx, ry } = MOUTH;
  const mouth = `M ${cx - rx} ${cy + DY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy + DY} Z`;
  const lr = rx + LIP, lry = ry + LIP;
  const lips = `M ${cx - lr} ${cy + DY} A ${lr} ${lry} 0 0 0 ${cx + lr} ${cy + DY} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="TillyTally icon">
  <!-- Written by scripts/make-icons.mjs; edit that script, not this file. -->
  <rect width="256" height="256" fill="${BACKGROUND}"/>
  <g transform="translate(128 128) scale(${SCALE.full}) translate(-128 -128)">
    ${SOLID.map(b => rect(b, CASTLE)).join('\n    ')}
    ${EYES.map(c => circle(c, BACKGROUND)).join('\n    ')}
    ${GLINTS.map(c => circle(c, TEETH_COLOUR)).join('\n    ')}
    ${rect(LIP_TOP, RIBBON)}
    <path d="${lips}" fill="${RIBBON}"/>
    <clipPath id="mouth"><path d="${mouth}"/></clipPath>
    <path d="${mouth}" fill="${BACKGROUND}"/>
    <g clip-path="url(#mouth)">
      ${TEETH.map(b => rect(b, TEETH_COLOUR)).join('\n      ')}
    </g>
    ${BROWS.map(c => `<line x1="${c.ax}" y1="${c.ay + DY}" x2="${c.bx}" y2="${c.by + DY}" stroke="${RIBBON}" stroke-width="${2 * c.r}" stroke-linecap="round"/>`).join('\n    ')}
    <polygon points="${flag}" fill="${RIBBON}"/>
  </g>
  <rect width="256" height="16" fill="${RIBBON}"/>
  <rect x="240" width="16" height="256" fill="${RIBBON}"/>
</svg>
`;
}

// ── Files ─────────────────────────────────────────────────────────────────────

const FILES = [
  ['icons/icon-192.png', 192, 'full'],
  ['icons/icon-512.png', 512, 'full'],
  ['icons/apple-touch-icon.png', 180, 'full'],      // iPhone home screen
  ['icons/icon-maskable-512.png', 512, 'adaptive'], // Android crops this one to its own shape
  ['icons/favicon-48.png', 48, 'full'],
];
for (const [file, size, layout] of FILES) {
  writeFileSync(join(ROOT, file), png(size, draw(size, layout)));
  console.log(`${file}  ${size}px  ${layout}`);
}
writeFileSync(join(ROOT, 'icon.svg'), svg());
console.log(`icon.svg  castle ${CASTLE}, ribbon ${RIBBON}`);
