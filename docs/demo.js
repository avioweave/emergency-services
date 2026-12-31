// AvioWeave Emergency Services demo: orbit camera + one vehicle at a time,
// driven by generateVehicle/updateVehicle from the mirrored src/.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { generateVehicle, updateVehicle, setAmbulanceDoors } from './src/index.js';

const canvas = document.getElementById('scene');
const nogl = document.querySelector('.nogl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
} catch (e) {
  nogl.hidden = false;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2834);
scene.fog = new THREE.Fog(0x1b2834, 40, 140);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x2b3b44, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const grid = new THREE.GridHelper(400, 80, 0x3c5566, 0x2a3942);
scene.add(grid);

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x1c2a33, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(20, 30, 10);
scene.add(sun);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
camera.position.set(12, 7, 14);

let controls;
if (renderer) {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1, 0);
  controls.enableDamping = true;
}

let current = null; // { type, group, state }
const clock = { t: 0, paused: false };

function fieldsFor(type) {
  const isTiller = type === 'tiller_fire_truck';
  const isAmbulance = type === 'ambulance_type3';
  document.getElementById('grp-ladder').hidden = !isTiller;
  document.getElementById('grp-ambulance').hidden = !isAmbulance;
  document.getElementById('row-rearSteer').hidden = !isTiller;
  document.getElementById('rearSteer').closest('label').hidden = !isTiller;
  document.getElementById('articulation').closest('label').hidden = !isTiller;
  document.getElementById('tillerNote').hidden = !isTiller;
}

function rebuild() {
  if (current) scene.remove(current.group);
  const type = document.getElementById('type').value;
  const seed = parseInt(document.getElementById('seed').value, 10) || 0;
  const group = generateVehicle(type, { seed });
  group.position.y = 0;
  scene.add(group);
  current = { type, group };
  fieldsFor(type);
  describe();
}

function deg2rad(d) { return (d * Math.PI) / 180; }

function readState() {
  const speed = parseFloat(document.getElementById('speed').value);
  const frontSteerAngle = deg2rad(parseFloat(document.getElementById('frontSteer').value));
  const rearSteerAngle = deg2rad(parseFloat(document.getElementById('rearSteer').value));
  const articulationAngle = deg2rad(parseFloat(document.getElementById('articulation').value));
  const ladderElevation = deg2rad(parseFloat(document.getElementById('ladderElev').value));
  const ladderAzimuth = deg2rad(parseFloat(document.getElementById('ladderAz').value));
  const lightsOn = document.getElementById('lightsOn').checked;
  return { speed, steerAngle: frontSteerAngle, frontSteerAngle, rearSteerAngle, articulationAngle, ladderElevation, ladderAzimuth, lightsOn };
}

function describe() {
  const d = {
    type: current.type,
    boundingLength: Number(current.group.userData.boundingLength?.toFixed?.(2)),
    boundingWidth: Number(current.group.userData.boundingWidth?.toFixed?.(2)),
    userData: current.type === 'ambulance_type3' ? { chassisType: current.group.userData.chassisType } :
      current.type === 'tiller_fire_truck' ? { ladderLengthM: current.group.userData.ladderLengthM } :
      { scheme: current.group.userData.scheme, bodyStyle: current.group.userData.bodyStyle },
  };
  document.getElementById('specOut').textContent = JSON.stringify(d, null, 2);
}

for (const id of ['speedOut', 'frontSteerOut', 'rearSteerOut', 'articulationOut', 'ladderElevOut', 'ladderAzOut', 'doorsOut']) {
  const input = document.getElementById(id.replace('Out', ''));
  const out = document.getElementById(id);
  const sync = () => { out.textContent = input.value; };
  input.addEventListener('input', sync);
  sync();
}

document.getElementById('type').addEventListener('change', rebuild);
document.getElementById('seed').addEventListener('change', rebuild);
document.getElementById('randomize').addEventListener('click', () => {
  document.getElementById('seed').value = Math.floor(Math.random() * 10000);
  rebuild();
});
document.getElementById('doors').addEventListener('input', (e) => {
  if (current?.type === 'ambulance_type3') setAmbulanceDoors(current.group, parseFloat(e.target.value));
});

rebuild();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock.t += dt;
  if (current) updateVehicle(current.type, current.group, dt, { ...readState(), t: clock.t });
  controls?.update();
  resize();
  renderer?.render(scene, camera);
  const info = renderer?.info;
  document.getElementById('stats').textContent = info ? `draw calls ${info.render.calls}  triangles ${info.render.triangles}` : '';
}

function resize() {
  const view = document.getElementById('view');
  const w = view.clientWidth, h = view.clientHeight;
  if (!renderer) return;
  const size = new THREE.Vector2();
  renderer.getSize(size);
  if (size.x !== w || size.y !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

if (renderer) requestAnimationFrame(frame);

// Exposed for headless/E2E testing (see avioweave-buildings' browser-demo.mjs pattern).
window.__demo = { scene, camera, renderer, get current() { return current; }, rebuild, clock };
