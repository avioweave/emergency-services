// Type III ambulance: cutaway van cab + a boxier patient module mounted
// behind it (the real distinguishing feature of a Type III vs a Type I
// truck-chassis or Type II van-bodied unit), with rear and side entry doors
// and a roof light bar.
import * as THREE from 'three';
import { PAINT, paintMaterial } from './colors.js';
import { buildAxle, steerAxle, rollAxle } from './wheel.js';
import { buildLightBar, setLightBarPhase } from './lightbar.js';
import { makeRng, mixSeed } from './rng.js';

export function buildAmbulance({ seed = 1, chassisType = 'III' } = {}) {
  const rng = makeRng(mixSeed('ambulance', seed, chassisType));
  void rng; // reserved for future livery/unit-number variation

  const cabLength = 2.1;
  const moduleLength = chassisType === 'III' ? 4.3 : 4.0;
  const totalLength = cabLength + moduleLength;
  const width = 2.3;
  const cabHeight = 1.9;
  const moduleHeight = 2.5;
  const wheelbase = totalLength * 0.52;

  const group = new THREE.Group();
  group.name = 'ambulance';
  group.userData = { type: 'ambulance', chassisType, seed };

  // Cutaway cab (van front end).
  const cab = new THREE.Mesh(new THREE.BoxGeometry(cabLength, cabHeight, width * 0.92), paintMaterial(PAINT.ambulanceWhite, { metalness: 0.3, roughness: 0.4 }));
  cab.position.set(totalLength / 2 - cabLength / 2, cabHeight / 2 + 0.42, 0);
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, cabHeight * 0.45, width * 0.86), paintMaterial(PAINT.glass, { metalness: 0.2, roughness: 0.1 }));
  windshield.position.set(totalLength / 2 - cabLength + 0.04, cabHeight * 0.68 + 0.42, 0);
  group.add(windshield);

  // Box patient module, wider/taller than the cab (Type III sits directly on
  // the cutaway chassis rails rather than a separate van body shell).
  const box = new THREE.Mesh(new THREE.BoxGeometry(moduleLength, moduleHeight, width), paintMaterial(PAINT.ambulanceWhite, { metalness: 0.25, roughness: 0.5 }));
  box.position.set(totalLength / 2 - cabLength - moduleLength / 2, moduleHeight / 2 + 0.42, 0);
  group.add(box);

  // Red/orange striping band (reflective chevron placeholder).
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(moduleLength + 0.02, 0.3, width + 0.02), paintMaterial(PAINT.ambulanceRed, { metalness: 0.2, roughness: 0.5 }));
  stripe.position.set(box.position.x, moduleHeight * 0.42 + 0.42, 0);
  group.add(stripe);

  // Rear patient doors (swing doors, modeled as two hinged leaves).
  const doorLeaf = (sign) => {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, moduleHeight * 0.92, width / 2 - 0.02), paintMaterial(PAINT.ambulanceWhite, { metalness: 0.25, roughness: 0.5 }));
    const hinge = new THREE.Group();
    hinge.position.set(-totalLength / 2, moduleHeight / 2 + 0.42, sign * (width / 2 - 0.02));
    d.position.set(-0.03, 0, sign * (width / 4 - 0.01));
    hinge.add(d);
    hinge.userData.doorMesh = d;
    return hinge;
  };
  const rearDoorL = doorLeaf(1);
  const rearDoorR = doorLeaf(-1);
  group.add(rearDoorL, rearDoorR);

  // Side entry door (passenger side, single swing door behind the cab).
  const sideDoorHinge = new THREE.Group();
  sideDoorHinge.position.set(totalLength / 2 - cabLength - 0.3, moduleHeight / 2 + 0.42, -width / 2);
  const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, moduleHeight * 0.85, 0.05), paintMaterial(PAINT.ambulanceWhite, { metalness: 0.25, roughness: 0.5 }));
  sideDoor.position.set(0.55, 0, -0.02);
  sideDoorHinge.add(sideDoor);
  group.add(sideDoorHinge);

  const lightBar = buildLightBar('ems', { width: width * 0.8, length: 0.85, height: 0.14 });
  lightBar.position.set(totalLength / 2 - cabLength * 0.3, moduleHeight + 0.42 + 0.08, 0);
  group.add(lightBar);
  group.userData.lightBar = lightBar;
  group.userData.doors = { rearL: rearDoorL, rearR: rearDoorR, side: sideDoorHinge };

  const axles = [
    buildAxle({ x: wheelbase / 2, track: width - 0.3, radius: 0.42, width: 0.3, steerable: true }),
    buildAxle({ x: -wheelbase / 2, track: width - 0.3, radius: 0.42, width: 0.3, dual: chassisType !== 'II' }),
  ];
  for (const a of axles) { a.group.position.y = a.wheels[0].radius; group.add(a.group); }
  group.userData.axles = axles;

  group.userData.boundingLength = totalLength;
  group.userData.boundingWidth = width;

  return group;
}

/** openAmount in [0,1]: 0 = fully closed, 1 = fully open (~100deg swing). */
export function setAmbulanceDoors(group, openAmount = 0) {
  const { rearL, rearR, side } = group.userData.doors;
  const maxAngle = (100 * Math.PI) / 180;
  rearL.rotation.y = maxAngle * openAmount;
  rearR.rotation.y = -maxAngle * openAmount;
  side.rotation.y = -maxAngle * openAmount;
}

export function updateAmbulance(group, dt, { speed = 0, steerAngle = 0, t = 0, lightsOn = true } = {}) {
  const axles = group.userData.axles;
  steerAxle(axles[0], steerAngle);
  for (const a of axles) rollAxle(a, speed * dt);
  if (lightsOn) setLightBarPhase(group.userData.lightBar, t);
  else for (const m of group.userData.lightBar.userData.lenses) m.material.emissiveIntensity = 0.02;
}
