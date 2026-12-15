// Code-built cabin parts for models whose file has no usable interior.
//
// Everything is in car coordinates, metres: x forward, y up, z towards the
// passenger (the driver sits at negative z). A recipe in CABINS places seats,
// dashboard, working dials, steering wheel and trim inside the real body shell;
// glbCar.js calls buildCabin() when a catalog entry has `glb.cabin`.
// The recipes follow photos of the real cars (layout, proportions, materials).
import * as THREE from 'three';

/* ---------- textures ---------- */
const DIAL_A0 = -120 * Math.PI / 180, DIAL_SWEEP = 240 * Math.PI / 180;   // needle angle from 12 o'clock, clockwise

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const grain = (g, w, h, lo, hi, n) => {
  for (let i = 0; i < n; i++) { const v = lo + Math.floor(Math.random() * (hi - lo)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
};

// A printed dial: `max` at full sweep, a number every `step`, optional red zone.
function dialTexture({ max, step, label = '', redFrom = null, face = '#0c0c0e', ink = '#f4f1e6', minor = 2, font = 'Georgia, serif', sub = '' }) {
  return canvasTex(256, 256, g => {
    g.fillStyle = face; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 21px ${font}`;
    for (let v = 0; v <= max + 1e-6; v += step / minor) {
      const th = DIAL_A0 + DIAL_SWEEP * v / max, major = Math.abs(v / step - Math.round(v / step)) < 1e-6;
      const sx = Math.sin(th), cy = -Math.cos(th), r1 = major ? 94 : 105;
      g.strokeStyle = redFrom != null && v >= redFrom ? '#e23a2e' : ink; g.lineWidth = major ? 5 : 2;
      g.beginPath(); g.moveTo(128 + sx * r1, 128 + cy * r1); g.lineTo(128 + sx * 117, 128 + cy * 117); g.stroke();
      if (major) { g.fillStyle = g.strokeStyle; g.fillText(String(Math.round(v)), 128 + sx * 72, 128 + cy * 72); }
    }
    g.fillStyle = '#a9a595'; g.font = `15px ${font}`; g.fillText(label, 128, 188);
    if (sub) { g.font = `12px ${font}`; g.fillText(sub, 128, 82); }
  });
}

// Small auxiliary gauge: a short arc with two end labels (optionally two half-gauges, `b2`).
function miniDialTexture(a, b, label, { face = '#0c0c0e', ink = '#f4f1e6', font = 'Georgia, serif' } = {}) {
  return canvasTex(128, 128, g => {
    g.fillStyle = face; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill();
    g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.arc(64, 70, 40, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    for (let i = 0; i <= 4; i++) { const t = Math.PI * (1.15 + 0.7 * i / 4); g.beginPath(); g.moveTo(64 + Math.cos(t) * 40, 70 + Math.sin(t) * 40); g.lineTo(64 + Math.cos(t) * 48, 70 + Math.sin(t) * 48); g.stroke(); }
    g.fillStyle = ink; g.font = `bold 15px ${font}`; g.textAlign = 'center';
    g.fillText(a, 22, 66); g.fillText(b, 106, 66);
    g.fillStyle = '#a9a595'; g.font = `13px ${font}`; g.fillText(label, 64, 100);
    g.strokeStyle = '#e8642e'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 76); g.lineTo(82, 36); g.stroke();
  });
}

// Clock face with hands at 10:10.
function clockTexture({ face = '#0c0c0e', ink = '#f4f1e6', label = '', font = 'Georgia, serif' } = {}) {
  return canvasTex(256, 256, g => {
    g.fillStyle = face; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.strokeStyle = ink; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 24px ${font}`;
    for (let i = 0; i < 60; i++) {
      const t = i / 60 * Math.PI * 2, big = i % 5 === 0, r0 = big ? 100 : 110;
      g.lineWidth = big ? 5 : 2; g.beginPath(); g.moveTo(128 + Math.sin(t) * r0, 128 - Math.cos(t) * r0); g.lineTo(128 + Math.sin(t) * 118, 128 - Math.cos(t) * 118); g.stroke();
      if (big && i % 15 === 0) g.fillText(String(i / 5 || 12), 128 + Math.sin(t) * 78, 128 - Math.cos(t) * 78);
    }
    g.fillStyle = '#a9a595'; g.font = `14px ${font}`; g.fillText(label, 128, 170);
    g.strokeStyle = '#e8642e'; g.lineCap = 'round';
    const hand = (t, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(t) * len, 128 - Math.cos(t) * len); g.stroke(); };
    hand(-Math.PI / 3 - 0.08, 62, 7); hand(Math.PI / 3, 92, 5);
  });
}

// Digital instrument face (Audi "virtual cockpit" style): thin coloured arc, numbers, dark glass.
function digitalDialTexture({ max, step, label, redFrom = null, accent = '#e8202a' }) {
  return canvasTex(256, 256, g => {
    const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    gr.addColorStop(0, '#1a1d22'); gr.addColorStop(1, '#050608');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#2a2f37';
    g.beginPath(); g.arc(128, 128, 110, DIAL_A0 - Math.PI / 2, DIAL_A0 + DIAL_SWEEP - Math.PI / 2); g.stroke();
    if (redFrom != null) { g.strokeStyle = accent; g.beginPath(); g.arc(128, 128, 110, DIAL_A0 + DIAL_SWEEP * redFrom / max - Math.PI / 2, DIAL_A0 + DIAL_SWEEP - Math.PI / 2); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 19px Arial, sans-serif';
    for (let v = 0; v <= max + 1e-6; v += step) {
      const th = DIAL_A0 + DIAL_SWEEP * v / max, sx = Math.sin(th), cy = -Math.cos(th);
      g.strokeStyle = '#d9dde3'; g.lineWidth = 3; g.beginPath(); g.moveTo(128 + sx * 96, 128 + cy * 96); g.lineTo(128 + sx * 106, 128 + cy * 106); g.stroke();
      g.fillStyle = redFrom != null && v >= redFrom ? accent : '#e9edf2'; g.fillText(String(Math.round(v)), 128 + sx * 76, 128 + cy * 76);
    }
    g.fillStyle = '#8d96a3'; g.font = '14px Arial, sans-serif'; g.fillText(label, 128, 180);
  });
}

// Leather: a fine grain, used as a tint mask (white = the material colour).
const leatherTex = (rep = 14) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); grain(g, w, h, 205, 255, 2600); }, [rep, rep]);
// Perforated leather: a grid of small holes. One tile = 1 / rep metres.
const perforatedTex = (rep = 40) => canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, w, h); grain(g, w, h, 215, 255, 500);
  g.fillStyle = '#5a5a5a';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(8 + x * 16 + (y % 2) * 8, 8 + y * 16, 2.1, 0, 7); g.fill(); }
}, [rep, rep]);
// Pleated upholstery: soft ribs across v.
const pleatTex = (rep = 18) => canvasTex(8, 64, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#6f6f6f'); gr.addColorStop(0.1, '#ffffff'); gr.addColorStop(0.85, '#e2e2e2'); gr.addColorStop(1, '#666666');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, [1, rep]);
function carpetTexture() {
  return canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); grain(g, w, h, 90, 200, 900); }, [14, 14]);
}
// 2x2 twill carbon fibre (coloured, use with a white material).
const carbonTex = (rep = 45) => canvasTex(64, 64, g => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const along = ((x + y) >> 1) % 2 === 0, gr = along ? g.createLinearGradient(x * 8, 0, x * 8 + 8, 0) : g.createLinearGradient(0, y * 8, 0, y * 8 + 8);
    gr.addColorStop(0, '#0d0e10'); gr.addColorStop(0.5, along ? '#3b3e44' : '#25272b'); gr.addColorStop(1, '#0d0e10');
    g.fillStyle = gr; g.fillRect(x * 8, y * 8, 8, 8);
  }
}, [rep, rep]);
const brushedTex = () => canvasTex(256, 16, (g, w, h) => {
  g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { const v = 170 + Math.floor(Math.random() * 85); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, Math.random() * h, w, 0.6); }
}, [6, 6]);
// Slotted grille (speaker / defrost vent).
const grilleTex = (rep = 60) => canvasTex(16, 16, (g, w, h) => { g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, w, h); g.fillStyle = '#050505'; g.fillRect(0, 4, w, 8); }, [rep, rep]);

// Logos and badges, drawn on a transparent canvas.
const audiRingsTex = () => canvasTex(256, 96, g => {
  g.strokeStyle = '#e8e9ec'; g.lineWidth = 9;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(50 + i * 52, 48, 34, 0, 7); g.stroke(); }
});
const starTex = (ring = true) => canvasTex(128, 128, g => {
  g.strokeStyle = '#e9e9e9'; g.fillStyle = '#e9e9e9'; g.lineWidth = 6;
  if (ring) { g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); }
  for (let i = 0; i < 3; i++) {
    const t = i * Math.PI * 2 / 3;
    g.beginPath(); g.moveTo(64 + Math.sin(t) * 54, 64 - Math.cos(t) * 54);
    g.lineTo(64 + Math.sin(t + 1.2) * 9, 64 - Math.cos(t + 1.2) * 9); g.lineTo(64 + Math.sin(t - 1.2) * 9, 64 - Math.cos(t - 1.2) * 9); g.closePath(); g.fill();
  }
});
const crestTex = () => canvasTex(128, 160, g => {     // Porsche-style crest: gold shield, red and black quarters
  const sh = () => { g.beginPath(); g.moveTo(14, 10); g.lineTo(114, 10); g.lineTo(114, 92); g.quadraticCurveTo(110, 136, 64, 154); g.quadraticCurveTo(18, 136, 14, 92); g.closePath(); };
  sh(); g.fillStyle = '#c9a24a'; g.fill();
  g.save(); sh(); g.clip();
  g.fillStyle = '#1a1a1a'; for (let i = 0; i < 4; i++) g.fillRect(22, 46 + i * 24, 34, 10); for (let i = 0; i < 4; i++) g.fillRect(72, 34 + i * 24, 34, 10);
  g.fillStyle = '#b3141c'; g.fillRect(22, 112, 34, 10); g.fillRect(72, 34, 34, 10);
  g.fillStyle = '#e3c06a'; g.fillRect(48, 50, 32, 40);
  g.restore(); g.strokeStyle = '#8a6a26'; g.lineWidth = 5; sh(); g.stroke();
});
const textTex = (text, { w = 256, h = 64, font = 'italic bold 40px Georgia, serif', color = '#e8e8e8', stroke = null } = {}) => canvasTex(w, h, g => {
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.strokeText(text, w / 2, h / 2); }
  g.fillStyle = color; g.fillText(text, w / 2, h / 2);
});

// The virtual cockpit's centre panel: gear, map strip and trip data.
const vcCentreTex = () => canvasTex(256, 192, (g, w, h) => {
  g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1c3550'; g.lineWidth = 5;
  for (const [a, b, c, d] of [[20, 150, 236, 110], [70, 192, 140, 60], [150, 192, 210, 70]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.strokeStyle = '#4fb3ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(90, 190); g.lineTo(120, 120); g.lineTo(180, 92); g.stroke();
  g.fillStyle = '#e8202a'; g.fillRect(0, 0, w, 4);
  g.fillStyle = '#f0f3f7'; g.textAlign = 'center'; g.font = 'bold 54px Arial, sans-serif'; g.fillText('D', 128, 62);
  g.font = '15px Arial, sans-serif'; g.fillStyle = '#9aa4b1'; g.fillText('PRND  ·  quattro', 128, 88);
});

/* ---------- geometry helpers ---------- */
// Box with rounded edges and corners, centred on the origin; UVs are in metres.
function rboxGeo(w, h, d, r = 0.01) {
  const b = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  const iw = w - 2 * b, ih = h - 2 * b, rr = Math.min(b, iw / 2, ih / 2) * 0.9;
  const x0 = -iw / 2, y0 = -ih / 2, s = new THREE.Shape();
  s.moveTo(x0 + rr, y0); s.lineTo(x0 + iw - rr, y0); s.quadraticCurveTo(x0 + iw, y0, x0 + iw, y0 + rr);
  s.lineTo(x0 + iw, y0 + ih - rr); s.quadraticCurveTo(x0 + iw, y0 + ih, x0 + iw - rr, y0 + ih);
  s.lineTo(x0 + rr, y0 + ih); s.quadraticCurveTo(x0, y0 + ih, x0, y0 + ih - rr);
  s.lineTo(x0, y0 + rr); s.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const depth = Math.max(1e-4, d - 2 * b);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 3 });
  g.translate(0, 0, -depth / 2);
  return g;
}
// smooth maximum of a and b (k = blend width)
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;

/* ---------- the kit ---------- */
function createKit(paint) {
  const group = new THREE.Group();
  group.name = 'cabin';
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const mats = {
    paint,                                                             // follows the body colour
    leather: std({ color: 0x8c1c1c, roughness: 0.5, map: pleatTex() }),   // seat inserts
    leatherPlain: std({ color: 0x8c1c1c, roughness: 0.55, map: leatherTex() }),   // bolsters, door trim
    carpet: std({ color: 0x8c1c1c, roughness: 1, map: carpetTexture() }),
    chrome: std({ color: 0xffffff, metalness: 1, roughness: 0.08 }),
    alu: std({ color: 0xc4c7cc, metalness: 0.9, roughness: 0.32, map: brushedTex() }),
    ivory: std({ color: 0xeee6cf, roughness: 0.3 }),
    dark: std({ color: 0x121214, roughness: 0.7 }),
    rubber: std({ color: 0x0c0c0d, roughness: 0.9 }),
    gloss: std({ color: 0x050506, roughness: 0.12, metalness: 0.3 }),
    headliner: std({ color: 0xd9d2bd, roughness: 0.95, side: THREE.DoubleSide }),
    needle: new THREE.MeshBasicMaterial({ color: 0xff4a2e }),
    glow: new THREE.MeshBasicMaterial({ color: 0xd01822 }),
  };
  const add = (geo, mat, parent) => { const o = new THREE.Mesh(geo, mat); o.castShadow = false; o.receiveShadow = true; (parent || group).add(o); return o; };
  const place = (o, pos, rot) => { if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); return o; };

  const kit = {
    group, mats, add,
    needles: {},          // kind → { pivot, max }
    steer: null,          // group that spins with the steering
    grp(pos, rot, parent) { const g = place(new THREE.Group(), pos, rot); (parent || group).add(g); return g; },
    // axis-aligned box: size [x, y, z] centred at pos
    box(size, mat, pos, rot, parent) { return place(add(new THREE.BoxGeometry(...size), mat, parent), pos, rot); },
    // rounded box
    rbox(size, r, mat, pos, rot, parent) { return place(add(rboxGeo(...size, r), mat, parent), pos, rot); },
    // side profile (points [x, y]) extruded across the car from z0 to z1 with rounded edges
    profile(pts, z0, z1, mat, bevel = 0.02, smooth = false, parent) {
      let shape;
      if (smooth) {
        const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'centripetal');
        shape = new THREE.Shape(c.getPoints(pts.length * 8).map(v => new THREE.Vector2(v.x, v.y)));
      } else shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
      const b = Math.min(bevel, (z1 - z0) / 2.2);
      const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 8 });
      g.translate(0, 0, z0 + b);
      return add(g, mat, parent);
    },
    // front outline (points [z, y]) extruded along x, from x0 back to x0 - depth
    face(pts, x0, depth, mat, bevel = 0.006, parent) {
      const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
      const b = Math.min(bevel, depth / 2.2);
      const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
      g.translate(0, 0, b); g.rotateY(-Math.PI / 2); g.translate(x0, 0, 0);
      return add(g, mat, parent);
    },
    // cylinder along an axis ('x' | 'y' | 'z')
    cyl(r, len, axis, mat, pos, parent, r2 = r, seg = 20) {
      const g = new THREE.CylinderGeometry(r2, r, len, seg);
      if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
      return place(add(g, mat, parent), pos);
    },
    // smooth tube through points [x, y, z]
    tube(pts, r, mat, closed = false, parent, seg) {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'centripetal');
      return add(new THREE.TubeGeometry(c, seg || pts.length * 10, r, 8, closed), mat, parent);
    },
    // flat picture facing the driver (normal −x), e.g. a logo or a badge
    decal(tex, w, h, pos, tilt = 0, parent, opts = {}) {
      const g = new THREE.PlaneGeometry(w, h); g.rotateY(-Math.PI / 2);
      const mt = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, ...opts });
      const o = add(g, mt, parent); o.position.set(...pos); o.rotation.z = -tilt; return o;
    },
    // bucket seat. x0 = front edge, x1 = rear of the cushion, yTop = cushion top, backTop = top of the backrest.
    // style: 'sport' (deep bolsters, integrated headrest), 'highback' (flatter, integrated headrest), 'classic' (low back)
    seat({ z, x0, x1, yTop, backTop, width = 0.46, rake = 0.2, floor, style = 'classic', insert = mats.leather, bolster = mats.leatherPlain, shell = mats.dark, stitch }) {
      const g = kit.grp([x1, yTop, z]);
      const L = x0 - x1, ang = Math.atan(rake), H = (backTop - yTop) / Math.cos(ang);
      const deep = style === 'sport' ? 0.075 : style === 'highback' ? 0.045 : 0.022, iw = width - 0.17;
      // cushion: insert between two bolsters, rolled front edge
      const cu = kit.grp([0, 0, 0], [0, 0, 0.06], g);
      kit.rbox([L - 0.04, 0.1, iw], 0.03, insert, [L / 2 - 0.01, -0.05, 0], null, cu);
      for (const s of [1, -1]) kit.rbox([L - 0.02, 0.12 + deep, 0.09], 0.04, bolster, [L / 2, -0.06 + deep / 2, s * (width / 2 - 0.045)], null, cu);
      kit.rbox([0.08, 0.12, iw + 0.02], 0.035, bolster, [L - 0.035, -0.065, 0], null, cu);
      if (floor !== undefined && yTop - 0.11 > floor) {
        const hh = yTop - 0.11 - floor;
        kit.rbox([L * 0.8, hh, width * 0.8], 0.01, shell, [L * 0.48, -0.11 - hh / 2, 0], null, g);
      }
      // backrest, leaning back by `rake`
      const bk = kit.grp([0.0, 0.01, 0], [0, 0, ang], g);
      const Hb = style === 'classic' ? H : H * 0.72;
      kit.rbox([0.09, Hb - 0.02, iw], 0.035, insert, [-0.035, Hb / 2 + 0.01, 0], null, bk);
      for (const s of [1, -1]) {
        kit.rbox([0.1 + deep * 1.3, Hb * (style === 'classic' ? 0.95 : 0.78), 0.09], 0.04, bolster, [-0.03 + deep * 0.4, Hb * (style === 'classic' ? 0.5 : 0.4), s * (width / 2 - 0.045)], [0, s * (0.1 + deep * 1.6), 0], bk);
      }
      kit.rbox([0.11, 0.08, width - 0.02], 0.035, bolster, [-0.05, style === 'classic' ? H - 0.03 : Hb * 0.9, 0], null, bk);   // top roll / shoulders
      if (style !== 'classic') {
        // integrated headrest: narrower top section with a slot for the belt
        const hw = width * (style === 'sport' ? 0.56 : 0.6), hh = H - Hb + 0.02;
        kit.rbox([0.1, hh, hw], 0.045, bolster, [-0.055, Hb + hh / 2 - 0.02, 0], null, bk);
        kit.rbox([0.02, hh * 0.62, hw - 0.08], 0.008, insert, [-0.006, Hb + hh * 0.48, 0], null, bk);
        if (style === 'sport') for (const s of [1, -1]) kit.rbox([0.115, 0.06, 0.035], 0.012, mats.rubber, [-0.055, Hb + 0.01, s * (width / 2 - 0.08)], null, bk);
      }
      kit.rbox([0.03, H * 0.98, width - 0.03], 0.014, shell, [-0.095, H * 0.49, 0], null, bk);      // rear shell
      if (stitch) {                                                                                   // contrast stitching along the bolsters
        for (const s of [1, -1]) kit.tube([[-0.0, 0.05, s * (iw / 2 + 0.002)], [0.012, Hb * 0.5, s * (iw / 2 + 0.002)], [-0.0, Hb * 0.95, s * (iw / 2 + 0.002)]], 0.0016, stitch, false, bk);
      }
      return g;
    },
    // round instrument facing the driver. tilt = how far the face leans back (radians)
    dial({ pos, r, tilt = 0, texture, kind, max, bezel = mats.chrome, housing = null, depth = 0.04 }) {
      const g = kit.grp(pos, [0, 0, -tilt]);
      const face = new THREE.CircleGeometry(r, 40); face.rotateY(-Math.PI / 2);
      add(face, new THREE.MeshBasicMaterial({ map: texture }), g);
      const ring = new THREE.TorusGeometry(r * 1.02, r * 0.07, 10, 40); ring.rotateY(Math.PI / 2); ring.translate(-0.002, 0, 0);
      add(ring, bezel, g);
      if (housing) {   // a tube the dial sits in, open at the back of the hood
        const h = new THREE.CylinderGeometry(r * 1.12, r * 1.12, depth, 32, 1, true); h.rotateZ(Math.PI / 2); h.translate(depth / 2 - 0.004, 0, 0);
        add(h, housing, g);
      }
      if (kind) {
        const ng = new THREE.BoxGeometry(0.002, r * 0.86, r * 0.07); ng.translate(0, r * 0.3, 0);
        const cap = new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.006, 14); cap.rotateZ(Math.PI / 2);
        const piv = new THREE.Group(); piv.position.x = -0.004; piv.rotation.x = DIAL_A0;
        piv.add(new THREE.Mesh(ng, mats.needle), new THREE.Mesh(cap, mats.dark));
        g.add(piv);
        kit.needles[kind] = { pivot: piv, max };
      }
      return g;
    },
    // steering wheel at pos; tilt = angle of the column below horizontal. Children of `spin` turn.
    // spokes: [{ a (angle from 12 o'clock, clockwise as the driver sees it), w, t, mat }]
    // flat: flat-bottom rim at flat × r below the centre. hub: { shape: 'round' | 'pad', r | w, h, mat }
    wheel({ pos, tilt, r, rim = mats.dark, rimTube = 0.014, flat = 0, spokes = [{ a: Math.PI / 2 }, { a: -Math.PI / 2 }], spokeMat, hub = {}, logo, logoSize = 0.05, hornRing = 0, column = 0.3, columnMat = mats.dark }) {
      const g = kit.grp(pos, [0, 0, -tilt]);
      const spin = kit.grp([0, 0, 0], null, g);
      const pts = [];
      for (let i = 0; i < 96; i++) {
        const t = i / 96 * Math.PI * 2; let y = r * Math.cos(t); const zz = r * Math.sin(t);
        if (flat) y = smax(y, -flat * r, 0.03);
        pts.push([0, y, zz]);
      }
      kit.tube(pts, rimTube, rim, true, spin, 192);
      const rimAt = a => (flat && Math.cos(a) < 0 ? Math.min(r, flat * r / -Math.cos(a)) : r);
      const hubR = hub.r || 0.045;
      for (const sp of spokes) {
        const w = sp.w || 0.03, t = sp.t || 0.012, from = hubR * 0.7, len = rimAt(sp.a) - from - rimTube * 0.3;
        const geo = rboxGeo(t, len, w, Math.min(t, w) * 0.45); geo.translate(0.008, from + len / 2, 0); geo.rotateX(sp.a);
        add(geo, sp.mat || spokeMat || rim, spin);
      }
      let front = -0.012;
      if (hub.shape === 'pad') {
        const d = hub.d || 0.06;
        kit.rbox([d, hub.h, hub.w], Math.min(hub.h, hub.w) * 0.25, hub.mat || mats.dark, [0.02, hub.y || 0, 0], null, spin);
        front = 0.02 - d / 2 - 0.001;
      } else {
        const hg = new THREE.CylinderGeometry(hubR, hubR * 1.12, 0.05, 32); hg.rotateZ(Math.PI / 2); hg.translate(0.012, 0, 0);
        add(hg, hub.mat || mats.dark, spin); front = -0.0135;
      }
      if (logo) kit.decal(logo, logoSize, logoSize * (logo.image.height / logo.image.width), [front, hub.y || 0, 0], 0, spin);
      if (hornRing) { const hr = new THREE.TorusGeometry(hornRing, 0.004, 8, 48); hr.rotateY(Math.PI / 2); hr.translate(-0.016, 0, 0); add(hr, mats.chrome, spin); }
      if (column) kit.cyl(0.024, column, 'x', columnMat, [column / 2 + 0.03, 0, 0], g, 0.032);
      kit.steer = spin;
      kit.wheelInfo = { center: pos, tilt, r };
      return { group: g, spin };
    },
    // air vent facing the driver: frame, dark throat and vertical (or horizontal) slats
    vent({ pos, w, h, frame = mats.alu, slats = 5, vertical = true, tilt = 0, round = false }) {
      const g = kit.grp(pos, [0, 0, -tilt]);
      if (round) {
        const ring = new THREE.TorusGeometry(w / 2, 0.006, 10, 36); ring.rotateY(Math.PI / 2); add(ring, frame, g);
        kit.cyl(w / 2, 0.02, 'x', mats.rubber, [0.012, 0, 0], g);
        for (let i = 0; i < 3; i++) kit.box([0.004, w * 0.9, 0.006], mats.dark, [-0.002, 0, 0], [i * Math.PI / 3, 0, 0], g);
        kit.cyl(0.008, 0.012, 'x', frame, [-0.004, 0, 0], g);
        return g;
      }
      kit.rbox([0.02, h + 0.012, w + 0.012], 0.005, frame, [0.008, 0, 0], null, g);
      kit.box([0.02, h, w], mats.rubber, [0.0, 0, 0], null, g);
      for (let i = 0; i < slats; i++) {
        const f = (i + 0.5) / slats - 0.5;
        if (vertical) kit.box([0.016, h * 0.96, 0.003], mats.dark, [-0.004, 0, f * w], null, g);
        else kit.box([0.016, 0.003, w * 0.96], mats.dark, [-0.004, f * h, 0], null, g);
      }
      return g;
    },
    // a short stitched seam (contrast thread)
    stitchLine(pts, mat) { return kit.tube(pts, 0.0014, mat); },
  };
  return kit;
}

/* ---------- recipes ---------- */
const CABINS = {
  // Mercedes-Benz 300 SL "Gullwing" (W198): fascia in body colour under a padded top, rev counter
  // left and speedometer right in chrome bezels, two small gauges beside the column, a chrome
  // strip of pull knobs, a huge thin ivory wheel with dropped spokes, pleated seats, wide sills.
  '300sl'(k) {
    const m = k.mats, FLOOR = 0.25, SILL = 0.53, IN = 0.56, OUT = 0.77, DRV = -0.315;
    m.leather.map = pleatTex(20);
    // tub: floor, firewall, wide sills, tunnel, rear bulkhead, luggage shelf
    k.box([1.45, 0.03, 1.5], m.carpet, [0.07, FLOOR - 0.015, 0]);
    k.box([0.04, 0.72, 1.4], m.dark, [0.78, 0.55, 0]);
    k.box([0.5, 0.02, 1.1], m.carpet, [0.6, 0.36, 0], [0, 0, -0.5]);                       // toe board
    for (const s of [1, -1]) {
      k.profile([[0.78, FLOOR], [0.78, SILL], [-0.57, SILL], [-0.57, FLOOR]], s > 0 ? IN : -OUT, s > 0 ? OUT : -IN, m.leatherPlain, 0.025);
      k.rbox([1.4, 0.2, 0.025], 0.008, m.leatherPlain, [0.08, SILL + 0.1, s * 0.765]);       // door inner trim up to the window
      k.rbox([0.5, 0.03, 0.03], 0.012, m.leatherPlain, [0.1, SILL + 0.02, s * 0.745]);       // sill roll
      k.cyl(0.009, 0.24, 'x', m.chrome, [-0.05, SILL + 0.14, s * 0.742]);                    // door pull
      for (const x of [-0.17, 0.07]) k.cyl(0.007, 0.03, 'z', m.chrome, [x, SILL + 0.14, s * 0.755]);
      k.rbox([0.06, 0.03, 0.02], 0.006, m.chrome, [0.55, SILL + 0.17, s * 0.75]);            // vent wing handle
    }
    k.profile([[0.78, FLOOR], [0.78, 0.47], [0.3, 0.43], [-0.62, 0.4], [-0.62, FLOOR]], -0.1, 0.1, m.leatherPlain, 0.03);
    k.box([0.04, 0.5, 1.3], m.leatherPlain, [-0.6, 0.49, 0]);
    k.profile([[-0.6, 0.71], [-0.6, 0.74], [-1.36, 0.83], [-1.36, 0.8]], -0.68, 0.68, m.carpet, 0.005);
    for (const z of [-0.3, 0.3]) {                                                          // luggage straps with chrome buckles
      k.box([0.6, 0.012, 0.045], m.dark, [-0.95, 0.775, z], [0, 0, -0.12]);
      k.box([0.03, 0.016, 0.055], m.chrome, [-0.8, 0.762, z], [0, 0, -0.12]);
    }

    // fascia in body colour, padded top and instrument cowl in leather
    k.profile([[0.27, 0.6], [0.245, 0.858], [0.6, 0.858], [0.6, 0.6]], -0.74, 0.74, m.paint, 0.012);
    k.profile([[0.232, 0.856], [0.236, 0.884], [0.3, 0.902], [0.6, 0.888], [0.6, 0.85], [0.25, 0.85]], -0.745, 0.745, m.leatherPlain, 0.01, true);
    k.profile([[0.215, 0.89], [0.225, 0.925], [0.36, 0.94], [0.5, 0.91], [0.5, 0.89]], DRV - 0.2, DRV + 0.2, m.leatherPlain, 0.012, true);
    k.cyl(0.028, 1.46, 'z', m.leatherPlain, [0.262, 0.6, 0]);                                // padded lower edge
    const FX = 0.226;                                                                       // just proud of the fascia
    const vdo = { face: '#111113', ink: '#ece8da' };
    k.dial({ pos: [FX, 0.838, DRV - 0.1], r: 0.058, tilt: 0.08, kind: 'tacho', max: 7000, texture: dialTexture({ max: 7, step: 1, label: 'U/min x1000', redFrom: 6, sub: 'VDO', ...vdo }) });
    k.dial({ pos: [FX, 0.838, DRV + 0.1], r: 0.058, tilt: 0.08, kind: 'speedo', max: 260, texture: dialTexture({ max: 260, step: 20, label: 'km/h', sub: 'VDO', ...vdo }) });
    k.dial({ pos: [FX + 0.002, 0.742, DRV - 0.13], r: 0.024, tilt: 0.08, texture: miniDialTexture('0', '1/1', 'BENZIN', vdo) });
    k.dial({ pos: [FX + 0.002, 0.742, DRV - 0.065], r: 0.024, tilt: 0.08, texture: miniDialTexture('40', '120', 'ÖL  WASSER', vdo) });
    k.dial({ pos: [FX + 0.002, 0.79, 0.1], r: 0.032, tilt: 0.08, texture: clockTexture({ label: 'KIENZLE', ...vdo }) });
    k.decal(textTex('300 SL', { font: 'italic bold 44px Georgia, serif', color: '#f2f2f2', stroke: '#6a6a6a' }), 0.11, 0.028, [FX - 0.001, 0.8, 0.24], 0.08);
    k.decal(starTex(), 0.028, 0.028, [FX - 0.001, 0.865, 0.36], 0.1);
    // chrome strip of pull knobs and toggles along the bottom of the fascia
    k.rbox([0.012, 0.03, 1.2], 0.005, m.chrome, [FX + 0.01, 0.69, 0.02]);
    for (let i = 0; i < 9; i++) {
      const z = -0.5 + i * 0.075; if (Math.abs(z - DRV) < 0.05) continue;
      k.cyl(0.0035, 0.02, 'x', m.chrome, [FX - 0.002, 0.69, z]);
      const kn = k.add(new THREE.SphereGeometry(0.011, 14, 10), i % 3 === 1 ? m.ivory : m.chrome); kn.position.set(FX - 0.014, 0.69, z); kn.scale.x = 0.6;
    }
    k.rbox([0.006, 0.05, 0.16], 0.004, m.chrome, [FX + 0.005, 0.765, 0.0]);                // heater / radio panel
    k.box([0.004, 0.012, 0.12], m.gloss, [FX + 0.002, 0.77, 0.0]);
    k.box([0.004, 0.006, 0.3], m.chrome, [FX + 0.004, 0.74, 0.52]);                         // glovebox handle line
    k.tube([[FX - 0.005, 0.79, 0.4], [FX - 0.04, 0.8, 0.45], [FX - 0.04, 0.8, 0.6], [FX - 0.005, 0.79, 0.65]], 0.009, m.chrome);   // passenger grab handle
    k.cyl(0.005, 0.06, 'y', m.chrome, [0.3, 0.92, 0.0]);                                     // mirror stem on the dash top
    k.rbox([0.012, 0.045, 0.16], 0.012, m.chrome, [0.29, 0.955, 0.0]);
    k.rbox([0.004, 0.039, 0.15], 0.01, std({ color: 0x3a4650, metalness: 1, roughness: 0.04 }), [0.283, 0.955, 0.0]);

    // big thin ivory wheel: spokes dropped below the centre, chrome horn ring, star on the boss
    k.wheel({
      pos: [0.165, 0.795, DRV], tilt: 0.46, r: 0.2, rim: m.ivory, rimTube: 0.0115,
      spokes: [{ a: Math.PI / 2 + 0.42, w: 0.026, t: 0.012 }, { a: -Math.PI / 2 - 0.42, w: 0.026, t: 0.012 }],
      hub: { r: 0.042, mat: m.ivory }, logo: starTex(), logoSize: 0.04, hornRing: 0.13, column: 0.18, columnMat: m.dark,
    });

    for (const z of [DRV, -DRV]) k.seat({ z, x0: 0.07, x1: -0.47, yTop: 0.44, backTop: 1.0, width: 0.44, rake: 0.2, floor: FLOOR, style: 'classic' });

    // long chrome gear lever with an ivory knob, handbrake under the dash, pedals
    const lever = k.cyl(0.007, 0.3, 'y', m.chrome, [0.17, 0.57, 0.0]); lever.rotation.z = 0.35;
    const knob = k.add(new THREE.SphereGeometry(0.024, 18, 14), m.ivory); knob.position.set(0.12, 0.71, 0);
    const boot = k.add(new THREE.ConeGeometry(0.045, 0.06, 14), m.rubber); boot.position.set(0.215, 0.46, 0);
    k.box([0.24, 0.022, 0.022], m.chrome, [-0.12, 0.47, 0.075], [0, 0, 0.3]);
    for (const [pz, w] of [[-0.44, 0.06], [-0.33, 0.06], [-0.21, 0.045]]) k.rbox([0.02, 0.08, w], 0.008, m.alu, [0.66, 0.38, pz], [0, 0, -0.5]);

    // cream headliner under the roof
    k.profile([[0.1, 1.19], [0.1, 1.2], [-0.3, 1.225], [-0.75, 1.185], [-0.75, 1.175], [-0.3, 1.215]], -0.42, 0.42, m.headliner, 0.002);
    return { eye: [-0.34, 1.03, DRV], interiorDefault: 0x8c1c1c };
  },
};
const std = (o) => new THREE.MeshStandardMaterial(o);

// Mercedes-AMG GT: the file's cabin geometry is good (glbCar splits and colours
// it); this only adds what cannot be painted on: working dials and the display.
function screenTexture() {
  return canvasTex(256, 144, (g, w, h) => {
    g.fillStyle = '#0a1420'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f3a55'; g.lineWidth = 6;
    for (const [a, b, c, d] of [[0, 100, 256, 60], [40, 0, 120, 144], [150, 144, 230, 0], [0, 40, 256, 110]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    g.strokeStyle = '#4fb3ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 130); g.lineTo(96, 84); g.lineTo(170, 96); g.lineTo(214, 30); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(96, 74); g.lineTo(104, 92); g.lineTo(88, 92); g.fill();
    g.fillStyle = '#0d0f12'; g.fillRect(0, 0, w, 22);
    g.fillStyle = '#d7dde5'; g.font = 'bold 13px sans-serif'; g.fillText('NAVI', 10, 16); g.fillText('21.5°C', 196, 16);
    g.fillStyle = '#8e99a6'; g.fillText('AUDIO', 70, 16); g.fillText('TEL', 134, 16);
  });
}
CABINS.amggt = k => {
  const m = k.mats, DRV = -0.445;
  const face = { face: '#08080a', ink: '#f2f2f2' };
  k.dial({ pos: [0.206, 0.785, DRV - 0.1], r: 0.05, tilt: 0.2, kind: 'speedo', max: 360, bezel: m.alu, texture: dialTexture({ max: 360, step: 40, label: 'km/h', ...face }) });
  k.dial({ pos: [0.206, 0.785, DRV + 0.1], r: 0.05, tilt: 0.2, kind: 'tacho', max: 8000, bezel: m.alu, texture: dialTexture({ max: 8, step: 1, label: 'x1000', redFrom: 7, ...face }) });
  const scr = new THREE.PlaneGeometry(0.235, 0.125); scr.rotateY(-Math.PI / 2);
  const o = k.add(scr, new THREE.MeshBasicMaterial({ map: screenTexture() })); o.position.set(0.126, 0.82, -0.015); o.rotation.z = -0.08;
  return { eye: [-0.58, 1.0, DRV], noTrim: true };
};

// Audi R8 (4S): black Nappa with red contrast stitching. The carbon "monoposto" arch sweeps
// from the console round the free-standing virtual cockpit to the door; two vents with vertical
// slats over three turbine-style climate knobs; yacht-style gear lever and MMI knob on a carbon
// console; flat-bottomed wheel with satellite buttons; sport seats with integrated headrests.
CABINS.r8 = k => {
  const m = k.mats, FLOOR = 0.14, DRV = -0.43;
  m.leather.color.set(0x1b1b1d); m.leatherPlain.color.set(0x161618); m.carpet.color.set(0x1a1a1c);
  m.leather.map = perforatedTex(42);
  const carbon = std({ color: 0xffffff, roughness: 0.22, metalness: 0.35, map: carbonTex(45) });
  const trim = std({ color: 0x1a1a1c, roughness: 0.72, map: leatherTex(16) });   // dash and door leather: stays black whatever the seat colour
  const piano = std({ color: 0x08080a, roughness: 0.08, metalness: 0.2 });
  const red = std({ color: 0xb3141c, roughness: 0.5 });
  const silver = std({ color: 0xc9ccd2, metalness: 0.85, roughness: 0.25 });
  // tub
  k.box([1.75, 0.03, 1.46], m.carpet, [0.1, FLOOR, 0]);
  k.box([0.04, 0.62, 1.42], m.dark, [0.96, 0.44, 0]);
  k.box([0.45, 0.02, 1.3], m.carpet, [0.82, 0.24, 0], [0, 0, -0.45]);                      // toe board
  k.box([0.04, 0.74, 1.44], trim, [-0.64, 0.51, 0]);                                       // bulkhead to the engine bay
  k.rbox([0.3, 0.02, 1.3], 0.006, m.carpet, [-0.5, 0.52, 0]);                               // shelf behind the seats
  for (const s of [1, -1]) {
    k.profile([[0.95, FLOOR], [0.95, 0.42], [-0.62, 0.42], [-0.62, FLOOR]], s > 0 ? 0.6 : -0.76, s > 0 ? 0.76 : -0.6, trim, 0.02);   // sills
    k.rbox([0.9, 0.012, 0.05], 0.004, m.alu, [0.15, 0.428, s * 0.66]);                       // aluminium sill plate
    k.rbox([1.25, 0.36, 0.025], 0.01, trim, [0.12, 0.62, s * 0.745]);                        // door card
    // swept armrest rising towards the front, with a recessed chrome handle
    k.profile([[-0.2, 0.585], [-0.2, 0.64], [0.3, 0.67], [0.5, 0.72], [0.5, 0.69], [0.3, 0.63]], s > 0 ? 0.69 : -0.735, s > 0 ? 0.735 : -0.69, m.leatherPlain, 0.012, true);
    k.rbox([0.11, 0.05, 0.012], 0.01, m.rubber, [0.4, 0.75, s * 0.73]);
    k.tube([[0.36, 0.745, s * 0.722], [0.4, 0.755, s * 0.716], [0.44, 0.745, s * 0.722]], 0.006, m.chrome);
    k.cyl(0.055, 0.01, 'z', k.mats.rubber, [0.5, 0.52, s * 0.73]);                           // speaker
    const spk = new THREE.CircleGeometry(0.05, 24); if (s > 0) spk.rotateY(Math.PI); k.add(spk, std({ color: 0xffffff, map: grilleTex(80), roughness: 0.6 })).position.set(0.5, 0.52, s * 0.724);
    k.stitchLine([[-0.2, 0.647, s * 0.715], [0.3, 0.676, s * 0.712], [0.5, 0.726, s * 0.712]], red);
    k.rbox([0.5, 0.012, 0.012], 0.004, m.alu, [0.0, 0.78, s * 0.73]);                         // aluminium strip
  }
  // dashboard: leather-covered, stitched along its edge
  k.profile([[0.42, 0.52], [0.37, 0.7], [0.43, 0.79], [0.9, 0.83], [0.97, 0.6]], -0.74, 0.74, trim, 0.02);
  k.stitchLine([[0.43, 0.792, -0.7], [0.43, 0.792, 0.7]], red);
  // centre stack: two slatted vents above three turbine knobs and a row of switches
  k.rbox([0.05, 0.21, 0.3], 0.012, piano, [0.395, 0.65, 0.0], [0, 0, 0.12]);
  for (const z of [-0.068, 0.068]) k.vent({ pos: [0.37, 0.722, z], w: 0.11, h: 0.05, frame: silver, slats: 7, tilt: 0.12 });
  for (const z of [-0.085, 0, 0.085]) {
    const kn = k.grp([0.38, 0.655, z], [0, 0, -0.12]);
    k.cyl(0.024, 0.026, 'x', silver, [0, 0, 0], kn, 0.026, 28);
    for (let i = 0; i < 10; i++) k.box([0.022, 0.006, 0.0015], m.dark, [-0.002, Math.cos(i * 0.628) * 0.02, Math.sin(i * 0.628) * 0.02], [i * 0.628, 0, 0], kn);   // turbine fins
    const disp = new THREE.CircleGeometry(0.012, 20); disp.rotateY(-Math.PI / 2);
    k.add(disp, new THREE.MeshBasicMaterial({ map: textTex('21', { w: 64, h: 64, font: 'bold 34px Arial', color: '#ff3b30' }), color: 0xffffff }), kn).position.x = -0.0135;
  }
  for (let i = 0; i < 6; i++) k.rbox([0.012, 0.014, 0.034], 0.004, i === 2 ? red : silver, [0.395, 0.595, -0.105 + i * 0.042], [0, 0, 0.12]);
  // the outer vents at each end of the dash
  for (const z of [-0.66, 0.66]) k.vent({ pos: [0.43, 0.75, z], w: 0.085, h: 0.07, frame: silver, slats: 5, tilt: 0.2 });
  // monoposto arch: an elliptical carbon band round the driver, with an aluminium edge
  {
    const a = 0.3, b = 0.39, cz = DRV + 0.02, cy = 0.6, wd = 0.04, t0 = -0.28, t1 = Math.PI + 0.12;
    const outer = [], inner = [];
    for (let i = 0; i <= 40; i++) { const t = t0 + (t1 - t0) * i / 40; outer.push([cz + a * Math.cos(t), cy + b * Math.sin(t)]); inner.push([cz + (a - wd) * Math.cos(t), cy + (b - wd) * Math.sin(t)]); }
    k.face([...outer, ...inner.reverse()], 0.47, 0.07, carbon, 0.004);
    inner.reverse();
    k.tube(inner.filter((_, i) => i % 2 === 0).map(([z, y]) => [0.4, y, z]), 0.0035, silver);
    k.tube(outer.filter((_, i) => i % 2 === 0).map(([z, y]) => [0.401, y, z]), 0.0014, red);
  }
  // free-standing virtual cockpit: a leather hood over a 12.3" screen, two dials and a centre panel
  const vc = k.grp([0.4, 0.875, DRV], [0, 0, -0.22]);
  k.rbox([0.13, 0.16, 0.37], 0.03, trim, [0.055, 0.025, 0], null, vc);
  k.rbox([0.02, 0.13, 0.33], 0.004, piano, [-0.012, 0.0, 0], null, vc);
  k.rbox([0.06, 0.014, 0.37], 0.006, carbon, [-0.02, 0.1, 0], null, vc);                    // carbon brow
  const fp = new THREE.PlaneGeometry(0.31, 0.115); fp.rotateY(-Math.PI / 2);
  k.add(fp, new THREE.MeshBasicMaterial({ color: 0x0b1018 }), vc).position.x = -0.0225;
  k.decal(vcCentreTex(), 0.1, 0.075, [-0.0235, -0.004, 0], 0, vc, { transparent: false, depthWrite: true });
  k.dial({ pos: [0.376, 0.876, DRV - 0.1], r: 0.05, tilt: 0.22, kind: 'speedo', max: 340, bezel: piano, texture: digitalDialTexture({ max: 340, step: 40, label: 'km/h' }) });
  k.dial({ pos: [0.376, 0.876, DRV + 0.1], r: 0.05, tilt: 0.22, kind: 'tacho', max: 9000, bezel: piano, texture: digitalDialTexture({ max: 9, step: 1, label: '1/min x1000', redFrom: 8.5 }) });
  // console: carbon panel with the gear lever and MMI knob, leather armrest between the seats
  k.profile([[0.92, FLOOR], [0.92, 0.6], [0.4, 0.585], [0.1, 0.5], [-0.6, 0.5], [-0.6, FLOOR]], -0.13, 0.13, trim, 0.02);
  for (const s of [1, -1]) k.stitchLine([[0.4, 0.59, s * 0.131], [0.1, 0.506, s * 0.131], [-0.55, 0.506, s * 0.131]], red);
  const slope = Math.atan2(0.085, 0.3);
  k.rbox([0.33, 0.014, 0.22], 0.006, carbon, [0.25, 0.552, 0], [0, 0, slope]);
  k.rbox([0.07, 0.03, 0.06], 0.01, silver, [0.27, 0.57, 0], [0, 0, slope]);                 // yacht-style selector
  k.rbox([0.11, 0.055, 0.045], 0.02, m.leatherPlain, [0.25, 0.61, 0], [0, 0, slope + 0.3]);
  k.rbox([0.02, 0.025, 0.04], 0.006, silver, [0.2, 0.61, 0], [0, 0, slope + 0.3]);
  k.cyl(0.026, 0.03, 'y', silver, [0.1, 0.53, 0.01], null, 0.024, 32);                       // MMI rotary knob
  k.rbox([0.05, 0.004, 0.05], 0.004, piano, [0.15, 0.528, -0.06], [0, 0, slope * 0.5]);
  for (const z of [-0.07, 0.07]) k.rbox([0.03, 0.008, 0.018], 0.003, silver, [0.05, 0.508, z]);
  k.rbox([0.42, 0.07, 0.2], 0.03, m.leatherPlain, [-0.3, 0.54, 0]);                          // armrest
  k.stitchLine([[-0.1, 0.576, -0.07], [-0.5, 0.576, -0.07]], red); k.stitchLine([[-0.1, 0.576, 0.07], [-0.5, 0.576, 0.07]], red);
  k.rbox([0.03, 0.012, 0.03], 0.004, m.glow, [0.33, 0.6, 0.12]);                             // hazard / belt warning
  // flat-bottomed three-spoke wheel: silver spoke frames, red start button, drive select, paddles
  const wh = k.wheel({
    pos: [0.28, 0.75, DRV], tilt: 0.38, r: 0.183, rim: trim, rimTube: 0.017, flat: 0.8,
    spokes: [{ a: Math.PI / 2, w: 0.032, mat: silver }, { a: -Math.PI / 2, w: 0.032, mat: silver }, { a: Math.PI, w: 0.05, t: 0.016, mat: trim }],
    hub: { r: 0.065, mat: trim }, logo: audiRingsTex(), logoSize: 0.075, column: 0.16,
  });
  for (const s of [1, -1]) {
    k.rbox([0.012, 0.045, 0.05], 0.008, piano, [-0.004, 0.0, s * 0.1], null, wh.spin);       // multifunction pads
    k.rbox([0.006, 0.08, 0.05], 0.01, silver, [0.04, 0.03, s * 0.14], [0.2 * s, 0, 0], wh.spin);   // shift paddles
  }
  k.cyl(0.013, 0.012, 'x', red, [-0.008, -0.085, 0.06], wh.spin);                            // engine start
  k.cyl(0.013, 0.012, 'x', piano, [-0.008, -0.085, -0.06], wh.spin);                         // drive select
  // sport seats and pedals
  for (const z of [DRV, -DRV]) k.seat({ z, x0: 0.17, x1: -0.3, yTop: 0.37, backTop: 1.02, width: 0.5, rake: 0.13, floor: FLOOR, style: 'sport', shell: carbon, stitch: red });
  k.rbox([0.02, 0.075, 0.09], 0.01, m.alu, [0.74, 0.31, DRV + 0.035], [0, 0, -0.45]);        // brake
  k.rbox([0.02, 0.13, 0.05], 0.01, m.alu, [0.76, 0.32, DRV + 0.14], [0, 0, -0.45]);          // throttle
  k.rbox([0.02, 0.15, 0.07], 0.01, m.alu, [0.72, 0.3, DRV - 0.14], [0, 0, -0.55]);           // footrest
  return { eye: [-0.27, 1.04, DRV], light: [-0.1, 0.95, 0] };
};

// Porsche 911 Turbo (930, 1975): black leather with perforated centres, five round dials in
// tubes under one hood (oil level, oil pressure / temperature, rev counter with boost gauge,
// speedometer, clock), a padded rail across the dash with the heater sliders and the radio,
// four-spoke wheel with a big padded boss and the crest, high-back seats, rubber gear boot,
// floor-hinged pedals and 2+2 rear seats.
CABINS['930'] = k => {
  const m = k.mats, FLOOR = 0.3, DRV = -0.33;
  m.leather.color.set(0x19191b); m.leatherPlain.color.set(0x141416); m.carpet.color.set(0x1d1d22); m.headliner.color.set(0x2a2a2c);
  m.leather.map = perforatedTex(36);
  const vinyl = std({ color: 0x111113, roughness: 0.85, map: leatherTex(20) });
  const vinylDS = std({ color: 0x111113, roughness: 0.85, side: THREE.DoubleSide });   // open tubes and hoods are seen from inside
  // tub
  k.box([2.0, 0.03, 1.26], m.carpet, [-0.25, FLOOR, 0]);
  k.box([0.04, 0.7, 1.24], vinyl, [0.8, 0.63, 0]);
  k.box([0.4, 0.02, 1.1], m.carpet, [0.66, 0.42, 0], [0, 0, -0.5]);
  k.box([0.04, 0.6, 1.24], m.carpet, [-1.3, 0.62, 0]);                                       // behind the rear seats
  k.profile([[0.8, FLOOR], [0.8, 0.44], [-0.6, 0.42], [-0.6, FLOOR]], -0.09, 0.09, m.carpet, 0.02);   // tunnel
  for (const s of [1, -1]) {
    k.profile([[0.8, FLOOR], [0.8, 0.5], [-1.3, 0.5], [-1.3, FLOOR]], s > 0 ? 0.5 : -0.64, s > 0 ? 0.64 : -0.5, m.carpet, 0.02);
    k.rbox([1.15, 0.42, 0.025], 0.01, m.leatherPlain, [0.08, 0.73, s * 0.615]);             // door card
    k.rbox([0.75, 0.13, 0.04], 0.012, vinyl, [0.08, 0.59, s * 0.6]);                         // full-length map pocket
    k.rbox([0.7, 0.01, 0.042], 0.003, m.chrome, [0.08, 0.66, s * 0.6]);
    k.profile([[-0.25, 0.72], [-0.25, 0.76], [0.25, 0.78], [0.36, 0.86], [0.4, 0.84], [0.25, 0.74]], s > 0 ? 0.56 : -0.61, s > 0 ? 0.61 : -0.56, vinyl, 0.012, true);   // armrest rising to the pull
    k.cyl(0.006, 0.05, 'x', m.chrome, [0.45, 0.87, s * 0.6]);                                // door release
    k.rbox([0.5, 0.3, 0.02], 0.01, m.leatherPlain, [-0.95, 0.75, s * 0.6]);                  // rear side trim
  }
  // dashboard: padded vinyl top, flat fascia, a padded rail under the instruments
  k.profile([[0.5, 0.66], [0.44, 0.87], [0.49, 0.99], [0.79, 1.03], [0.79, 0.66]], -0.62, 0.62, vinyl, 0.02);
  k.rbox([0.07, 0.05, 1.22], 0.022, vinyl, [0.47, 0.835, 0]);                                // padded rail
  k.cyl(0.03, 1.22, 'z', vinyl, [0.47, 0.66, 0]);
  k.box([0.18, 0.006, 0.42], std({ color: 0xffffff, map: grilleTex(90), roughness: 0.7 }), [0.67, 1.03, 0.12], [0, 0, -0.08]);   // defroster grille
  // five dials in tubes under a hood that follows them
  const FX = 0.428, face = { face: '#08080a', ink: '#f2f1ea', font: 'Arial, sans-serif' };
  const dials = [
    { z: DRV - 0.25, r: 0.05, tex: miniDialTexture('0', '1/1', 'BENZIN  ÖL', face) },
    { z: DRV - 0.125, r: 0.05, tex: dialTexture({ max: 10, step: 2, label: 'ÖL bar', ...face }) },
    { z: DRV, r: 0.062, tex: dialTexture({ max: 8, step: 1, label: 'U/min x1000', redFrom: 6.8, sub: 'TURBO', ...face }), kind: 'tacho', max: 8000 },
    { z: DRV + 0.125, r: 0.05, tex: dialTexture({ max: 300, step: 40, label: 'km/h', ...face }), kind: 'speedo', max: 300 },
    { z: DRV + 0.25, r: 0.05, tex: clockTexture({ label: 'KIENZLE', ...face }) },
  ];
  for (const d of dials) {
    k.dial({ pos: [FX, d.kind === 'tacho' ? 0.935 : 0.928, d.z], r: d.r, tilt: 0.12, kind: d.kind, max: d.max, bezel: m.dark, texture: d.tex, housing: vinylDS, depth: 0.05 });
    const hood = new THREE.CylinderGeometry(d.r + 0.014, d.r + 0.014, 0.07, 28, 1, true, 0, Math.PI); hood.rotateZ(Math.PI / 2);
    k.add(hood, vinylDS).position.set(FX + 0.03, d.kind === 'tacho' ? 0.935 : 0.928, d.z);
  }
  // centre: heater sliders and switches over the radio; light switch left of the column; glovebox
  k.rbox([0.012, 0.05, 0.16], 0.004, m.gloss, [0.442, 0.885, 0.06]);
  for (let i = 0; i < 3; i++) k.rbox([0.016, 0.014, 0.01], 0.003, m.chrome, [0.436, 0.88 + (i - 1) * 0.008, 0.01 + i * 0.05]);
  for (let i = 0; i < 4; i++) { k.cyl(0.009, 0.012, 'x', m.dark, [0.44, 0.835, 0.17 + i * 0.04]); k.cyl(0.004, 0.003, 'x', i === 1 ? m.glow : std({ color: 0x38c060, emissive: 0x0a3010 }), [0.433, 0.835, 0.17 + i * 0.04]); }
  k.rbox([0.012, 0.055, 0.18], 0.004, m.gloss, [0.455, 0.765, 0.1]);                        // radio
  k.box([0.004, 0.014, 0.1], std({ color: 0xffa040, emissive: 0x402000 }), [0.448, 0.775, 0.1]);
  for (const z of [0.02, 0.18]) k.cyl(0.011, 0.016, 'x', m.chrome, [0.446, 0.762, z]);
  for (const z of [-0.56, -0.5]) k.cyl(0.012, 0.02, 'x', m.dark, [0.445, 0.86, z]);           // lights, wipers
  k.rbox([0.01, 0.1, 0.3], 0.006, vinyl, [0.46, 0.76, 0.43]);                                // glovebox lid
  k.rbox([0.006, 0.012, 0.04], 0.003, m.chrome, [0.454, 0.795, 0.43]);
  // four-spoke wheel: thick padded spokes and a big square boss with the crest
  k.wheel({
    pos: [0.26, 0.8, DRV], tilt: 0.34, r: 0.19, rim: vinyl, rimTube: 0.017,
    spokes: [{ a: Math.PI / 2 - 0.3, w: 0.045, t: 0.02 }, { a: -Math.PI / 2 + 0.3, w: 0.045, t: 0.02 }, { a: Math.PI - 0.35, w: 0.04, t: 0.02 }, { a: -Math.PI + 0.35, w: 0.04, t: 0.02 }],
    spokeMat: vinyl, hub: { shape: 'pad', w: 0.13, h: 0.12, d: 0.06, y: 0.01, mat: vinyl }, logo: crestTex(), logoSize: 0.032, column: 0.2,
  });
  // seats: high-back buckets with integrated headrests, and a small 2+2 rear bench
  for (const z of [DRV, -DRV]) k.seat({ z, x0: 0.12, x1: -0.36, yTop: 0.55, backTop: 1.16, width: 0.47, rake: 0.18, floor: FLOOR, style: 'highback' });
  for (const z of [-0.3, 0.3]) {
    k.profile([[-0.75, 0.42], [-0.75, 0.53], [-1.05, 0.5], [-1.05, 0.42]], z - 0.22, z + 0.22, m.leather, 0.03);
    k.profile([[-1.03, 0.5], [-1.02, 0.56], [-1.2, 0.92], [-1.26, 0.9], [-1.1, 0.5]], z - 0.22, z + 0.22, m.leatherPlain, 0.03);
  }
  // gear lever in a rubber boot, handbrake, floor-hinged pedals, headliner
  for (let i = 0; i < 5; i++) { const t = new THREE.TorusGeometry(0.045 - i * 0.006, 0.01, 8, 20); t.rotateX(Math.PI / 2); k.add(t, m.rubber).position.set(0.26 - i * 0.004, 0.46 + i * 0.017, 0); }
  const lever = k.cyl(0.006, 0.3, 'y', m.dark, [0.235, 0.6, 0]); lever.rotation.z = 0.22;
  const knob = k.add(new THREE.SphereGeometry(0.022, 16, 12), m.dark); knob.position.set(0.2, 0.75, 0);
  k.rbox([0.22, 0.025, 0.025], 0.01, m.dark, [-0.05, 0.47, 0.06], [0, 0, 0.3]);
  for (const [pz, w, hgt] of [[-0.44, 0.06, 0.09], [-0.33, 0.06, 0.09], [-0.22, 0.05, 0.16]]) k.rbox([0.02, hgt, w], 0.008, m.rubber, [0.63, 0.38 + hgt / 2, pz], [0, 0, 0.45]);
  k.profile([[0.25, 1.355], [0.25, 1.365], [-0.3, 1.38], [-0.85, 1.315], [-0.85, 1.305], [-0.3, 1.37]], -0.56, 0.56, m.headliner, 0.002);
  return { eye: [-0.28, 1.19, DRV], light: [-0.2, 1.1, 0] };
};

// Builds the cabin named by `name` into `body`. `paint` is the car's paint material.
export function buildCabin(name, body, paint) {
  const recipe = CABINS[name];
  if (!recipe) return null;
  const kit = createKit(paint);
  const info = recipe(kit) || {};
  if (info.light) { const l = new THREE.PointLight(0xfff3e0, 0.9, 2.2, 1.5); l.position.set(...info.light); kit.group.add(l); }
  body.add(kit.group);
  const turn = (n, value) => { if (n) n.pivot.rotation.x = DIAL_A0 + DIAL_SWEEP * Math.min(1, Math.max(0, value / n.max)); };
  return {
    group: kit.group,
    eye: info.eye,
    interiorMats: info.noTrim ? [] : [kit.mats.leather, kit.mats.leatherPlain, kit.mats.carpet],   // follow the "interior colour" tuning
    // the steering wheel's centre, column direction (pointing forward) and rim radius, for the driver's hands
    wheel: kit.wheelInfo ? { center: new THREE.Vector3(...kit.wheelInfo.center), axis: new THREE.Vector3(Math.cos(kit.wheelInfo.tilt), -Math.sin(kit.wheelInfo.tilt), 0), radius: kit.wheelInfo.r } : null,
    setSteer(a) { if (kit.steer) kit.steer.rotation.x = -a; },
    setGauges(kmh, rpm) { turn(kit.needles.speedo, Math.abs(kmh)); turn(kit.needles.tacho, rpm); },
  };
}
