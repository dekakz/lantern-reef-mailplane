// plane.js — the mailplane itself: throttle, turn discipline, stall, fuel, damage.
// One job: how the aircraft answers the pilot's hands.
import { terrainHeightFt, WORLD } from './world.js';

export const PLANE = {
  name: 'Kestrel-Lantern Mk II',
  stallKt: 46,
  cruiseKt: 118,
  maxKt: 168,
  climbFpm: 1450,
  fuelGallons: 42,
  seats: 'pilot + 9 mail sacks',
};

export function freshPlane() {
  return {
    x: -1.4, y: -1.1, alt: 620,
    heading: 52, speedKt: 104, throttle: 0.68,
    pitch: 0.04, bank: 0, verticalFpm: 0,
    fuel: 100, damage: 0, gearDown: true, flaps: 0,
    stalled: false, onGround: false, crashed: false,
    propPhase: 0, buffet: 0,
  };
}

export function stepPlane(plane, controls, weather, dt) {
  if (plane.crashed) return plane;
  const turnAuthority = Math.min(1, plane.speedKt / 95);
  const targetBank = controls.roll * 0.92;
  plane.bank += (targetBank - plane.bank) * Math.min(1, dt * 4.2);
  plane.heading = (plane.heading + plane.bank * 34 * turnAuthority * dt + 360) % 360;

  const targetPitch = controls.pitch * 0.42;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 3.4);

  plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.4);

  const drag = 0.32 + Math.abs(plane.bank) * 0.18 + plane.flaps * 0.14 + (plane.gearDown ? 0.05 : 0);
  const thrustKt = plane.throttle * PLANE.maxKt;
  const gravityKt = -plane.pitch * 92;
  plane.speedKt += ((thrustKt * (1 - drag * 0.32) + gravityKt) - plane.speedKt) * Math.min(1, dt * 0.55);
  plane.speedKt = clamp(plane.speedKt, 18, PLANE.maxKt + 26);

  plane.stalled = plane.speedKt < PLANE.stallKt && !plane.onGround;
  plane.buffet = plane.stalled ? Math.min(1, plane.buffet + dt * 3) : Math.max(0, plane.buffet - dt * 2);
  const lift = plane.stalled ? -1250 : plane.pitch * PLANE.climbFpm + (plane.speedKt - 82) * 4.2;
  plane.verticalFpm += (lift - plane.verticalFpm) * Math.min(1, dt * 2.6);
  if (plane.stalled) plane.pitch = Math.max(-0.5, plane.pitch - dt * 0.55);

  const milesPerSecond = plane.speedKt / 3600;
  const rad = plane.heading * Math.PI / 180;
  const gust = weather.gust * Math.sin(performance.now() / 640 + plane.x) * dt;
  plane.x += Math.sin(rad) * milesPerSecond * dt + gust * 0.01;
  plane.y += Math.cos(rad) * milesPerSecond * dt;
  plane.alt += plane.verticalFpm / 60 * dt;
  plane.alt = Math.min(plane.alt, WORLD.ceilingFt);
  plane.propPhase = (plane.propPhase + dt * (4 + plane.throttle * 26)) % (Math.PI * 2);

  plane.fuel = Math.max(0, plane.fuel - dt * (0.11 + plane.throttle * plane.throttle * 0.34));

  const groundFt = terrainHeightFt(plane.x, plane.y);
  if (plane.alt <= groundFt + 12) {
    const sink = Math.max(0, -plane.verticalFpm);
    const gentle = sink < 620 && plane.speedKt < 96 && Math.abs(plane.bank) < 0.35;
    plane.alt = groundFt + 12;
    if (gentle) {
      plane.onGround = true;
      plane.verticalFpm = 0;
      plane.speedKt = Math.max(0, plane.speedKt - dt * 26);
      if (plane.speedKt < 8) plane.throttle = Math.min(plane.throttle, 0.12);
    } else if (!plane.onGround) {
      plane.damage = Math.min(100, plane.damage + (sink > 1100 || plane.speedKt > 128 ? 100 : 34));
      plane.crashed = plane.damage >= 100;
      plane.onGround = true;
      plane.speedKt = Math.min(plane.speedKt, 34);
      plane.verticalFpm = 0;
    }
  } else if (plane.alt > groundFt + 60) {
    plane.onGround = false;
  }
  if (plane.onGround && plane.throttle > 0.82 && plane.speedKt > 58) {
    plane.onGround = false;
    plane.alt += 26;
    plane.verticalFpm = 420;
  }
  return plane;
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function headingLabel(heading) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(heading / 45) % 8];
}

export function airspeedState(plane) {
  if (plane.stalled) return 'STALL — NOSE DOWN';
  if (plane.speedKt < 62) return 'SLOW — WATCH THE BUFFET';
  if (plane.speedKt > 148) return 'FAST — EASE THE THROTTLE';
  return 'IN THE GREEN';
}
