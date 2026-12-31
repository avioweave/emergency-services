// Shared paint/trim colors and material helpers for every vehicle builder.
import * as THREE from 'three';

export const PAINT = {
  fireRed: 0xb3101c,
  fireRedDark: 0x7a0a12,
  whiteTrim: 0xf2f2f0,
  chrome: 0xd9dde0,
  blackTrim: 0x16181a,
  policeBlack: 0x14161a,
  policeWhite: 0xeef0f1,
  ambulanceWhite: 0xf5f6f4,
  ambulanceRed: 0xc21f2a,
  glass: 0x18242b,
  amberLens: 0xffb020,
  redLens: 0xff2a2a,
  blueLens: 0x2a5bff,
  tireBlack: 0x0c0c0d,
  reflective: 0xffe98a,
};

const cache = new Map();

/** A shared MeshStandardMaterial per (color, metalness, roughness, emissive) combo so vehicles instance cheaply. */
export function paintMaterial(color, { metalness = 0.4, roughness = 0.45, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  const key = `${color}|${metalness}|${roughness}|${emissive}|${emissiveIntensity}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity });
    cache.set(key, m);
  }
  return m;
}

export function clearMaterialCache() { cache.clear(); }
