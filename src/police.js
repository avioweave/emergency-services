// Marked police cruiser/SUV: unibody chassis, push bar, full-width roof light
// bar, and a seed-driven paint scheme (black-and-white, all-white + shield
// decal placeholder, or unmarked single color).
import * as THREE from 'three';
import { PAINT, paintMaterial } from './colors.js';
import { buildAxle, steerAxle, rollAxle } from './wheel.js';
import { buildLightBar, setLightBarPhase } from './lightbar.js';
import { makeRng, mixSeed, pick } from './rng.js';

const SCHEMES = ['black_white', 'all_white', 'unmarked'];

export function buildPoliceCruiser({ seed = 1, bodyStyle = 'sedan', scheme } = {}) {
  const rng = makeRng(mixSeed('police', seed, bodyStyle));
  const liveryScheme = scheme || pick(rng, SCHEMES);
  const isSuv = bodyStyle === 'suv';

  const length = isSuv ? 4.9 : 5.0;
  const width = 1.86;
  const bodyHeight = isSuv ? 1.75 : 1.45;
  const wheelbase = length * 0.58;

  const group = new THREE.Group();
  group.name = 'police_cruiser';
  group.userData = { type: 'police', bodyStyle, scheme: liveryScheme, seed };

  const lowerColor = liveryScheme === 'black_white' ? PAINT.policeBlack : PAINT.policeWhite;
  const upperColor = PAINT.policeWhite;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(length, bodyHeight * 0.55, width), paintMaterial(lowerColor, { metalness: 0.5, roughness: 0.35 }));
  lower.position.y = bodyHeight * 0.275 + 0.42;
  group.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(length * 0.52, bodyHeight * 0.5, width * 0.94), paintMaterial(upperColor, { metalness: 0.4, roughness: 0.4 }));
  cabin.position.set(-length * 0.03, bodyHeight * 0.55 + 0.42 + bodyHeight * 0.25, 0);
  group.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(length * 0.5, bodyHeight * 0.34, width * 0.86), paintMaterial(PAINT.glass, { metalness: 0.2, roughness: 0.1 }));
  glass.position.copy(cabin.position);
  glass.position.y += bodyHeight * 0.06;
  group.add(glass);

  // Push bar (front bumper detail).
  const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, width * 0.9), paintMaterial(PAINT.blackTrim, { metalness: 0.6, roughness: 0.4 }));
  pushBar.position.set(length / 2 + 0.05, 0.55, 0);
  group.add(pushBar);

  // Roof-mounted light bar.
  const lightBar = buildLightBar('police', { width: width * 0.86, length: 0.9, height: 0.14 });
  lightBar.position.set(-length * 0.03, bodyHeight * 0.8 + 0.42 + bodyHeight * 0.25, 0);
  group.add(lightBar);
  group.userData.lightBar = lightBar;

  const axles = [
    buildAxle({ x: wheelbase / 2, track: width - 0.22, radius: 0.37, width: 0.26, steerable: true }),
    buildAxle({ x: -wheelbase / 2, track: width - 0.22, radius: 0.37, width: 0.26 }),
  ];
  for (const a of axles) { a.group.position.y = a.wheels[0].radius; group.add(a.group); }
  group.userData.axles = axles;

  group.userData.boundingLength = length;
  group.userData.boundingWidth = width;

  return group;
}

/** Advance cruiser state: forward motion rolls wheels, front axle steers, light bar flashes. */
export function updatePoliceCruiser(group, dt, { speed = 0, steerAngle = 0, t = 0, lightsOn = true } = {}) {
  const axles = group.userData.axles;
  steerAxle(axles[0], steerAngle);
  for (const a of axles) rollAxle(a, speed * dt);
  if (lightsOn) setLightBarPhase(group.userData.lightBar, t);
  else for (const m of group.userData.lightBar.userData.lenses) m.material.emissiveIntensity = 0.02;
}
