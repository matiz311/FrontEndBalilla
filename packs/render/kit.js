// The darkroom of the rendered pictures (ADR 0026): what a flat drawing cannot do. Lit models, haze, focus, paper, film, screens.
// Everything is drawn in the units of the picture, 180 x 390, and developed at six times that size.
import * as THREE from 'three';
import {getStroke} from 'perfect-freehand';
export {THREE};
export const S = 6, W = 180, H = 390;
export const chance = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const n = c => Array.from({length: c}, (_, i) => i);
export const sheet = () => { const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; return c; };
/** A transparent layer painted in picture units. */
export function layer(paint) { const c = sheet(), x = c.getContext('2d'); x.scale(S, S); x.lineCap = x.lineJoin = 'round'; paint(x); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = 'none'; return c; }
/** Lays a layer on another: blur in units, blending, opacity, any css filter. */
export function put(base, top, {blur = 0, op = 1, blend = 'source-over', filter = '', dx = 0, dy = 0, zoom = 1} = {}) {
  const x = base.getContext('2d'); x.save(); x.globalAlpha = op; x.globalCompositeOperation = blend; x.filter = `${blur ? `blur(${blur * S}px)` : ''} ${filter}`.trim() || 'none';
  x.translate(W * S / 2 + dx * S, H * S / 2 + dy * S); x.scale(zoom, zoom); x.drawImage(top, -W * S / 2, -H * S / 2); x.restore(); return base;
}
export const fill = c => layer(x => { x.fillStyle = c; x.fillRect(0, 0, W, H); });
export const fade = (stops, from = [0, 0], to = [0, H]) => layer(x => { const g = x.createLinearGradient(...from, ...to); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); });
export const glow = (cx, cy, r, stops, sx = 1, sy = 1) => layer(x => { x.translate(cx, cy); x.scale(sx, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(-900, -900, 1800, 1800); });
export const P = (x, d, f, s, w) => { const p = new Path2D(d); if (f) { x.fillStyle = f; x.fill(p); } if (s) { x.strokeStyle = s; x.lineWidth = w ?? 1; x.stroke(p); } };
export const at = (x, u, v, s, a, go) => { x.save(); x.translate(u, v); x.rotate(a * Math.PI / 180); if (Array.isArray(s)) x.scale(...s); else x.scale(s, s); go(x); x.restore(); };
export const poly = (x, pts, c) => { x.beginPath(); pts.forEach(([u, v], i) => i ? x.lineTo(u, v) : x.moveTo(u, v)); x.closePath(); x.fillStyle = c; x.fill(); };
/** A brush stroke that swells and tapers. `press` along it, 0 to 1. */
export function ink(x, pts, w, c, press = t => 0.35 + 0.6 * Math.sin(Math.PI * t), taper = [w * 2, w * 3]) {
  const fine = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i - 1] ?? pts[i], b = pts[i], d = pts[i + 1], e = pts[i + 2] ?? d, m = Math.max(3, Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / 1.2)); for (let k = 0; k < m; k++) { const t = k / m, q = v => 0.5 * (2 * b[v] + (d[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * d[v] - e[v]) * t * t + (3 * b[v] - a[v] - 3 * d[v] + e[v]) * t ** 3); fine.push([q(0), q(1)]); } } fine.push(pts.at(-1));
  const e = getStroke(fine.map(([u, v], i) => [u * 10, v * 10, press(i / (fine.length - 1))]), {size: w * 10, thinning: 0.85, smoothing: 0.5, streamline: 0.2, simulatePressure: false, start: {taper: taper[0] * 10, cap: true}, end: {taper: taper[1] * 10, cap: true}, last: true});
  poly(x, e.map(([u, v]) => [u / 10, v / 10]), c);
}
const noiseTile = (seed, size) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), d = x.createImageData(size, size), r = chance(seed); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; };
/** Smooth noise from 0 to 1 at several scales. */
export function cloud(seed, scale, octaves = 4, stretch = 1) { const c = sheet(), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; for (const o of n(octaves)) { const t = noiseTile(seed + o * 7, 64), z = scale * S / 2 ** o; x.globalAlpha = o ? 0.5 / o : 1; x.save(); x.scale(z * stretch / 6, z / 6); x.imageSmoothingEnabled = true; const p = x.createPattern(t, 'repeat'); x.fillStyle = p; x.fillRect(0, 0, c.width, c.height); x.restore(); } return c; }
const pixels = (c, go) => { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height); go(d.data, c.width, c.height); x.putImageData(d, 0, 0); return c; };
/** Hand paint on whatever is there: soft blotches of the same colour, lighter and darker, with the edge of a flat brush. */
export function paint(base, seed, much = 0.16, count = 420, size = 22) { const r = chance(seed), t = layer(x => { x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); for (const i of n(count)) { const u = r() * W, v = r() * H, l = size * (0.3 + r()), h = l * (0.25 + r() * 0.35), g = Math.round(128 + (r() - 0.5) * 190); x.globalAlpha = 0.35 + r() * 0.3; at(x, u, v, 1, r() * 60 - 30, () => poly(x, [[-l, -h * r()], [-l * 0.4, -h], [l * 0.7, -h * (0.6 + r() * 0.4)], [l, h * r()], [l * 0.4, h], [-l * 0.8, h * 0.8]], `rgb(${g},${g},${g})`)); } });
  const m = sheet(); put(m, t, {blur: 0.45}); const x = m.getContext('2d'); x.globalCompositeOperation = 'destination-in'; x.drawImage(base, 0, 0); return put(base, m, {blend: 'soft-light', op: Math.min(1, much * 4)}); }
/** The edge of things trembles, as if cut or painted by hand. */
export const wobble = (c, much = 1.2, size = 0.02, seed = 3) => { const id = `w${much}-${size}-${seed}`.replace(/\./g, '_'); if (!document.getElementById(id)) document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${size}" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${much * S}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`); return put(sheet(), c, {filter: `url(#${id})`}); };
export const bloom = (c, much = 0.6, blur = 4, cut = 1.6) => { const b = sheet(); put(b, c, {filter: `brightness(0.75) contrast(${cut})`}); put(c, b, {blur, blend: 'screen', op: much}); return put(c, b, {blur: blur * 3, blend: 'screen', op: much * 0.6}); };
/** Red and blue slide apart, more towards the edges. */
export function split(c, much = 0.5) { const ch = (col, z) => { const t = sheet(); put(t, c, {zoom: z}); const x = t.getContext('2d'); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height); return t; }; const o = fill('#000'); put(o, ch('#f00', 1 + much * 0.01), {blend: 'lighter', dx: much}); put(o, ch('#0f0', 1), {blend: 'lighter'}); put(o, ch('#00f', 1 + much * 0.004), {blend: 'lighter', dx: -much}); return o; }
export const grain = (c, much = 10, seed = 1) => { const r = chance(seed); return pixels(c, (d, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = (r() + r() - 1) * much; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = ((y + b) * w + x + a) * 4; d[i] += v; d[i + 1] += v; d[i + 2] += v; } } }); };
export const vignette = (c, much = 0.5, tone = '#000') => put(c, glow(W / 2, H / 2, 235, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,1)'], [1, tone]], 0.62, 1), {blend: 'multiply', op: much});
/** Old paper: fibres, stains, specks. */
export function paper(base, light, dark, seed = 5) { const c = fill(base), r = chance(seed); put(c, cloud(seed, 60, 5), {blend: 'soft-light', op: 0.55}); put(c, cloud(seed + 3, 9, 3, 2.6), {blend: 'soft-light', op: 0.3}); put(c, layer(x => { for (const i of n(26)) { x.globalAlpha = 0.1 + r() * 0.16; at(x, r() * W, r() * H, 1, r() * 180, () => { x.fillStyle = r() < 0.5 ? dark : light; x.beginPath(); x.ellipse(0, 0, 4 + r() * 26, 3 + r() * 12, 0, 0, 7); x.fill(); }); } }), {blur: 5}); put(c, layer(x => { for (const i of n(150)) { x.globalAlpha = 0.25 + r() * 0.4; x.fillStyle = dark; x.beginPath(); x.arc(r() * W, r() * H, 0.12 + r() * r() * 0.7, 0, 7); x.fill(); } x.strokeStyle = dark; for (const i of n(16)) { x.globalAlpha = 0.12 + r() * 0.15; x.lineWidth = 0.18; const u = r() * W, v = r() * H; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + r() * 20 - 10, v + r() * 12, u + r() * 30 - 15, v + r() * 34); x.stroke(); } })); return c; }
/** A tube screen: rows, a dot mask, a little bleeding. */
export function tube(c, rows = 0.18, pitch = 1) { const o = sheet(); put(o, c); put(o, c, {blur: 0.7, blend: 'screen', op: 0.22}); return put(o, layer(x => { for (let y = 0; y < H; y += pitch) { x.fillStyle = `rgba(0,0,0,${rows})`; x.fillRect(0, y, W, pitch * 0.45); } })); }
/** A scene of lit solids. The plane z = 0 is the picture, x to the right and y down as everywhere else. */
let gl;
export function solids(build, {ambient = 0.9, sky = '#ffffff', ground = '#777788', sun = [[-60, 120, 160], '#ffffff', 2.2], shadow = false, fog, tone = 1} = {}) {
  gl ??= new THREE.WebGLRenderer({alpha: true, antialias: true, preserveDrawingBuffer: true}); gl.setSize(W * S, H * S, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.setClearColor(0, 0); gl.toneMappingExposure = tone;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(H / 2 / 620) * 180 / Math.PI, W / H, 10, 3000); cam.position.set(0, 0, 620); if (fog) sc.fog = new THREE.Fog(...fog);
  sc.add(new THREE.HemisphereLight(sky, ground, ambient)); if (sun) { const l = new THREE.DirectionalLight(sun[1], sun[2]); l.position.set(...sun[0]); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, {left: -220, right: 220, top: 260, bottom: -260, near: 1, far: 900}); l.shadow.radius = 6; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.6; } sc.add(l); }
  build(sc); sc.traverse(o => { if (o.isMesh && shadow) o.castShadow = o.receiveShadow = true; }); gl.render(sc, cam); const c = sheet(); c.getContext('2d').drawImage(gl.domElement, 0, 0); return c;
}
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.9, metalness: 0, flatShading: true, side: THREE.DoubleSide, ...o});
export const mesh = (g, m, [x, y, z = 0] = [0, 0, 0], [a, b, c] = [0, 0, 0]) => { const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.rotation.set(a, b, c); return o; };
export const group = (list, [x, y, z = 0], [a, b, c] = [0, 0, 0], s = 1) => { const g = new THREE.Group(); g.add(...list); g.position.set(x - W / 2, H / 2 - y, z); g.rotation.set(a, b, c); g.scale.setScalar(s); return g; };
/** Corners pushed about: nothing made by hand is regular. */
export const rough = (g, much, seed = 1) => { const r = chance(seed), p = g.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!seen.has(k)) seen.set(k, [r() - 0.5, r() - 0.5, r() - 0.5]); const d = seen.get(k); p.setXYZ(i, p.getX(i) + d[0] * much, p.getY(i) + d[1] * much, p.getZ(i) + d[2] * much); } g.computeVertexNormals(); return g; };
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, k = 10) => new THREE.CylinderGeometry(a, b, h, k), ball = (r, k = 1) => new THREE.IcosahedronGeometry(r, k);
/** A flat outline given depth. */
export const slab = (pts, depth, bevel = 0) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), {depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1});
export const lamp = (sc, c, power, [x, y, z], reach = 0) => { const l = new THREE.PointLight(c, power, reach, 1.6); l.position.set(x - W / 2, H / 2 - y, z); sc.add(l); return l; };
/** The outline of a layer, all around it: the white edge of a sticker. */
export const edge = (c, wide, col) => { const o = sheet(), t = sheet(); for (const i of n(28)) { const a = i * Math.PI / 14; put(t, c, {dx: Math.cos(a) * wide, dy: Math.sin(a) * wide}); } const x = t.getContext('2d'); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height); put(o, t); return put(o, c); };
export const tint = (c, col) => { const o = sheet(); put(o, c); const x = o.getContext('2d'); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, o.width, o.height); return o; };
