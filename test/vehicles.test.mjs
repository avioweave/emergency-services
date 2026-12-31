// Node test suite: structural correctness and determinism of every vehicle
// builder, with particular attention to the tiller truck's independently
// steered rear axle (the real accuracy detail this repo exists to model).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  VERSION, generateVehicle, updateVehicle, VEHICLE_TYPES,
  buildPoliceCruiser, updatePoliceCruiser,
  buildAmbulance, updateAmbulance, setAmbulanceDoors,
  buildTillerFireTruck, updateTillerFireTruck,
  buildLightBar, setLightBarPhase,
} from '../src/index.js';

function finiteCheck(group, label) {
  group.traverse((obj) => {
    if (!obj.position) return;
    for (const v of ['x', 'y', 'z']) assert.ok(Number.isFinite(obj.position[v]), `${label}: ${obj.name || obj.type} position.${v} finite`);
  });
}

test('version matches package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
  assert.equal(VERSION, pkg.version);
});

test('every declared vehicle type builds with finite geometry and non-empty groups', () => {
  for (const type of VEHICLE_TYPES) {
    const group = generateVehicle(type, { seed: 3 });
    assert.ok(group.children.length > 0, `${type} has children`);
    finiteCheck(group, type);
    assert.ok(group.userData.boundingLength > 0, `${type} has a bounding length`);
  }
  assert.equal(VEHICLE_TYPES.length, 4);
});

test('generateVehicle rejects an unknown type', () => {
  assert.throws(() => generateVehicle('monster_truck'));
});

test('police cruiser: deterministic by seed, varies across seeds, front axle only steers', () => {
  const a = buildPoliceCruiser({ seed: 11 });
  const b = buildPoliceCruiser({ seed: 11 });
  assert.equal(a.userData.scheme, b.userData.scheme);
  const schemesSeen = new Set();
  for (let s = 0; s < 20; s++) schemesSeen.add(buildPoliceCruiser({ seed: s }).userData.scheme);
  assert.ok(schemesSeen.size >= 2, 'different seeds produce different liveries');

  const car = buildPoliceCruiser({ seed: 1 });
  const [front, rear] = car.userData.axles;
  updatePoliceCruiser(car, 0, { steerAngle: 0.3 });
  assert.ok(Math.abs(front.wheels[0].steerGroup.rotation.y - 0.3) < 1e-9);
  assert.equal(rear.wheels[0].steerGroup.rotation.y, 0, 'rear axle on a cruiser never steers');
});

test('police cruiser light bar alternates banks over time (not just always-on)', () => {
  const car = buildPoliceCruiser({ seed: 1 });
  const lenses = car.userData.lightBar.userData.lenses;
  setLightBarPhase(car.userData.lightBar, 0, 6);
  const atT0 = lenses.map((m) => m.material.emissiveIntensity);
  setLightBarPhase(car.userData.lightBar, 1 / 6, 6); // one flash period later (bank flip)
  const atT1 = lenses.map((m) => m.material.emissiveIntensity);
  assert.notDeepEqual(atT0, atT1, 'lens intensities change between the two half-periods');
});

test('ambulance Type III: wider/taller patient module than the cutaway cab, doors articulate', () => {
  const amb = buildAmbulance({ chassisType: 'III' });
  assert.equal(amb.userData.chassisType, 'III');
  finiteCheck(amb, 'ambulance');

  setAmbulanceDoors(amb, 0);
  const closedAngle = amb.userData.doors.rearL.rotation.y;
  setAmbulanceDoors(amb, 1);
  const openAngle = amb.userData.doors.rearL.rotation.y;
  assert.notEqual(closedAngle, openAngle, 'rear door rotates when opened');
  assert.ok(Math.abs(openAngle) > Math.abs(closedAngle));
});

test('ambulance rolls wheels forward with speed and steers only the front axle', () => {
  const amb = buildAmbulance({ seed: 2 });
  const [front, rear] = amb.userData.axles;
  const before = front.wheels[0].spinGroup.rotation.x;
  updateAmbulance(amb, 1, { speed: 5, steerAngle: 0.1 });
  assert.notEqual(front.wheels[0].spinGroup.rotation.x, before, 'wheel rolled');
  assert.ok(Math.abs(front.wheels[0].steerGroup.rotation.y - 0.1) < 1e-9);
  assert.equal(rear.wheels[0].steerGroup.rotation.y, 0);
});

test('tiller fire truck: tractor front axle and trailer rear axle are DIFFERENT objects', () => {
  const rig = buildTillerFireTruck({ seed: 5, ladderLengthM: 30 });
  const frontAxle = rig.userData.tractor.frontAxle;
  const trailerRearAxle = rig.userData.trailer.rearAxle;
  assert.notEqual(frontAxle, trailerRearAxle);
  assert.notEqual(frontAxle.group, trailerRearAxle.group);
  assert.notEqual(frontAxle.wheels[0].steerGroup, trailerRearAxle.wheels[0].steerGroup);
});

test('tiller fire truck: tillerman rear-axle steering is fully independent of the front driver', () => {
  const rig = buildTillerFireTruck({ seed: 5 });
  updateTillerFireTruck(rig, 0, { frontSteerAngle: 0.35, rearSteerAngle: -0.5 });

  const frontSteer = rig.userData.tractor.frontAxle.wheels[0].steerGroup.rotation.y;
  const tillerSteer = rig.userData.trailer.rearAxle.wheels[0].steerGroup.rotation.y;
  assert.ok(Math.abs(frontSteer - 0.35) < 1e-9, 'front (driver) axle took the front angle');
  assert.ok(Math.abs(tillerSteer - -0.5) < 1e-9, 'trailer (tillerman) axle took its OWN different angle');
  assert.notEqual(frontSteer, tillerSteer, 'the two steering inputs do not collapse to the same value');

  // Changing only the front angle must never move the tiller axle, and vice versa.
  updateTillerFireTruck(rig, 0, { frontSteerAngle: 0.9, rearSteerAngle: -0.5 });
  assert.ok(Math.abs(rig.userData.trailer.rearAxle.wheels[0].steerGroup.rotation.y - -0.5) < 1e-9, 'tiller axle unaffected by a front-angle-only change');

  // And the tractor's own rear (drive) axle never steers at all, tiller-style or otherwise.
  assert.equal(rig.userData.tractor.rearAxle.wheels[0].steerGroup.rotation.y, 0);
});

test('tiller fire truck: trailer is a separate pivoting body (fifth wheel), not rigidly fixed', () => {
  const rig = buildTillerFireTruck({ seed: 1 });
  const fifthWheel = rig.userData.fifthWheel;
  assert.ok(fifthWheel.children.includes(rig.userData.trailer.group), 'trailer hangs off the fifth wheel');
  updateTillerFireTruck(rig, 0, { articulationAngle: 0.4 });
  assert.ok(Math.abs(fifthWheel.rotation.y - 0.4) < 1e-9);
  // Articulating the trailer must not touch the tractor's own transform.
  assert.equal(rig.userData.tractor.group.rotation.y, 0);
});

test('tiller fire truck: aerial ladder raises on its own pivot without moving the chassis', () => {
  const rig = buildTillerFireTruck({ seed: 1, ladderLengthM: 30 });
  updateTillerFireTruck(rig, 0, { ladderElevation: 0, ladderAzimuth: 0 });
  const stowed = rig.userData.trailer.ladderPivot.rotation.z;
  updateTillerFireTruck(rig, 0, { ladderElevation: Math.PI / 2, ladderAzimuth: Math.PI / 4 });
  assert.notEqual(rig.userData.trailer.ladderPivot.rotation.z, stowed);
  assert.ok(Math.abs(rig.userData.trailer.turntable.rotation.y - Math.PI / 4) < 1e-9);
  finiteCheck(rig, 'tiller after ladder motion');
});

test('tiller fire truck is longer than a cruiser or an ambulance (reflects the real apparatus scale)', () => {
  const rig = buildTillerFireTruck({ seed: 1 });
  const cruiser = buildPoliceCruiser({ seed: 1 });
  const amb = buildAmbulance({ seed: 1 });
  assert.ok(rig.userData.boundingLength > cruiser.userData.boundingLength * 2);
  assert.ok(rig.userData.boundingLength > amb.userData.boundingLength);
});

test('tiller fire truck light bars offset-flash and can be switched off', () => {
  const rig = buildTillerFireTruck({ seed: 1 });
  updateTillerFireTruck(rig, 0, { t: 0, lightsOn: true });
  const anyLit = rig.userData.tractor.lightBar.userData.lenses.some((m) => m.material.emissiveIntensity > 1);
  assert.ok(anyLit);
  updateTillerFireTruck(rig, 0, { lightsOn: false });
  for (const bar of [rig.userData.tractor.lightBar, rig.userData.trailer.lightBar]) {
    for (const m of bar.userData.lenses) assert.ok(m.material.emissiveIntensity < 0.1);
  }
});

test('light bar type presets use the expected color pairs', () => {
  const police = buildLightBar('police');
  const banks = new Set(police.userData.lenses.map((m) => m.userData.baseColor));
  assert.equal(banks.size, 2);
});
