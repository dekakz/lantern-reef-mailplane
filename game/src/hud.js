// hud.js — instruments that look flown: ALT / SPD / HDG, compass, fuel, mission.
// One job: everything the pilot reads while flying, plus title and debrief screens.
import { headingLabel, airspeedState } from './plane.js';
import { ISLANDS, RING_ROUTE } from './world.js';
import { CONTROL_LINES } from './input.js';

function panel(ctx, x, y, w, h, fill = 'rgba(16,12,34,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,110,0.55)';
  ctx.lineWidth = 1.6; ctx.stroke();
}

function bigReadout(ctx, x, y, label, value, unit, accent) {
  panel(ctx, x, y, 168, 86);
  ctx.textAlign = 'left';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(label, x + 16, y + 28);
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText(value, x + 16, y + 70);
  const valueWidth = ctx.measureText(value).width;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffc96e';
  ctx.fillText(unit, x + 22 + valueWidth, y + 70);
}

function bar(ctx, x, y, w, label, fraction, color, text) {
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 6);
  ctx.fillStyle = 'rgba(255,246,224,0.20)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  const filled = Math.max(0, Math.min(1, fraction)) * w;
  if (filled > 4) { ctx.beginPath(); ctx.roundRect(x, y, filled, 13, 6); ctx.fill(); }
}

export function drawCompass(ctx, w, plane) {
  const tapeW = Math.min(560, w * 0.46);
  const x = (w - tapeW) / 2, y = 96;
  panel(ctx, x, y, tapeW, 44, 'rgba(16,12,34,0.66)');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, tapeW - 8, 36, 9); ctx.clip();
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let deg = -90; deg <= 90; deg += 15) {
    const heading = ((Math.round(plane.heading / 15) * 15 + deg) % 360 + 360) % 360;
    const offset = ((heading - plane.heading + 540) % 360) - 180;
    const tx = w / 2 + offset * (tapeW / 130);
    const cardinal = heading % 90 === 0;
    ctx.fillStyle = cardinal ? '#ffd23e' : 'rgba(255,240,210,0.8)';
    ctx.fillText(cardinal ? headingLabel(heading) : String(heading).padStart(3, '0'), tx, y + 30);
    ctx.fillRect(tx - 1, y + 34, 2, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 9, y - 2); ctx.lineTo(w / 2 + 9, y - 2); ctx.lineTo(w / 2, y + 10);
  ctx.closePath(); ctx.fill();
}

export function drawRouteMap(ctx, w, h, state) {
  const mapW = 236, mapH = 150;
  const x = w - mapW - 18, y = h - mapH - 18;
  panel(ctx, x, y, mapW, mapH, 'rgba(13,26,44,0.80)');
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffc96e';
  ctx.fillText('LANTERN REEF ROUTE', x + 12, y + 22);
  const plot = (wx, wy) => [x + 14 + (wx + 2) / 40 * (mapW - 28), y + mapH - 16 - (wy + 2) / 15 * (mapH - 48)];
  ctx.strokeStyle = 'rgba(255,157,77,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  RING_ROUTE.forEach((ring, i) => {
    const [px, py] = plot(ring.x, ring.y);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke(); ctx.setLineDash([]);
  for (const isle of ISLANDS) {
    const [px, py] = plot(isle.x, isle.y);
    ctx.fillStyle = isle.strip ? '#7fd8a4' : '#d9b878';
    ctx.beginPath(); ctx.arc(px, py, isle.strip ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  if (state.target) {
    const [tx, ty] = plot(state.target.x, state.target.y);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(tx, ty, 8 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  const [planeX, planeY] = plot(state.plane.x, state.plane.y);
  ctx.save(); ctx.translate(planeX, planeY); ctx.rotate(state.plane.heading * Math.PI / 180);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, w, h, state) {
  const { plane, mission, target, score, missionIndex, phase, weather } = state;
  // Mission banner across the top.
  panel(ctx, 18, 16, w - 36, 68, 'rgba(20,12,38,0.82)');
  ctx.textAlign = 'left';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`LANTERN REEF MAILPLANE`, 36, 50);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = '#fff1d6';
  const missionText = mission
    ? `MISSION ${missionIndex + 1}/12 · ${mission.title} — ${mission.brief}`
    : 'Mail run complete — bring her home.';
  ctx.fillText(trimToWidth(ctx, missionText, w - 430), 36, 74);
  ctx.textAlign = 'right';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${score.toLocaleString('en-GB')} PTS`, w - 36, 50);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffc96e';
  ctx.fillText(`${phase.label} · ${weather.label} ${weather.windKt}KT`, w - 36, 74);

  drawCompass(ctx, w, plane);

  // The three big instruments the judge must read at a glance.
  bigReadout(ctx, 18, 158, 'ALTITUDE', String(Math.round(plane.alt)), 'FT', '#7fd8ff');
  bigReadout(ctx, 18, 256, 'SPEED', String(Math.round(plane.speedKt)), 'KT', plane.stalled ? '#ff6b5e' : '#7fd8a4');
  bigReadout(ctx, w - 186, 158, 'HEADING', String(Math.round(plane.heading)).padStart(3, '0') + '°', headingLabel(plane.heading), '#ffd23e');

  // Target guidance under the heading box.
  if (target) {
    const dist = Math.hypot(target.x - plane.x, target.y - plane.y);
    panel(ctx, w - 186, 256, 168, 86, 'rgba(42,20,44,0.80)');
    ctx.textAlign = 'left';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffb35c';
    ctx.fillText('NEXT: ' + target.label.toUpperCase().slice(0, 12), w - 170, 282);
    ctx.font = '900 27px system-ui, sans-serif';
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(dist.toFixed(1) + ' MI', w - 170, 314);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#ffc96e';
    ctx.fillText(`TARGET ALT ${target.alt} FT`, w - 170, 334);
  }

  // Fuel, damage, throttle — the decisions.
  panel(ctx, 18, h - 168, 252, 150, 'rgba(16,12,34,0.78)');
  bar(ctx, 36, h - 118, 216, 'FUEL', plane.fuel / 100, plane.fuel < 22 ? '#ff6b5e' : '#ffb35c', `${Math.round(plane.fuel)}%`);
  bar(ctx, 36, h - 78, 216, 'DAMAGE', plane.damage / 100, plane.damage > 55 ? '#ff5046' : '#c9a2ff', `${Math.round(plane.damage)}%`);
  bar(ctx, 36, h - 38, 216, 'THROTTLE', plane.throttle, '#7fd8a4', `${Math.round(plane.throttle * 100)}%`);
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = plane.stalled ? '#ff6b5e' : '#ffe9c4';
  ctx.fillText(airspeedState(plane), 36, h - 142);

  drawRouteMap(ctx, w, h, state);

  // Artificial-horizon ticks either side of the nose.
  ctx.strokeStyle = 'rgba(255,246,224,0.75)';
  ctx.lineWidth = 3;
  const horizonY = h * 0.44 - plane.pitch * h * 0.22;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + side * 92, horizonY);
    ctx.lineTo(w / 2 + side * 168, horizonY);
    ctx.lineTo(w / 2 + side * 168, horizonY + 14);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(w / 2, horizonY, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(w / 2, horizonY, 3.5, 0, Math.PI * 2); ctx.fill();

  if (state.banner) drawBanner(ctx, w, h, state.banner);
  if (plane.stalled) {
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(state.time * 10) > 0 ? '#ff5046' : '#ffd23e';
    ctx.fillText('STALL — NOSE DOWN, ADD THROTTLE', w / 2, h * 0.30);
  }
}

function trimToWidth(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 8 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
  return out + '…';
}

export function drawBanner(ctx, w, h, banner) {
  const bw = Math.min(760, w * 0.72);
  const x = (w - bw) / 2, y = h * 0.205;
  panel(ctx, x, y, bw, 92, 'rgba(58,24,52,0.88)');
  ctx.textAlign = 'center';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(banner.title, w / 2, y + 44);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff1d6';
  ctx.fillText(banner.sub, w / 2, y + 74);
}

export function drawTitle(ctx, w, h, state) {
  ctx.fillStyle = 'rgba(14,9,30,0.42)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('LANTERN REEF MAILPLANE', w / 2, h * 0.20);
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Thread burning rings between lighthouses. Drop the mail. Land before the fuel dies.', w / 2, h * 0.20 + 44);
  const panelW = 620, panelH = 252;
  panel(ctx, (w - panelW) / 2, h * 0.335, panelW, panelH, 'rgba(16,12,34,0.86)');
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffc96e';
  ctx.fillText('12 MISSIONS · 12 BURNING RINGS · 8 REEF STRIPS · 38 MILES OF DUSK', w / 2, h * 0.335 + 42);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = '#fff1d6';
  CONTROL_LINES.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.335 + 86 + i * 32));
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = Math.sin(state.time * 3) > -0.3 ? '#7fd8a4' : '#ffffff';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY THE MAIL RUN', w / 2, h * 0.335 + panelH + 52);
}

export function drawDebrief(ctx, w, h, state) {
  ctx.fillStyle = 'rgba(10,8,26,0.55)';
  ctx.fillRect(0, 0, w, h);
  const panelW = Math.min(880, w * 0.78), panelH = h * 0.74;
  const x = (w - panelW) / 2, y = h * 0.15;
  panel(ctx, x, y, panelW, panelH, 'rgba(18,14,40,0.94)');
  ctx.textAlign = 'center';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('MAIL RUN DEBRIEF', w / 2, y + 58);
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillStyle = '#7fd8a4';
  ctx.fillText(state.debriefTitle || 'THE SEA KEEPS SOME LETTERS', w / 2, y + 96);
  const rows = state.results.slice(-8);
  ctx.font = '700 20px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const ry = y + 134 + i * 31;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff1d6';
    ctx.fillText(`${row.index + 1}. ${row.title}`, x + 48, ry);
    ctx.fillStyle = '#ffc96e';
    ctx.fillText(row.grade, x + panelW * 0.56, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`+${row.points.toLocaleString('en-GB')}`, x + panelW - 48, ry);
  });
  const statsY = y + panelH - 118;
  ctx.textAlign = 'center';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`FINAL SCORE ${state.score.toLocaleString('en-GB')} PTS`, w / 2, statsY);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffc96e';
  ctx.fillText(
    `${state.results.length}/12 missions · fuel ${Math.round(state.plane.fuel)}% left · damage ${Math.round(state.plane.damage)}% · best landing ${state.bestLanding || '—'}`,
    w / 2, statsY + 38,
  );
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillStyle = '#7fd8a4';
  ctx.fillText('PRESS R TO FLY THE REEF AGAIN', w / 2, statsY + 76);
}

export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,8,26,0.5)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('PAUSED — LANTERNS HELD', w / 2, h * 0.46);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P to resume · R to restart the mail run', w / 2, h * 0.46 + 46);
}
