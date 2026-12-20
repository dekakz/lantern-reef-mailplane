// main.js — game loop and mission state for Lantern Reef Mailplane.
// One job: run the sortie — title, flying, debrief — and wire the modules together.
import { ISLANDS, RING_ROUTE, WEATHER, bearingTo, phaseForProgress, nearestAirfield } from './world.js';
import { MISSIONS, missionTarget, gradeRing, gradeDrop, gradeLanding, missionScore, debriefTitle } from './missions.js';
import { freshPlane, stepPlane, clamp } from './plane.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld, drawMailplane } from './render.js';
import { drawHud, drawTitle, drawDebrief, drawPaused } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mode: 'title',
  plane: freshPlane(),
  missionIndex: 0,
  mission: MISSIONS[0],
  target: missionTarget(MISSIONS[0]),
  score: 0,
  results: [],
  sacks: [],
  particles: [],
  banner: null,
  bannerUntil: 0,
  time: 0,
  missionStartedAt: 0,
  bestLanding: '',
  debriefTitle: '',
  phase: phaseForProgress(0),
  weather: WEATHER[1],
  paused: false,
  stallHornAt: 0,
};

function resizeCanvas() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function showBanner(title, sub, seconds = 2.6) {
  state.banner = { title, sub };
  state.bannerUntil = state.time + seconds;
  announce(`${title}. ${sub}`);
}

function startRun() {
  state.plane = freshPlane();
  state.missionIndex = 0;
  state.score = 0;
  state.results = [];
  state.sacks = [];
  state.particles = [];
  state.bestLanding = '';
  state.mode = 'flying';
  state.paused = false;
  beginMission(0);
  audio.ensureStarted();
}

function beginMission(index) {
  state.missionIndex = index;
  state.mission = MISSIONS[index] ?? null;
  state.target = state.mission ? missionTarget(state.mission) : null;
  state.missionStartedAt = state.time;
  state.phase = phaseForProgress(index / MISSIONS.length);
  state.weather = WEATHER[index % WEATHER.length];
  if (index === 7) state.weather = WEATHER[2];
  if (state.mission) {
    showBanner(`MISSION ${index + 1}: ${state.mission.title.toUpperCase()}`, state.mission.brief, 3.4);
  }
}

function finishMission(grade, multiplier) {
  const mission = state.mission;
  const seconds = state.time - state.missionStartedAt;
  const points = missionScore(mission, multiplier, seconds, state.plane.fuel, state.plane.damage);
  state.score += points;
  state.results.push({ index: state.missionIndex, title: mission.title, grade, points });
  showBanner(`${grade}  +${points.toLocaleString('en-GB')}`, `${mission.title} complete. ${state.missionIndex + 1} of 12 letters moving.`);
  burstParticles(0.5, 0.38, grade.includes('MISSED') || grade.includes('LOST') ? '#ff6b5e' : '#ffd23e');
  if (state.missionIndex + 1 >= MISSIONS.length) {
    endRun();
  } else {
    beginMission(state.missionIndex + 1);
  }
}

function endRun() {
  state.mode = 'debrief';
  state.debriefTitle = debriefTitle(state.score, state.results.length, state.plane.damage);
  audio.setEngine(0, 0, false);
  audio.harbourBell();
  announce(`Mail run debrief. ${state.debriefTitle}. Final score ${state.score}.`);
}

function burstParticles(x, y, color) {
  for (let i = 0; i < 42; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.04 + Math.random() * 0.16;
    state.particles.push({
      x, y, size: 2 + Math.random() * 4, color, life: 1,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.05,
    });
  }
}

function dropMailSack() {
  if (!state.mission || state.mission.type !== 'drop' || state.plane.onGround) return;
  state.sacks.push({
    x: state.plane.x, y: state.plane.y, alt: state.plane.alt,
    vx: Math.sin(state.plane.heading * Math.PI / 180) * state.plane.speedKt / 3600,
    vy: Math.cos(state.plane.heading * Math.PI / 180) * state.plane.speedKt / 3600,
    fall: 0, spin: 0, scored: false,
  });
  audio.dropWhistle();
  showBanner('MAIL AWAY!', 'Watch the sack fall to the lit circle.', 1.6);
}

function updateSacks(dt) {
  for (const sack of state.sacks) {
    sack.fall += 900 * dt;
    sack.alt -= sack.fall * dt;
    sack.x += sack.vx * dt;
    sack.y += sack.vy * dt;
    sack.spin += dt * 3;
    if (sack.alt <= 20 && !sack.scored) {
      sack.scored = true;
      if (state.mission && state.mission.type === 'drop') {
        const distance = Math.hypot(sack.x - state.target.x, sack.y - state.target.y);
        const graded = gradeDrop(distance, state.plane.alt);
        audio.harbourBell();
        finishMission(graded.grade, graded.multiplier);
      }
    }
  }
  state.sacks = state.sacks.filter((sack) => sack.alt > -200);
}

function checkMissionProgress() {
  const mission = state.mission;
  if (!mission || state.mode !== 'flying') return;
  const plane = state.plane;
  const target = state.target;
  const distance = Math.hypot(target.x - plane.x, target.y - plane.y);
  if (mission.type === 'ring' && distance < 0.34) {
    const offsetFt = Math.abs(plane.alt - target.alt) + distance * 620;
    const graded = gradeRing(offsetFt, target.radiusFt * 1.9);
    if (graded.multiplier > 0) audio.ringChime(); else audio.thud();
    finishMission(graded.grade, graded.multiplier);
    return;
  }
  if (mission.type === 'land' && plane.onGround && plane.speedKt < 16 && distance < 0.85) {
    const graded = gradeLanding(58 + plane.damage * 0.2, 260, distance * 300);
    state.bestLanding = graded.grade;
    plane.fuel = Math.min(100, plane.fuel + 46);
    plane.damage = Math.max(0, plane.damage - 18);
    audio.harbourBell();
    finishMission(`${graded.grade} (${graded.score}/100) · REFUELLED`, graded.multiplier);
    return;
  }
  if (plane.crashed) {
    showBanner('DOWN ON THE REEF', 'The lanterns will guide the rescue boat. The mail floats.', 4);
    audio.thud();
    setTimeout(endRun, 900);
    state.mode = 'down';
  }
  if (plane.fuel <= 0 && plane.onGround && plane.speedKt < 6) {
    showBanner('OUT OF FUEL', 'Glide home next time: ease the throttle on the long legs.', 4);
    endRun();
  }
}

function handlePressed(pressed) {
  if (pressed.has('enter') && state.mode === 'title') startRun();
  if (pressed.has('mouse-drop') && state.mode === 'title') startRun();
  if (pressed.has('r') && state.mode !== 'title') startRun();
  if (pressed.has('p') && state.mode === 'flying') state.paused = !state.paused;
  if (pressed.has('g')) state.plane.gearDown = !state.plane.gearDown;
  if (pressed.has('f')) state.plane.flaps = state.plane.flaps >= 1 ? 0 : state.plane.flaps + 0.5;
  if (pressed.has(' ') || pressed.has('mouse-drop')) {
    audio.ensureStarted();
    if (state.mode === 'flying' && !state.paused) dropMailSack();
  }
  if (pressed.has('wheel-up')) state.plane.throttle = clamp(state.plane.throttle + 0.06, 0, 1);
  if (pressed.has('wheel-down')) state.plane.throttle = clamp(state.plane.throttle - 0.06, 0, 1);
}

function update(dt) {
  state.time += dt;
  if (state.banner && state.time > state.bannerUntil) state.banner = null;
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += dt * 0.12;
    particle.life -= dt * 0.8;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  if (state.mode !== 'flying' || state.paused) return;
  const controls = input.readControls();
  stepPlane(state.plane, controls, state.weather, dt);
  updateSacks(dt);
  checkMissionProgress();
  audio.setEngine(state.plane.throttle, state.plane.speedKt, true);
  if (state.plane.stalled && state.time - state.stallHornAt > 1.1) {
    state.stallHornAt = state.time;
    audio.stallHorn();
  }
}

function draw() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  drawWorld(ctx, w, h, state);
  drawMailplane(ctx, w, h, state.plane, state.time);
  if (state.mode === 'title') {
    drawHud(ctx, w, h, state);
    drawTitle(ctx, w, h, state);
  } else if (state.mode === 'debrief') {
    drawDebrief(ctx, w, h, state);
  } else {
    drawHud(ctx, w, h, state);
    if (state.paused) drawPaused(ctx, w, h);
  }
}

// Deterministic screenshot states: ?shot=cover|drop|landing|debrief
function setupShot(name) {
  state.time = 14.25;
  state.mode = 'flying';
  if (name === 'cover') {
    const ring = RING_ROUTE[0];
    state.plane = { ...freshPlane(), x: ring.x - 1.55, y: ring.y - 1.55, alt: ring.alt + 40, heading: 45, speedKt: 112, throttle: 0.72, bank: -0.16, pitch: 0.05, fuel: 88 };
    state.score = 0;
    beginMissionSilent(0);
    state.banner = { title: 'THREAD THE BURNING RING', sub: 'Ember Gate ahead · centre the hoop for a lantern bonus' };
  } else if (name === 'drop') {
    state.plane = { ...freshPlane(), x: 12.3, y: 1.9, alt: 740, heading: 48, speedKt: 86, throttle: 0.46, bank: 0.22, pitch: -0.03, fuel: 64, damage: 9 };
    state.score = 9840;
    beginMissionSilent(5);
    state.sacks = [{ x: 13.15, y: 2.75, alt: 430, vx: 0, vy: 0, fall: 0, spin: 0.6, scored: false }];
    state.banner = { title: 'MAIL AWAY OVER LANTERN TOWN', sub: 'One sack, one lit harbour circle, seventy-four roofs watching' };
  } else if (name === 'landing') {
    const field = missionTarget(MISSIONS[7]).field;
    state.plane = { ...freshPlane(), x: field.x - 1.75, y: field.y - 1.05, alt: 330, heading: 59, speedKt: 74, throttle: 0.34, bank: 0.10, pitch: -0.06, fuel: 31, damage: 17, flaps: 1 };
    state.score = 15260;
    beginMissionSilent(7);
    state.weather = WEATHER[2];
    state.banner = { title: 'PEARL SHOALS IN A SQUALL', sub: 'Crab into the wind · plant it on the numbers · under 85 kt' };
  } else if (name === 'debrief') {
    state.plane = { ...freshPlane(), x: 34.8, y: 9.9, alt: 520, heading: 52, speedKt: 96, throttle: 0.5, fuel: 27, damage: 14 };
    state.score = 24380;
    state.bestLanding = 'GREASED IT';
    state.results = MISSIONS.map((mission, i) => ({
      index: i,
      title: mission.title,
      grade: ['DEAD CENTRE', 'ON THE LANTERNS', 'CLEAN THREAD', 'GREASED IT (94/100)', 'CLEAN THREAD', 'IN THE HARBOUR', 'DEAD CENTRE', 'FIRM AND FAIR (81/100)', 'SCRAPED THROUGH', 'ON THE LANTERNS', 'CLEAN THREAD', 'GREASED IT (96/100)'][i],
      points: [1620, 1870, 1215, 2880, 1620, 1500, 2700, 2600, 1400, 2210, 1485, 4680][i],
    }));
    state.debriefTitle = debriefTitle(state.score, 12, state.plane.damage);
    beginMissionSilent(11);
    state.mode = 'debrief';
    state.banner = null;
  }
  state.bannerUntil = state.time + 999;
}

function beginMissionSilent(index) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.target = missionTarget(state.mission);
  state.phase = phaseForProgress(index / MISSIONS.length);
  state.weather = WEATHER[index % WEATHER.length];
  state.missionStartedAt = state.time;
}

if (shot) {
  setupShot(shot);
  draw();
  announce(`Lantern Reef Mailplane screenshot state ${shot}, canvas ${canvas.width}x${canvas.height}, mission ${state.missionIndex + 1} of 12.`);
  // One more frame after fonts settle, still deterministic.
  requestAnimationFrame(() => draw());
} else {
  setupShot('cover');
  state.mode = 'title';
  state.banner = null;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handlePressed(input.consumePressed());
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Referenced for the route outline: the reef chain this game is built on.
export const ROUTE_SUMMARY = `${ISLANDS.length} islands, ${RING_ROUTE.length} burning rings, ${MISSIONS.length} mail missions, nearest strip ${nearestAirfield(0, 0).field.name}, first bearing ${Math.round(bearingTo(0, 0, RING_ROUTE[0].x, RING_ROUTE[0].y))} degrees.`;
