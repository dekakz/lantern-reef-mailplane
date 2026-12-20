// render.js — chase view over the reef: sky, sea, islands, rings, the mailplane.
// One job: draw the world the pilot sees. HUD lives in hud.js.
import { ISLANDS, LIGHTHOUSES, RING_ROUTE, hashNoise } from './world.js';

function relBearingDeg(plane, x, y) {
  const bearing = Math.atan2(x - plane.x, y - plane.y) * 180 / Math.PI;
  let rel = ((bearing - plane.heading + 540) % 360) - 180;
  return rel;
}

function project(plane, x, y, altFt, w, h) {
  const dist = Math.max(0.25, Math.hypot(x - plane.x, y - plane.y));
  const rel = relBearingDeg(plane, x, y) * Math.PI / 180;
  if (Math.abs(rel) > 1.25) return null;
  const focal = w * 0.72;
  const horizon = h * 0.44 - plane.pitch * h * 0.22;
  const sx = w / 2 + Math.tan(rel) * focal - plane.bank * w * 0.05;
  const sy = horizon + ((plane.alt - altFt) / (dist * 5280)) * focal * 0.9 + (h * 0.30) / (dist + 0.7);
  const scale = focal / (dist * 2.6);
  return { x: sx, y: sy, scale, dist, rel };
}

export function drawSky(ctx, w, h, phase, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  grad.addColorStop(0, phase.skyTop);
  grad.addColorStop(0.55, phase.skyMid);
  grad.addColorStop(1, phase.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Early stars in the upper sky.
  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  for (let i = 0; i < 90; i++) {
    const sx = hashNoise(i * 3 + 1) * w;
    const sy = hashNoise(i * 7 + 2) * h * 0.34;
    const r = hashNoise(i + 9) * 1.7 + 0.4;
    ctx.globalAlpha = 0.25 + 0.6 * hashNoise(i + 20) * (0.7 + 0.3 * Math.sin(time * 2 + i));
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Low sun disc with a halo, sitting on the sea road.
  const sunX = w * 0.68, sunY = h * 0.435;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, w * 0.24);
  halo.addColorStop(0, 'rgba(255,190,90,0.85)');
  halo.addColorStop(0.25, 'rgba(255,140,70,0.35)');
  halo.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - w * 0.24, sunY - w * 0.24, w * 0.48, w * 0.48);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.032, 0, Math.PI * 2); ctx.fill();
  drawCloudBands(ctx, w, h, time);
}

function drawCloudBands(ctx, w, h, time) {
  for (let band = 0; band < 5; band++) {
    const y = h * (0.10 + band * 0.075);
    for (let i = 0; i < 7; i++) {
      const drift = (time * (4 + band) + hashNoise(band * 31 + i) * w * 1.4) % (w * 1.4) - w * 0.2;
      const cx = drift, cy = y + hashNoise(i * 13 + band) * 16;
      const cw = 90 + hashNoise(i + band * 7) * 190;
      ctx.fillStyle = band < 2 ? 'rgba(58,36,86,0.55)' : 'rgba(112,52,84,0.50)';
      ellipse(ctx, cx, cy, cw, cw * 0.16);
      ctx.fillStyle = 'rgba(255,150,90,0.28)';
      ellipse(ctx, cx, cy + cw * 0.07, cw * 0.92, cw * 0.10);
    }
  }
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawSea(ctx, w, h, phase, plane, time) {
  const horizon = h * 0.44 - plane.pitch * h * 0.22;
  const grad = ctx.createLinearGradient(0, horizon, 0, h);
  grad.addColorStop(0, phase.seaGlint);
  grad.addColorStop(0.08, phase.sea);
  grad.addColorStop(1, '#0a2038');
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizon, w, h - horizon);
  // Sun road: broken glints widening toward the pilot.
  for (let row = 0; row < 42; row++) {
    const t = row / 42;
    const y = horizon + Math.pow(t, 1.7) * (h - horizon);
    const spread = 24 + t * w * 0.20;
    for (let i = 0; i < 9; i++) {
      const jitter = (hashNoise(row * 17 + i * 5 + Math.floor(time * 2)) - 0.5) * spread * 2;
      const len = 6 + t * 54 * hashNoise(row + i * 3);
      ctx.strokeStyle = `rgba(255,${165 + Math.floor(t * 60)},90,${0.20 + t * 0.55})`;
      ctx.lineWidth = 1 + t * 2.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.68 + jitter - len / 2, y);
      ctx.lineTo(w * 0.68 + jitter + len / 2, y);
      ctx.stroke();
    }
  }
  // Reef shallows: pale turquoise patches sliding past below.
  for (let i = 0; i < 26; i++) {
    const seed = i * 11 + Math.floor(plane.x * 2 + plane.y * 2);
    const rx = hashNoise(seed) * w;
    const ry = horizon + 30 + Math.pow(hashNoise(seed + 4), 1.6) * (h - horizon - 60);
    ctx.fillStyle = 'rgba(64,196,178,0.11)';
    ellipse(ctx, rx, ry, 30 + hashNoise(seed + 8) * 90, 4 + hashNoise(seed + 9) * 9);
  }
}

function islandSilhouette(ctx, p, isle, phase) {
  const width = Math.max(30, p.scale * isle.radius * 1.30);
  const height = Math.max(10, width * (0.10 + isle.peak / 5200));
  const baseY = p.y + height * 0.32;
  const grad = ctx.createLinearGradient(0, baseY - height, 0, baseY);
  grad.addColorStop(0, isle.zone === 'volcano' ? '#5a3049' : '#2e5d4f');
  grad.addColorStop(0.7, '#1d4038');
  grad.addColorStop(1, '#c99a5b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x - width / 2, baseY);
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bump = Math.sin(t * Math.PI) * (0.75 + 0.45 * hashNoise(isle.x * 10 + i));
    ctx.lineTo(p.x - width / 2 + t * width, baseY - height * bump);
  }
  ctx.lineTo(p.x + width / 2, baseY);
  ctx.closePath(); ctx.fill();
  // Pale beach rim and harbour lights.
  ctx.strokeStyle = 'rgba(255,214,150,0.75)';
  ctx.lineWidth = Math.max(1, width / 160);
  ctx.beginPath(); ctx.moveTo(p.x - width / 2, baseY); ctx.lineTo(p.x + width / 2, baseY); ctx.stroke();
  const lights = Math.min(26, isle.houses);
  for (let i = 0; i < lights; i++) {
    const lx = p.x + (hashNoise(isle.y * 20 + i) - 0.5) * width * 0.78;
    const ly = baseY - hashNoise(i * 3 + isle.x) * height * 0.42 - 2;
    ctx.fillStyle = i % 4 === 0 ? '#ffd98a' : '#ffb35c';
    const s = Math.max(1.2, width / 220);
    ctx.fillRect(lx, ly, s * 1.6, s * 1.2);
  }
  if (width > 150) {
    ctx.font = `600 ${Math.max(11, width / 26)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,240,210,0.92)';
    ctx.fillText(isle.name.toUpperCase(), p.x, baseY + Math.max(14, width / 22));
  }
  return { width, height, baseY };
}

function drawLighthouse(ctx, p, light, time) {
  const towerH = Math.max(16, p.scale * 0.34);
  const towerW = Math.max(4, towerH * 0.20);
  const baseY = p.y + towerH * 0.18;
  ctx.save();
  ctx.translate(p.x, baseY);
  for (let band = 0; band < 4; band++) {
    ctx.fillStyle = band % 2 === 0 ? '#f4ead8' : light.stripe;
    const y0 = -towerH + band * towerH / 4;
    const shrink = band * towerW * 0.07;
    ctx.fillRect(-towerW / 2 + shrink, y0, towerW - shrink * 2, towerH / 4 + 1);
  }
  ctx.fillStyle = '#2b1b3d';
  ctx.fillRect(-towerW * 0.62, -towerH - towerH * 0.10, towerW * 1.24, towerH * 0.12);
  const lampY = -towerH - towerH * 0.16;
  const sweep = Math.sin(time * Math.PI * 2 / light.beamSeconds + light.x);
  const beamGrad = ctx.createLinearGradient(0, lampY, sweep * towerH * 3.4, lampY + towerH * 0.5);
  beamGrad.addColorStop(0, 'rgba(255,226,150,0.55)');
  beamGrad.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, lampY);
  ctx.lineTo(sweep * towerH * 3.4, lampY + towerH * 0.16);
  ctx.lineTo(sweep * towerH * 3.4, lampY + towerH * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(0, lampY, Math.max(2.5, towerW * 0.34), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBurningRing(ctx, x, y, radius, time, label, active) {
  ctx.save();
  ctx.translate(x, y);
  const flicker = 1 + Math.sin(time * 11) * 0.02;
  const glow = ctx.createRadialGradient(0, 0, radius * 0.55, 0, 0, radius * 1.45);
  glow.addColorStop(0, 'rgba(255,140,40,0)');
  glow.addColorStop(0.72, active ? 'rgba(255,140,40,0.34)' : 'rgba(255,140,40,0.14)');
  glow.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2); ctx.fill();
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = ['#ff5a26', '#ff9435', '#ffd23e'][layer];
    ctx.lineWidth = radius * (0.13 - layer * 0.032);
    ctx.setLineDash(layer === 2 ? [] : [radius * 0.30, radius * 0.10]);
    ctx.lineDashOffset = time * (layer % 2 ? -46 : 38);
    ctx.beginPath(); ctx.arc(0, 0, radius * flicker * (1 - layer * 0.035), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.setLineDash([]);
  // Lanterns hung around the hoop.
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + time * 0.12;
    const lx = Math.cos(a) * radius, ly = Math.sin(a) * radius;
    ctx.fillStyle = i % 2 ? '#ffd23e' : '#ff7a3c';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(2, radius * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,0.95)';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1, radius * 0.02), 0, Math.PI * 2); ctx.fill();
  }
  if (label && radius > 42) {
    ctx.font = `800 ${Math.max(13, radius * 0.17)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(26,14,40,0.72)';
    const tw = ctx.measureText(label).width + 22;
    ctx.beginPath(); ctx.roundRect(-tw / 2, -radius - radius * 0.34, tw, radius * 0.27, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, 0, -radius - radius * 0.15);
  }
  ctx.restore();
}

function drawReefStrip(ctx, w, h, plane, field, time) {
  const p = project(plane, field.x, field.y, 0, w, h);
  if (!p || p.dist > 7) return;
  const nearW = Math.min(w * 0.48, p.scale * 1.75);
  const farW = nearW * 0.30;
  const nearY = Math.min(h * 0.97, p.y + h * 0.30);
  const farY = p.y;
  ctx.fillStyle = '#d9a05f';
  ctx.beginPath();
  ctx.moveTo(p.x - farW / 2, farY); ctx.lineTo(p.x + farW / 2, farY);
  ctx.lineTo(p.x + nearW / 2, nearY); ctx.lineTo(p.x - nearW / 2, nearY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,224,0.95)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#b97f45';
  ctx.beginPath();
  ctx.moveTo(p.x - farW * 0.36, farY); ctx.lineTo(p.x + farW * 0.36, farY);
  ctx.lineTo(p.x + nearW * 0.36, nearY); ctx.lineTo(p.x - nearW * 0.36, nearY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,244,214,0.95)';
  ctx.lineWidth = Math.max(2, nearW / 60);
  ctx.setLineDash([18, 16]);
  ctx.beginPath(); ctx.moveTo(p.x, farY); ctx.lineTo(p.x, nearY); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const y = farY + (nearY - farY) * t;
    const half = (farW + (nearW - farW) * t) / 2;
    const blink = Math.sin(time * 4 - i) > 0 ? '#ffd23e' : '#ff7a3c';
    ctx.fillStyle = blink;
    ctx.beginPath(); ctx.arc(p.x - half, y, 3 + t * 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + half, y, 3 + t * 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = `800 ${Math.max(13, nearW / 15)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(field.name.toUpperCase(), p.x, farY - 12);
}

export function drawWorld(ctx, w, h, state) {
  const { plane, phase, time, target, mission } = state;
  drawSky(ctx, w, h, phase, time);
  drawSea(ctx, w, h, phase, plane, time);
  const sorted = ISLANDS
    .map((isle) => ({ isle, p: project(plane, isle.x, isle.y, 0, w, h) }))
    .filter((entry) => entry.p && entry.p.dist < 26)
    .sort((a, b) => b.p.dist - a.p.dist);
  for (const { isle, p } of sorted) islandSilhouette(ctx, p, isle, phase);
  for (const light of LIGHTHOUSES) {
    const p = project(plane, light.x, light.y, light.heightFt, w, h);
    if (p && p.dist < 18) drawLighthouse(ctx, p, light, time);
  }
  // Faint future hoops so the route reads as a chain of fire.
  RING_ROUTE.forEach((ring, index) => {
    if (mission && mission.type === 'ring' && mission.ring === index) return;
    const p = project(plane, ring.x, ring.y, ring.alt, w, h);
    if (p && p.dist < 14 && p.dist > 0.7) {
      drawBurningRing(ctx, p.x, p.y - p.scale * 0.1, Math.max(12, p.scale * 0.42), time, '', false);
    }
  });
  if (target) {
    if (mission && mission.type === 'land' && target.field) drawReefStrip(ctx, w, h, plane, target.field, time);
    if (mission && mission.type === 'drop') {
      const p = project(plane, target.x, target.y, 0, w, h);
      if (p) {
        ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(30, p.scale * 0.8), Math.max(10, p.scale * 0.22), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8';
        ctx.fillText('DROP MAIL HERE', p.x, p.y - Math.max(22, p.scale * 0.3));
      }
    }
    if (mission && mission.type === 'ring') {
      const p = project(plane, target.x, target.y, target.alt, w, h);
      if (p) drawBurningRing(ctx, p.x, p.y - p.scale * 0.08, Math.max(46, Math.min(h * 0.30, p.scale * 0.95)), time, target.label.toUpperCase(), true);
    }
  }
  drawSacksAndParticles(ctx, w, h, state);
  if (state.weather && state.weather.rain > 0) drawRain(ctx, w, h, time, state.weather.rain);
}

function drawSacksAndParticles(ctx, w, h, state) {
  for (const sack of state.sacks || []) {
    const p = project(state.plane, sack.x, sack.y, sack.alt, w, h);
    if (!p) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sack.spin);
    ctx.fillStyle = '#d9b878';
    ctx.beginPath(); ctx.roundRect(-9, -7, 18, 14, 4); ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.strokeRect(-9, -7, 18, 14);
    ctx.fillStyle = '#7a2e5e'; ctx.fillRect(-9, -2, 18, 4);
    ctx.restore();
  }
  for (const particle of state.particles || []) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath(); ctx.arc(particle.x * w, particle.y * h, particle.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, w, h, time, amount) {
  ctx.strokeStyle = 'rgba(210,230,245,0.42)';
  ctx.lineWidth = 1.4;
  const drops = Math.floor(150 * amount);
  for (let i = 0; i < drops; i++) {
    const x = (hashNoise(i * 7) * w + time * 260) % w;
    const y = (hashNoise(i * 13) * h + time * 760) % h;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 24); ctx.stroke();
  }
}

// The hero: a big rear three-quarter mailplane, lanterns lit, sacks aboard.
export function drawMailplane(ctx, w, h, plane, time) {
  const buffetX = plane.buffet ? Math.sin(time * 47) * 5 * plane.buffet : 0;
  const cx = w / 2 + plane.bank * w * 0.035 + buffetX;
  const cy = h * 0.70 - plane.pitch * h * 0.10 + Math.sin(time * 2.1) * 3;
  const span = w * 0.62;
  const bodyLen = h * 0.34;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.52);
  // Soft shadow-blob of lantern light under the wings.
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, span * 0.55);
  glow.addColorStop(0, 'rgba(255,170,80,0.30)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-span * 0.6, -bodyLen, span * 1.2, bodyLen * 2);

  // Main wing: swept, ribbed, cream over teal with coral tips.
  for (const side of [-1, 1]) {
    const wingGrad = ctx.createLinearGradient(0, 0, side * span / 2, 0);
    wingGrad.addColorStop(0, '#f2dfba');
    wingGrad.addColorStop(0.72, '#e8cfa0');
    wingGrad.addColorStop(1, '#e4572e');
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(side * span * 0.035, -bodyLen * 0.30);
    ctx.lineTo(side * span * 0.50, -bodyLen * 0.10);
    ctx.quadraticCurveTo(side * span * 0.525, bodyLen * 0.02, side * span * 0.49, bodyLen * 0.10);
    ctx.lineTo(side * span * 0.045, bodyLen * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,58,40,0.55)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(122,84,52,0.45)';
    ctx.lineWidth = 1.4;
    for (let rib = 1; rib < 8; rib++) {
      const t = rib / 8;
      ctx.beginPath();
      ctx.moveTo(side * span * (0.05 + t * 0.43), -bodyLen * (0.28 - t * 0.17));
      ctx.lineTo(side * span * (0.05 + t * 0.43), bodyLen * (0.15 - t * 0.05));
      ctx.stroke();
    }
    // Aileron hinge line and registration roundel.
    ctx.strokeStyle = 'rgba(70,44,30,0.6)';
    ctx.beginPath();
    ctx.moveTo(side * span * 0.30, bodyLen * 0.045);
    ctx.lineTo(side * span * 0.485, bodyLen * 0.085);
    ctx.stroke();
    ctx.fillStyle = '#175e63';
    ctx.beginPath(); ctx.arc(side * span * 0.335, -bodyLen * 0.055, span * 0.030, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(side * span * 0.335, -bodyLen * 0.055, span * 0.016, 0, Math.PI * 2); ctx.fill();
    // Wingtip lantern, lit.
    const lx = side * span * 0.50, ly = -bodyLen * 0.02;
    const lampGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 46);
    lampGlow.addColorStop(0, side < 0 ? 'rgba(255,80,70,0.95)' : 'rgba(90,255,170,0.9)');
    lampGlow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(lx, ly, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = side < 0 ? '#ff5046' : '#4dff9d';
    ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2); ctx.fill();
    // Wing struts down to the fuselage.
    ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * span * 0.20, bodyLen * 0.10); ctx.lineTo(side * span * 0.045, bodyLen * 0.30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * span * 0.34, bodyLen * 0.08); ctx.lineTo(side * span * 0.05, bodyLen * 0.30); ctx.stroke();
  }

  // Fuselage: teal spine tapering to the nose, coral cheatline.
  const bodyGrad = ctx.createLinearGradient(-span * 0.07, 0, span * 0.07, 0);
  bodyGrad.addColorStop(0, '#0f454e');
  bodyGrad.addColorStop(0.5, '#1d7a7d');
  bodyGrad.addColorStop(1, '#0d3a44');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-span * 0.052, bodyLen * 0.46);
  ctx.quadraticCurveTo(-span * 0.075, -bodyLen * 0.05, -span * 0.034, -bodyLen * 0.52);
  ctx.quadraticCurveTo(0, -bodyLen * 0.60, span * 0.034, -bodyLen * 0.52);
  ctx.quadraticCurveTo(span * 0.075, -bodyLen * 0.05, span * 0.052, bodyLen * 0.46);
  ctx.quadraticCurveTo(0, bodyLen * 0.55, -span * 0.052, bodyLen * 0.46);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,36,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-span * 0.058, bodyLen * 0.18);
  ctx.quadraticCurveTo(0, bodyLen * 0.10, span * 0.058, bodyLen * 0.18);
  ctx.lineTo(span * 0.052, bodyLen * 0.30);
  ctx.quadraticCurveTo(0, bodyLen * 0.22, -span * 0.052, bodyLen * 0.30);
  ctx.closePath(); ctx.fill();

  // Canopy with the pilot's silhouette and lit instrument glow.
  const canopyGrad = ctx.createLinearGradient(0, -bodyLen * 0.42, 0, -bodyLen * 0.05);
  canopyGrad.addColorStop(0, '#bfe8ef');
  canopyGrad.addColorStop(0.55, '#4d8fa3');
  canopyGrad.addColorStop(1, '#274b63');
  ctx.fillStyle = canopyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -bodyLen * 0.22, span * 0.040, bodyLen * 0.20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2dfba'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#2b1b3d';
  ctx.beginPath(); ctx.arc(0, -bodyLen * 0.20, span * 0.016, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(0, -bodyLen * 0.235, span * 0.011, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a2e5e';
  ctx.fillRect(-span * 0.017, -bodyLen * 0.255, span * 0.034, bodyLen * 0.028);
  ctx.fillStyle = 'rgba(255,190,90,0.9)';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.arc(i * span * 0.011, -bodyLen * 0.335, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  // Mail sacks lashed behind the cockpit.
  for (const [sx, sy, rot] of [[-0.032, 0.10, -0.2], [0.030, 0.13, 0.25], [0, 0.24, 0.05]]) {
    ctx.save(); ctx.translate(span * sx, bodyLen * sy); ctx.rotate(rot);
    ctx.fillStyle = '#d9b878';
    ctx.beginPath(); ctx.roundRect(-span * 0.026, -bodyLen * 0.055, span * 0.052, bodyLen * 0.11, 8); ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7a2e5e'; ctx.fillRect(-span * 0.026, -3, span * 0.052, 6);
    ctx.restore();
  }

  // Tailplane and fin with a lantern emblem.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#e8cfa0';
    ctx.beginPath();
    ctx.moveTo(side * span * 0.02, bodyLen * 0.40);
    ctx.lineTo(side * span * 0.175, bodyLen * 0.50);
    ctx.lineTo(side * span * 0.165, bodyLen * 0.60);
    ctx.lineTo(side * span * 0.02, bodyLen * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,58,40,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-span * 0.012, bodyLen * 0.34);
  ctx.quadraticCurveTo(0, bodyLen * 0.16, span * 0.030, bodyLen * 0.34);
  ctx.lineTo(span * 0.020, bodyLen * 0.56);
  ctx.lineTo(-span * 0.020, bodyLen * 0.56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(span * 0.004, bodyLen * 0.42, span * 0.013, 0, Math.PI * 2); ctx.fill();

  // Propeller blur at the nose and exhaust puffs.
  ctx.save();
  ctx.translate(0, -bodyLen * 0.56);
  ctx.fillStyle = 'rgba(240,230,210,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 0, span * 0.115, bodyLen * 0.055, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,30,0.75)'; ctx.lineWidth = 6;
  const blade = Math.cos(plane.propPhase);
  ctx.beginPath(); ctx.moveTo(-span * 0.11 * blade, 0); ctx.lineTo(span * 0.11 * blade, 0); ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const puffT = (time * 1.6 + i / 4) % 1;
    ctx.fillStyle = `rgba(230,220,210,${0.20 * (1 - puffT)})`;
    ctx.beginPath();
    ctx.arc(span * 0.055 + puffT * 26, -bodyLen * 0.34 + puffT * bodyLen * 0.5, 5 + puffT * 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
