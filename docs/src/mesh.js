// Dispatch helpers: build/update any vehicle by a type string, for callers
// (demo, sim) that don't want to import each builder individually.
import { buildPoliceCruiser, updatePoliceCruiser } from './police.js';
import { buildAmbulance, updateAmbulance } from './ambulance.js';
import { buildTillerFireTruck, updateTillerFireTruck } from './firetruck.js';

export const VEHICLE_TYPES = ['police_cruiser', 'police_suv', 'ambulance_type3', 'tiller_fire_truck'];

export function generateVehicle(type, opts = {}) {
  switch (type) {
    case 'police_cruiser': return buildPoliceCruiser({ ...opts, bodyStyle: 'sedan' });
    case 'police_suv': return buildPoliceCruiser({ ...opts, bodyStyle: 'suv' });
    case 'ambulance_type3': return buildAmbulance({ ...opts, chassisType: 'III' });
    case 'tiller_fire_truck': return buildTillerFireTruck(opts);
    default: throw new Error(`unknown vehicle type: ${type}`);
  }
}

export function updateVehicle(type, group, dt, state = {}) {
  switch (type) {
    case 'police_cruiser':
    case 'police_suv': return updatePoliceCruiser(group, dt, state);
    case 'ambulance_type3': return updateAmbulance(group, dt, state);
    case 'tiller_fire_truck': return updateTillerFireTruck(group, dt, state);
    default: throw new Error(`unknown vehicle type: ${type}`);
  }
}
