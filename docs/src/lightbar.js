// Roof light bar (police full-size bar; fire/ambulance beacon cluster) with a
// real alternating-flash pattern driven from a shared clock, not just a
// static colored box.
import * as THREE from 'three';
import { PAINT, paintMaterial } from './colors.js';

function lensMaterial(color) {
  return paintMaterial(color, { metalness: 0.1, roughness: 0.3, emissive: color, emissiveIntensity: 0.1 });
}

/**
 * type: 'police' (red+blue alternating full bar), 'fire' (red+amber rotating
 * beacon pair), 'ems' (red+white).
 */
export function buildLightBar(type = 'police', { width = 1.5, length = 1.2, height = 0.18 } = {}) {
  const group = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(length, height, width),
    paintMaterial(PAINT.blackTrim, { metalness: 0.3, roughness: 0.6 })
  );
  group.add(housing);

  const colorsByType = {
    police: [PAINT.redLens, PAINT.blueLens],
    fire: [PAINT.redLens, PAINT.amberLens],
    ems: [PAINT.redLens, PAINT.whiteTrim],
  };
  const [colorA, colorB] = colorsByType[type] || colorsByType.police;

  const lensCount = 6;
  const lenses = [];
  for (let i = 0; i < lensCount; i++) {
    const isA = i % 2 === 0;
    const color = isA ? colorA : colorB;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(length * 0.92, height * 0.6, width / lensCount * 0.8), lensMaterial(color));
    mesh.position.set(0, height * 0.1, -width / 2 + (width / lensCount) * (i + 0.5));
    mesh.userData.bank = isA ? 'A' : 'B';
    mesh.userData.baseColor = color;
    group.add(mesh);
    lenses.push(mesh);
  }

  group.userData.lenses = lenses;
  return group;
}

/**
 * Drive the alternating-flash pattern: bank A and bank B strobe out of phase.
 * `hz` is the flash rate. Pure function of elapsed time `t` (seconds), so it
 * is trivially testable/deterministic without waiting on real time.
 */
export function setLightBarPhase(lightBarGroup, t, hz = 6) {
  const lenses = lightBarGroup.userData.lenses || [];
  const phase = Math.floor(t * hz) % 2; // 0 -> bank A lit, 1 -> bank B lit
  for (const mesh of lenses) {
    const lit = (mesh.userData.bank === 'A') === (phase === 0);
    mesh.material = lensMaterial(mesh.userData.baseColor);
    mesh.material.emissiveIntensity = lit ? 2.2 : 0.05;
  }
}
