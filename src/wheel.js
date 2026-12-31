// A steerable, rollable wheel/axle assembly shared by every vehicle builder.
//
// Hierarchy per wheel position:
//   steerGroup (yaw for steering, 0 for a fixed axle)
//     spinGroup (rolls about the wheel's own local X axis as the vehicle moves)
//       tire mesh + hub mesh
//
// Keeping steer and spin as two separate groups means a caller can rotate one
// without disturbing the other -- critical for the tiller truck, where the
// front axle's steerGroup (driver) and the trailer's rear axle steerGroup
// (tillerman) must be independently addressable.
import * as THREE from 'three';
import { PAINT, paintMaterial } from './colors.js';

export function buildWheelAssembly(radius = 0.42, width = 0.3) {
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, width * 1.02, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const tire = new THREE.Mesh(tireGeo, paintMaterial(PAINT.tireBlack, { metalness: 0.1, roughness: 0.9 }));
  const hub = new THREE.Mesh(hubGeo, paintMaterial(PAINT.chrome, { metalness: 0.9, roughness: 0.25 }));

  const spinGroup = new THREE.Group();
  spinGroup.add(tire, hub);

  const steerGroup = new THREE.Group();
  steerGroup.add(spinGroup);

  return { steerGroup, spinGroup, radius, width };
}

/**
 * Build one axle (a left/right wheel pair) at a given local X (fore/aft) position.
 * `track` is the left-right wheel spacing (axle width). Dual rear wheels (dually)
 * add a second pair offset outward along the axle.
 */
export function buildAxle({ x, track = 1.7, radius = 0.42, width = 0.3, dual = false, steerable = false }) {
  const axle = new THREE.Group();
  axle.position.x = x;
  const wheels = [];
  const sides = dual ? [1, -1, 1.32, -1.32] : [1, -1];
  for (const side of sides) {
    const outward = Math.sign(side);
    const extra = Math.abs(side) > 1 ? (width * 1.05) * outward : 0;
    const w = buildWheelAssembly(radius, width);
    w.steerGroup.position.set(0, 0, (track / 2) * outward + extra);
    axle.add(w.steerGroup);
    wheels.push(w);
  }
  return { group: axle, wheels, steerable, x };
}

/** Apply a steer angle (radians) to every wheel on a steerable axle. No-op on fixed axles. */
export function steerAxle(axle, angleRad) {
  if (!axle.steerable) return;
  for (const w of axle.wheels) w.steerGroup.rotation.y = angleRad;
}

/** Roll every wheel on an axle forward by `distance` meters (rotates about local X). */
export function rollAxle(axle, distance) {
  const dTheta = distance / (axle.wheels[0]?.radius || 0.42);
  for (const w of axle.wheels) w.spinGroup.rotation.x += dTheta;
}
