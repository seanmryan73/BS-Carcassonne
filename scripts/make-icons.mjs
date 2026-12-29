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
// and the accent ribbon on the top and right edges in the 180-degree HSL complement of the
// pictogram's colour, drawn last as a hard edge. Phones crop icons, so the ribbon sits on a square
// inside the area every mask keeps (the "full" and "adaptive" layouts). Plain Node, no packages:
// PNGs are written with the built-in zlib.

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
// A keep with four battlements, an arched gate and two windows. Strokes stay 20 units or more, so
// the detail still reads in the smallest file (the 48px favicon at scale 0.8 is 3px).

const DY = -14; // centres the castle (its box is y 64..220) on the canvas
const SOLID = [
  { x: 48, y: 108, w: 160, h: 112, r: 6 },   // keep
  { x: 48, y: 64, w: 28, h: 56, r: 5 },      // battlements
  { x: 92, y: 64, w: 28, h: 56, r: 5 },
  { x: 136, y: 64, w: 28, h: 56, r: 5 },
  { x: 180, y: 64, w: 28, h: 56, r: 5 },
];
const HOLES = [
  { x: 104, y: 168, w: 48, h: 56, r: 0 },    // gate, square part (runs past the base)
  { x: 70, y: 138, w: 20, h: 32, r: 4 },     // windows
  { x: 166, y: 138, w: 20, h: 32, r: 4 },
];
const GATE_TOP = { cx: 128, cy: 168, r: 24 }; // gate, round top

function inRoundRect(x, y, b) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + DY;
  const qx = Math.max(Math.abs(x - cx) - (b.w / 2 - b.r), 0);
  const qy = Math.max(Math.abs(y - cy) - (b.h / 2 - b.r), 0);
  return Math.abs(x - cx) <= b.w / 2 && Math.abs(y - cy) <= b.h / 2 && Math.hypot(qx, qy) <= b.r;
}

function inCastle(x, y) {
  if (!SOLID.some(b => inRoundRect(x, y, b))) return false;
  if (HOLES.some(b => inRoundRect(x, y, b))) return false;
  return Math.hypot(x - GATE_TOP.cx, y - (GATE_TOP.cy + DY)) > GATE_TOP.r;
}

// ── Layouts (App-Icon-Standards.md § Mobile icons) ────────────────────────────

const LAYOUTS = {
  full: { scale: 0.8, half: 0.40, stripe: 0.035 },      // iOS, favicon, the website card
  adaptive: { scale: 0.42, half: 0.22, stripe: 0.02 },  // Android maskable icon
};

function draw(size, layoutName) {
  const { scale, half, stripe } = LAYOUTS[layoutName];
  const bg = hexToRgb(BACKGROUND), fg = hexToRgb(CASTLE), ribbon = hexToRgb(RIBBON);
  const px = new Uint8Array(size * size * 4);
  const S = 4;
  const lo = (0.5 - half) * size, hi = (0.5 + half) * size, band = stripe * size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let cover = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          // canvas position -> reference units, with the pictogram scaled about the centre
          const u = 128 + (((x + (sx + 0.5) / S) / size) * 256 - 128) / scale;
          const v = 128 + (((y + (sy + 0.5) / S) / size) * 256 - 128) / scale;
          if (inCastle(u, v)) cover++;
        }
      }
      const t = cover / (S * S);
      let c = bg.map((b, i) => Math.round(b + (fg[i] - b) * t));
      // The ribbon: top and right edges of the inset square, hard edged, drawn last
      const cx = x + 0.5, cy = y + 0.5;
      const inSquare = cx >= lo && cx <= hi && cy >= lo && cy <= hi;
      if (inSquare && (cy <= lo + band || cx >= hi - band)) c = ribbon;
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
  const { scale, half, stripe } = LAYOUTS.full;
  const rect = (b, fill) =>
    `<rect x="${b.x}" y="${b.y + DY}" width="${b.w}" height="${b.h}"${b.r ? ` rx="${b.r}"` : ''} fill="${fill}"/>`;
  const n = v => +v.toFixed(2);
  const lo = n((0.5 - half) * 256), side = n(2 * half * 256), band = n(stripe * 256);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="TillyTally icon">
  <!-- Written by scripts/make-icons.mjs; edit that script, not this file. -->
  <rect width="256" height="256" fill="${BACKGROUND}"/>
  <g transform="translate(128 128) scale(${scale}) translate(-128 -128)">
    ${SOLID.map(b => rect(b, CASTLE)).join('\n    ')}
    ${HOLES.map(b => rect(b, BACKGROUND)).join('\n    ')}
    <circle cx="${GATE_TOP.cx}" cy="${GATE_TOP.cy + DY}" r="${GATE_TOP.r}" fill="${BACKGROUND}"/>
  </g>
  <rect x="${lo}" y="${lo}" width="${side}" height="${band}" fill="${RIBBON}"/>
  <rect x="${n(lo + side - band)}" y="${lo}" width="${band}" height="${side}" fill="${RIBBON}"/>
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
