// AvioWeave Emergency Services: procedural three.js vehicles for police,
// fire/EMS. See README.md for the full family vision (facilities, dispatch
// audio); this module currently covers the vehicle fleet.
export const VERSION = '0.1.0';

export { buildPoliceCruiser, updatePoliceCruiser } from './police.js';
export { buildAmbulance, updateAmbulance, setAmbulanceDoors } from './ambulance.js';
export { buildTillerFireTruck, updateTillerFireTruck } from './firetruck.js';
export { generateVehicle, updateVehicle, VEHICLE_TYPES } from './mesh.js';
export { buildLightBar, setLightBarPhase } from './lightbar.js';
export { buildAxle, buildWheelAssembly, steerAxle, rollAxle } from './wheel.js';
export { PAINT, paintMaterial, clearMaterialCache } from './colors.js';
export { makeRng, mixSeed, hashString } from './rng.js';
