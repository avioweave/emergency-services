// Tiller truck (tractor-drawn aerial, TDA): a tractor (cab + front steer
// axle + rear drive axle) pulling a separate semi-trailer-style rear section
// that carries the aerial ladder and an open/enclosed tiller cab at the very
// back, where a second firefighter (the tillerman) steers the TRAILER'S rear
// axle independently from the front driver. This is the real mechanism Lewis
// described -- not a generic "second driver" -- modeled here as two distinct
// steer groups (see wheel.js) that never share state:
//
//   tractor.frontAxle   -- steerable, driven by the front driver
//   tractor.rearAxle    -- fixed, tractor drive axle
//   fifthWheel (THREE.Group) -- yaw hinge where the trailer pivots relative
//                               to the tractor as the rig turns
//     trailer body + aerial ladder + tiller cab
//     trailer.rearAxle  -- steerable, driven by the TILLERMAN, fully
//                          independent of tractor.frontAxle
//
// A rigid single-frame ladder truck this long could not make the same tight
// turn; the trailer's independently steered rear axle is what lets the whole
// rig swing through narrow streets.
import * as THREE from 'three';
import { PAINT, paintMaterial } from './colors.js';
import { buildAxle, steerAxle, rollAxle } from './wheel.js';
import { buildLightBar, setLightBarPhase } from './lightbar.js';
import { makeRng, mixSeed } from './rng.js';
// Fifth-wheel hinge and front/rear independent steering groups now come from
// @avioweave/rigging, which generalized this exact mechanism (and this
// repo's own isolation test -- see test/vehicles.test.mjs) into a reusable
// package. This replaces the bespoke `fifthWheel.rotation.y = angle` and two
// separately-named-but-hand-wired axle variables with the shared primitives.
import { createHingeJoint, setHingeAngle, applyHingeJoint, createAxleGroupRegistry } from '@avioweave/rigging';
import { applyTransformToObject3D } from '@avioweave/rigging/three-adapter';

export function buildTillerFireTruck({ seed = 1, ladderLengthM = 30 } = {}) {
  const rng = makeRng(mixSeed('tiller', seed));
  void rng; // reserved for future department-livery variation

  const width = 2.4;
  const tractorLength = 3.6;
  const tractorWheelbase = 2.3;
  const trailerLength = Math.max(9, ladderLengthM * 0.34); // bed length scales with ladder length
  const cabHeight = 2.5;
  const bedHeight = 1.1;
  const tillerCabHeight = 1.5;

  const root = new THREE.Group();
  root.name = 'tiller_fire_truck';
  root.userData = { type: 'tiller_fire_truck', seed, ladderLengthM };

  // ---- Tractor ----
  const tractor = new THREE.Group();
  tractor.name = 'tractor';

  const cab = new THREE.Mesh(new THREE.BoxGeometry(tractorLength, cabHeight, width), paintMaterial(PAINT.fireRed, { metalness: 0.45, roughness: 0.35 }));
  cab.position.set(0, cabHeight / 2 + 0.55, 0);
  tractor.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.06, cabHeight * 0.4, width * 0.86), paintMaterial(PAINT.glass, { metalness: 0.2, roughness: 0.1 }));
  windshield.position.set(tractorLength / 2 - 0.1, cabHeight * 0.72 + 0.55, 0);
  tractor.add(windshield);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, width * 0.95), paintMaterial(PAINT.chrome, { metalness: 0.8, roughness: 0.25 }));
  frontBumper.position.set(tractorLength / 2 + 0.05, 0.5, 0);
  tractor.add(frontBumper);

  const frontAxle = buildAxle({ x: tractorWheelbase / 2, track: width - 0.3, radius: 0.5, width: 0.32, steerable: true });
  const rearAxle = buildAxle({ x: -tractorWheelbase / 2, track: width - 0.3, radius: 0.5, width: 0.32, dual: true });
  for (const a of [frontAxle, rearAxle]) { a.group.position.y = a.wheels[0].radius; tractor.add(a.group); }

  root.add(tractor);

  // ---- Fifth wheel (tractor/trailer yaw hinge) ----
  // Sits at the tractor's rear-axle plane, just behind the cab -- the real
  // kingpin location, and the point the whole trailer section pivots about.
  // The hinge itself is @avioweave/rigging's HingeJoint primitive: a pivot
  // point + yaw axis + angle, with full-turn limits. applyHingeJoint()
  // computes the resulting world transform; the three-adapter writes it onto
  // this THREE.Group.
  const fifthWheelPivot = [-tractorWheelbase / 2 - 0.3, 0, 0];
  const fifthWheelHinge = createHingeJoint({
    pivot: fifthWheelPivot,
    axis: [0, 1, 0],
    minAngle: -Math.PI,
    maxAngle: Math.PI,
  });
  const fifthWheel = new THREE.Group();
  fifthWheel.name = 'fifth_wheel';
  applyTransformToObject3D(fifthWheel, applyHingeJoint(fifthWheelHinge));
  root.add(fifthWheel);

  // ---- Trailer (ladder bed + tiller cab), hung off the fifth wheel ----
  const trailer = new THREE.Group();
  trailer.name = 'trailer';
  trailer.position.x = -0.1; // trailer's own local origin starts just behind the hinge
  fifthWheel.add(trailer);

  const bed = new THREE.Mesh(new THREE.BoxGeometry(trailerLength, bedHeight, width * 0.92), paintMaterial(PAINT.fireRed, { metalness: 0.35, roughness: 0.5 }));
  bed.position.set(-trailerLength / 2, bedHeight / 2 + 0.55, 0);
  trailer.add(bed);

  const whiteTrimStrip = new THREE.Mesh(new THREE.BoxGeometry(trailerLength, 0.12, width * 0.94), paintMaterial(PAINT.whiteTrim, { metalness: 0.2, roughness: 0.6 }));
  whiteTrimStrip.position.set(-trailerLength / 2, bedHeight + 0.55, 0);
  trailer.add(whiteTrimStrip);

  // Aerial ladder: pivots up (elevation) about a turntable that also rotates
  // (azimuth) independently of the chassis -- modeled as two nested groups.
  const turntable = new THREE.Group();
  turntable.position.set(-trailerLength * 0.35, bedHeight + 0.55 + 0.15, 0);
  trailer.add(turntable);

  const ladderPivot = new THREE.Group(); // elevation hinge
  turntable.add(ladderPivot);

  const ladderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(ladderLengthM, 0.5, 0.55),
    paintMaterial(PAINT.chrome, { metalness: 0.7, roughness: 0.35 })
  );
  ladderMesh.position.x = ladderLengthM / 2; // extends out from the pivot
  ladderPivot.add(ladderMesh);
  ladderPivot.rotation.z = (8 * Math.PI) / 180; // stowed, low travel angle

  // Tiller cab: the tillerman's open/enclosed rear steering cab, mounted
  // directly above the trailer's own rear axle (NOT the tractor).
  const tillerCab = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, tillerCabHeight, width * 0.8),
    paintMaterial(PAINT.fireRedDark, { metalness: 0.4, roughness: 0.4 })
  );
  tillerCab.position.set(-trailerLength + 0.75, tillerCabHeight / 2 + bedHeight + 0.55, 0);
  trailer.add(tillerCab);

  const tillerWindshield = new THREE.Mesh(new THREE.BoxGeometry(0.05, tillerCabHeight * 0.55, width * 0.74), paintMaterial(PAINT.glass, { metalness: 0.2, roughness: 0.1 }));
  tillerWindshield.position.set(-trailerLength + 1.25, tillerCabHeight * 0.7 + bedHeight + 0.55, 0);
  trailer.add(tillerWindshield);

  // Trailer's OWN rear axle, steered by the tillerman -- independent steer
  // group, never touched by anything that moves the tractor's front axle.
  const trailerRearAxle = buildAxle({ x: -trailerLength + 0.9, track: width - 0.3, radius: 0.5, width: 0.32, dual: false, steerable: true });
  trailerRearAxle.group.position.y = trailerRearAxle.wheels[0].radius;
  trailer.add(trailerRearAxle.group);

  // Light bars: one on the tractor cab, one on the trailer bed near the ladder base.
  const tractorLightBar = buildLightBar('fire', { width: width * 0.85, length: 0.8, height: 0.14 });
  tractorLightBar.position.set(0, cabHeight + 0.55 + 0.07, 0);
  tractor.add(tractorLightBar);

  const trailerLightBar = buildLightBar('fire', { width: width * 0.85, length: 0.8, height: 0.14 });
  trailerLightBar.position.set(-trailerLength * 0.15, bedHeight + 0.55 + 0.19, 0);
  trailer.add(trailerLightBar);

  // Independent front/rear steering groups -- @avioweave/rigging's
  // AxleGroupRegistry. Two named groups, each owning its own angle slot, is
  // what guarantees the driver's front-axle input and the tillerman's own
  // rear-axle input can never cross-affect each other (see
  // test/vehicles.test.mjs's isolation tests, now proved against this
  // migrated version instead of two hand-wired local variables).
  const steering = createAxleGroupRegistry();
  steering.register('tractor-front', [frontAxle], { minAngle: -0.7, maxAngle: 0.7 });
  steering.register('trailer-rear', [trailerRearAxle], { minAngle: -0.7, maxAngle: 0.7 });

  root.userData.tractor = { group: tractor, frontAxle, rearAxle, lightBar: tractorLightBar };
  root.userData.trailer = { group: trailer, rearAxle: trailerRearAxle, lightBar: trailerLightBar, turntable, ladderPivot, ladderMesh };
  root.userData.fifthWheel = fifthWheel;
  root.userData.fifthWheelHinge = fifthWheelHinge;
  root.userData.steering = steering;
  root.userData.boundingLength = tractorLength + 0.3 + trailerLength;
  root.userData.boundingWidth = width;

  return root;
}

/**
 * Advance tiller-truck state.
 *  - frontSteerAngle: the DRIVER's front-axle steer angle (tractor).
 *  - rearSteerAngle: the TILLERMAN's independent rear-axle steer angle
 *    (trailer). Fully separate control input from frontSteerAngle -- that
 *    independence is the entire point of the apparatus.
 *  - articulationAngle: the yaw the trailer has swung relative to the
 *    tractor at the fifth wheel as the rig turns (a simple kinematic proxy;
 *    a full truck-and-trailer model is out of scope for this demo).
 *  - ladderAzimuth / ladderElevation: turntable + ladder pivot, radians.
 *  - speed: tractor drive-axle road speed, m/s.
 */
export function updateTillerFireTruck(group, dt, {
  speed = 0,
  frontSteerAngle = 0,
  rearSteerAngle = 0,
  articulationAngle = 0,
  ladderAzimuth = 0,
  ladderElevation = (8 * Math.PI) / 180,
  t = 0,
  lightsOn = true,
} = {}) {
  const { tractor, trailer, fifthWheel, fifthWheelHinge, steering } = group.userData;

  // Independent steer groups: steering one never touches the other's angle.
  const frontAngle = steering.steer('tractor-front', frontSteerAngle);
  const rearAngle = steering.steer('trailer-rear', rearSteerAngle);
  steerAxle(tractor.frontAxle, frontAngle);
  steerAxle(trailer.rearAxle, rearAngle); // independent of frontSteerAngle

  // Fifth-wheel hinge: setHingeAngle clamps, applyHingeJoint computes the
  // resulting world transform, the three-adapter writes it onto the Group.
  setHingeAngle(fifthWheelHinge, articulationAngle);
  applyTransformToObject3D(fifthWheel, applyHingeJoint(fifthWheelHinge));

  for (const a of [tractor.frontAxle, tractor.rearAxle, trailer.rearAxle]) rollAxle(a, speed * dt);

  trailer.turntable.rotation.y = ladderAzimuth;
  trailer.ladderPivot.rotation.z = ladderElevation;

  if (lightsOn) {
    setLightBarPhase(tractor.lightBar, t);
    setLightBarPhase(trailer.lightBar, t + 0.3); // offset so bars don't flash in lockstep
  } else {
    for (const bar of [tractor.lightBar, trailer.lightBar]) for (const m of bar.userData.lenses) m.material.emissiveIntensity = 0.02;
  }
}
