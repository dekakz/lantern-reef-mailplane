// missions.js — the mail run: ring gates, sack drops and reef landings.
// One job: what the pilot must do next, and what it pays in score.
import { RING_ROUTE, AIRFIELDS } from './world.js';

// 12 sorties chained into one dusk mail run. Types rotate so no two legs feel alike.
export const MISSIONS = [
  { id: 'm01', type: 'ring', title: 'Thread Ember Gate', place: 'Ember Cay', ring: 0, par: 55, points: 900, brief: 'Climb through the burning hoop off Ember Cay. Centre it for a lantern bonus.' },
  { id: 'm02', type: 'drop', title: 'Mail for Gullspire', place: 'Gullspire Light', x: 4.2, y: 3.1, alt: 900, par: 70, points: 1100, brief: 'Drop the sack (SPACE) over the lit circle by the lighthouse. Low and slow wins.' },
  { id: 'm03', type: 'ring', title: 'Tidepool Arch at dusk', place: 'Tidepool Flats', ring: 2, par: 60, points: 900, brief: 'Skim the flats and thread the wide arch before the lanterns dim.' },
  { id: 'm04', type: 'land', title: 'Touch Tidepool Strip', place: 'Tidepool Flats', field: 1, par: 95, points: 1600, brief: 'Land on the coral strip: under 85 kt, gentle sink, on the centreline. Refuel on touchdown.' },
  { id: 'm05', type: 'ring', title: 'Widow Ring, high side', place: 'Widow Rock', ring: 3, par: 65, points: 1200, brief: 'The tightest hoop on the route, beside a rock that has eaten better pilots.' },
  { id: 'm06', type: 'drop', title: 'Letters for Lantern Town', place: 'Lantern Town', x: 13.9, y: 3.4, alt: 700, par: 75, points: 1200, brief: 'One sack, one lit harbour circle, seventy-four roofs watching.' },
  { id: 'm07', type: 'ring', title: 'Cinder Crown climb', place: 'Cinder Peak', ring: 6, par: 85, points: 1500, brief: 'Full throttle up the volcano flank. Stall here and the ash takes the mail.' },
  { id: 'm08', type: 'land', title: 'Pearl Shoals in a squall', place: 'Pearl Shoals', field: 4, par: 110, points: 2000, brief: 'Rain, gusts and a short strip. Crab into the wind and plant it on the numbers.' },
  { id: 'm09', type: 'ring', title: 'Stormwatch Ring', place: 'Stormwatch', ring: 8, par: 70, points: 1400, brief: 'Thread the hoop while the beam sweeps. The gust will try to push you wide.' },
  { id: 'm10', type: 'drop', title: 'Fig Harbour parcel', place: 'Fig Harbour', x: 29.5, y: 9.8, alt: 650, par: 75, points: 1300, brief: 'A fragile parcel this time: drop from under 800 ft or it bursts on the reef.' },
  { id: 'm11', type: 'ring', title: 'Eelgrass Hoop, low', place: 'Eelgrass Bank', ring: 10, par: 60, points: 1100, brief: 'Down among the marsh lights. Watch the water, not just the ring.' },
  { id: 'm12', type: 'land', title: 'Last Light arrival', place: 'Last Light', field: 7, par: 120, points: 2600, brief: 'Final landing at dawn. Fuel, damage and style all count in the debrief.' },
];

export function missionTarget(mission) {
  if (mission.type === 'ring') {
    const ring = RING_ROUTE[mission.ring];
    return { x: ring.x, y: ring.y, alt: ring.alt, radiusFt: ring.radiusFt, label: ring.label };
  }
  if (mission.type === 'land') {
    const field = AIRFIELDS[mission.field] ?? AIRFIELDS[0];
    return { x: field.x, y: field.y, alt: 60, radiusFt: 420, label: field.name, field };
  }
  return { x: mission.x, y: mission.y, alt: mission.alt, radiusFt: 520, label: mission.place };
}

export function gradeRing(offsetFt, radiusFt) {
  const ratio = offsetFt / radiusFt;
  if (ratio < 0.22) return { grade: 'DEAD CENTRE', multiplier: 1.8 };
  if (ratio < 0.55) return { grade: 'CLEAN THREAD', multiplier: 1.35 };
  if (ratio < 1.0) return { grade: 'SCRAPED THROUGH', multiplier: 1.0 };
  return { grade: 'MISSED THE HOOP', multiplier: 0 };
}

export function gradeDrop(distanceMiles, altitudeFt) {
  if (distanceMiles < 0.18 && altitudeFt < 850) return { grade: 'ON THE LANTERNS', multiplier: 1.7 };
  if (distanceMiles < 0.38) return { grade: 'IN THE HARBOUR', multiplier: 1.25 };
  if (distanceMiles < 0.7) return { grade: 'WET BUT DELIVERED', multiplier: 0.8 };
  return { grade: 'LOST TO THE REEF', multiplier: 0.15 };
}

export function gradeLanding(speedKt, sinkFpm, centrelineFt) {
  let score = 100;
  score -= Math.max(0, speedKt - 62) * 1.6;
  score -= Math.max(0, sinkFpm - 240) / 14;
  score -= centrelineFt / 9;
  score = Math.max(0, Math.min(100, Math.round(score)));
  if (score >= 88) return { grade: 'GREASED IT', score, multiplier: 1.8 };
  if (score >= 68) return { grade: 'FIRM AND FAIR', score, multiplier: 1.3 };
  if (score >= 42) return { grade: 'BOUNCED, BUT DOWN', score, multiplier: 1.0 };
  return { grade: 'ARRIVED, MOSTLY', score, multiplier: 0.55 };
}

export function missionScore(mission, multiplier, secondsUsed, fuelLeft, damage) {
  const timeBonus = Math.max(0, Math.round((mission.par - secondsUsed) * 14));
  const careBonus = Math.round(fuelLeft * 3 - damage * 9);
  return Math.max(0, Math.round(mission.points * multiplier) + timeBonus + Math.max(-400, careBonus));
}

export function debriefTitle(totalScore, missionsDone, damage) {
  if (missionsDone >= 12 && damage < 25 && totalScore > 21000) return 'KEEPER OF THE LAST LIGHT';
  if (missionsDone >= 10) return 'LANTERN ACE OF THE REEF';
  if (missionsDone >= 7) return 'TRUSTED MAIL PILOT';
  if (missionsDone >= 4) return 'REEF RUNNER, LEARNING';
  return 'THE SEA KEEPS SOME LETTERS';
}
