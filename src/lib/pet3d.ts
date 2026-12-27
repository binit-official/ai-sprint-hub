import * as THREE from "three";
import { PET_ROOMS_MAP, PET_SPECIES_MAP } from "./pets";
import type { PetAccessoryId, PetRoomId, PetSpeciesId } from "../types";

export type PetAnimAction = "idle" | "happy" | "eat" | "sleep" | "study" | "walk" | "sit" | "dangle";

export interface PetRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
  eyelids: THREE.Mesh[];
  laptopGroup?: THREE.Group;
  shadowMesh: THREE.Mesh;
  species: PetSpeciesId;
  baseY: number;
  phaseOffset: number;
  blinkTimer: number;
  isBlinking: boolean;
  action: PetAnimAction;
  actionTimer: number;
  targetLookX: number;
  targetLookY: number;
  hoverHeight: number;
}

function stdMat(color: number, roughness = 0.65, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

function createEyePair(
  xSpread: number,
  y: number,
  z: number,
  radius: number,
  eyeColor = 0x161922,
  irisGlow = false
): { group: THREE.Group; eyelids: THREE.Mesh[] } {
  const g = new THREE.Group();
  const eyelids: THREE.Mesh[] = [];
  const eyeMat = irisGlow
    ? stdMat(eyeColor, 0.2, 0.1, eyeColor, 1.4)
    : new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.15, metalness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidMat = stdMat(0x2a2326, 0.8);

  for (const side of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 12), eyeMat);
    e.position.set(side * xSpread, y, z);
    g.add(e);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.34, 8, 8), glintMat);
    glint.position.set(side * xSpread + radius * 0.26, y + radius * 0.3, z + radius * 0.78);
    g.add(glint);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.1, radius * 0.25, radius * 1.6), lidMat);
    lid.position.set(side * xSpread, y + radius * 0.02, z + radius * 0.25);
    lid.scale.set(1, 0.001, 1);
    lid.visible = false;
    g.add(lid);
    eyelids.push(lid);
  }
  return { group: g, eyelids };
}

function attachAccessories(headGroup: THREE.Group, bodyGroup: THREE.Group, accessories: PetAccessoryId[], headRadius = 0.42) {
  if (accessories.includes("shades")) {
    const shades = new THREE.Group();
    const frameMat = stdMat(0x0b0f19, 0.2, 0.7);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.1,
      metalness: 0.9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25
    });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(headRadius * 0.56, headRadius * 0.34, 0.06), lensMat);
      lens.position.set(side * headRadius * 0.38, headRadius * 0.12, headRadius * 0.98);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(headRadius * 0.64, headRadius * 0.42, 0.045), frameMat);
      frame.position.copy(lens.position);
      frame.position.z -= 0.015;
      shades.add(frame, lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(headRadius * 0.24, 0.05, 0.05), frameMat);
    bridge.position.set(0, headRadius * 0.16, headRadius * 0.98);
    shades.add(bridge);
    headGroup.add(shades);
  }

  if (accessories.includes("headphones")) {
    const hp = new THREE.Group();
    const bandMat = stdMat(0x1e293b, 0.35, 0.6);
    const cupMat = stdMat(0x334155, 0.3, 0.5);
    const ringMat = stdMat(0x22d3ee, 0.2, 0.2, 0x22d3ee, 1.3);
    const band = new THREE.Mesh(new THREE.TorusGeometry(headRadius * 1.06, 0.055, 10, 24, Math.PI), bandMat);
    band.position.set(0, headRadius * 0.18, 0);
    hp.add(band);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(headRadius * 0.28, headRadius * 0.28, 0.14, 16), cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * headRadius * 1.08, headRadius * 0.14, 0);
      hp.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(headRadius * 0.2, 0.025, 8, 16), ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * (headRadius * 1.08 + side * 0.075), headRadius * 0.14, 0);
      hp.add(ring);
    }
    headGroup.add(hp);
  }

  if (accessories.includes("gradcap")) {
    const cap = new THREE.Group();
    const blackMat = stdMat(0x111827, 0.7, 0.1);
    const goldMat = stdMat(0xfbbf24, 0.25, 0.85, 0xf59e0b, 0.15);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(headRadius * 0.55, headRadius * 0.6, 0.16, 16), blackMat);
    base.position.set(0, headRadius * 0.85, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(headRadius * 1.55, 0.05, headRadius * 1.55), blackMat);
    top.position.set(0, headRadius * 0.96, 0);
    top.rotation.y = Math.PI / 4;
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), goldMat);
    btn.position.set(0, headRadius * 1.0, 0);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.26, 8), goldMat);
    tassel.position.set(headRadius * 0.52, headRadius * 0.82, headRadius * 0.35);
    cap.add(base, top, btn, tassel);
    headGroup.add(cap);
  }

  if (accessories.includes("crown")) {
    const crown = new THREE.Group();
    const goldMat = stdMat(0xfbbf24, 0.22, 0.9, 0xd97706, 0.2);
    const gemMat = stdMat(0xf43f5e, 0.1, 0.2, 0xf43f5e, 0.8);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(headRadius * 0.54, headRadius * 0.46, 0.22, 16), goldMat);
    band.position.set(0, headRadius * 0.96, 0);
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), goldMat);
      spike.position.set(Math.sin(a) * headRadius * 0.44, headRadius * 1.14, Math.cos(a) * headRadius * 0.44);
      crown.add(spike);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), gemMat);
      gem.position.set(Math.sin(a) * headRadius * 0.52, headRadius * 0.95, Math.cos(a) * headRadius * 0.52);
      crown.add(gem);
    }
    headGroup.add(crown);
  }

  if (accessories.includes("goldchain")) {
    const chainMat = stdMat(0xfacc15, 0.18, 0.92, 0xca8a04, 0.15);
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 20), chainMat);
    chain.rotation.x = Math.PI / 2.25;
    chain.position.set(0, 0.62, 0.06);
    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), stdMat(0x38bdf8, 0.15, 0.3, 0x0ea5e9, 0.6));
    pendant.position.set(0, 0.52, 0.38);
    bodyGroup.add(chain, pendant);
  }
}

function buildMiniLaptop(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = stdMat(0x475569, 0.35, 0.7);
  const screenMat = stdMat(0x38bdf8, 0.1, 0.1, 0x38bdf8, 1.1);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.36), bodyMat);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.04), bodyMat);
  lid.position.set(0, 0.16, 0.16);
  lid.rotation.x = -0.25;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), screenMat);
  screen.position.set(0, 0.16, 0.135);
  screen.rotation.x = -0.25;
  screen.rotation.y = Math.PI;
  g.add(base, lid, screen);
  g.position.set(0, 0.35, 0.78);
  return g;
}

export function createPetRig(
  species: PetSpeciesId,
  accessories: PetAccessoryId[] = [],
  phaseOffset = 0
): PetRig {
  const def = PET_SPECIES_MAP[species];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const tailGroup = new THREE.Group();
  root.add(bodyGroup);

  const primary = stdMat(def.bodyColor, 0.62, 0.04);
  const secondary = stdMat(def.secondaryColor, 0.68, 0.04);
  const belly = stdMat(def.bellyColor, 0.72, 0.02);
  const pinkMat = stdMat(0xf4a9b8, 0.65, 0.02);
  const darkMat = stdMat(0x1e2028, 0.4, 0.1);

  let eyelids: THREE.Mesh[] = [];
  let leftWing: THREE.Group | undefined;
  let rightWing: THREE.Group | undefined;
  let leftArm: THREE.Group | undefined;
  let rightArm: THREE.Group | undefined;
  let headRadius = 0.4;
  let hoverHeight = 0;

  if (species === "squirrel") {
    // Chubby upright squirrel body
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), primary);
    torso.scale.set(0.95, 1.12, 0.9);
    torso.position.set(0, 0.48, 0);
    bodyGroup.add(torso);

    const creamBelly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), belly);
    creamBelly.scale.set(0.88, 1.0, 0.65);
    creamBelly.position.set(0, 0.45, 0.2);
    bodyGroup.add(creamBelly);

    // Paws holding a tiny acorn!
    const acornNut = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), stdMat(0xa16207, 0.6));
    acornNut.scale.set(1, 1.2, 1);
    acornNut.position.set(0, 0.48, 0.44);
    const acornCap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), secondary);
    acornCap.position.set(0, 0.52, 0.44);
    bodyGroup.add(acornNut, acornCap);

    // Feet
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), secondary);
      foot.scale.set(0.9, 0.55, 1.35);
      foot.position.set(side * 0.2, 0.08, 0.16);
      bodyGroup.add(foot);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), primary);
      paw.position.set(side * 0.13, 0.52, 0.36);
      bodyGroup.add(paw);
    }

    // Head
    headGroup.position.set(0, 0.96, 0.08);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), primary);
    head.scale.set(1.06, 0.96, 1.0);
    headGroup.add(head);
    const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), belly);
    cheeks.scale.set(1.25, 0.62, 0.72);
    cheeks.position.set(0, -0.08, 0.2);
    headGroup.add(cheeks);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), darkMat);
    nose.position.set(0, -0.02, 0.37);
    headGroup.add(nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 10), primary);
      ear.position.set(side * 0.22, 0.35, -0.02);
      ear.rotation.z = side * -0.18;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), secondary);
      tuft.position.set(side * 0.25, 0.48, -0.02);
      headGroup.add(ear, tuft);
    }
    const eyes = createEyePair(0.15, 0.07, 0.31, 0.07);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.38;

    // Big fluffy curved S-tail
    tailGroup.position.set(0, 0.26, -0.32);
    const puffs = [
      { y: 0.15, z: -0.18, r: 0.22 },
      { y: 0.42, z: -0.34, r: 0.28 },
      { y: 0.76, z: -0.36, r: 0.3 },
      { y: 1.05, z: -0.22, r: 0.24 },
      { y: 1.18, z: -0.06, r: 0.16 }
    ];
    puffs.forEach((pf, idx) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(pf.r, 14, 12), idx % 2 === 0 ? primary : secondary);
      m.position.set(0, pf.y, pf.z);
      tailGroup.add(m);
    });
    bodyGroup.add(headGroup, tailGroup);
  } else if (species === "mouse") {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), primary);
    torso.scale.set(0.95, 0.88, 1.15);
    torso.position.set(0, 0.36, 0);
    bodyGroup.add(torso);
    const bel = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), belly);
    bel.scale.set(0.9, 0.7, 0.9);
    bel.position.set(0, 0.28, 0.16);
    bodyGroup.add(bel);
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), pinkMat);
      foot.scale.set(0.9, 0.5, 1.4);
      foot.position.set(side * 0.18, 0.06, 0.18);
      bodyGroup.add(foot);
    }

    headGroup.position.set(0, 0.62, 0.26);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), primary);
    head.scale.set(1.0, 0.92, 1.16);
    headGroup.add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 12), primary);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.36);
    headGroup.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), pinkMat);
    nose.position.set(0, -0.03, 0.49);
    headGroup.add(nose);

    // Oversized cute round mouse ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 18), primary);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(side * 0.27, 0.26, -0.02);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16), pinkMat);
      inner.rotation.x = Math.PI / 2;
      inner.position.set(side * 0.27, 0.26, -0.01);
      headGroup.add(ear, inner);
    }
    const eyes = createEyePair(0.13, 0.06, 0.28, 0.062);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.33;

    // Slender pink tail
    tailGroup.position.set(0, 0.22, -0.36);
    const tailCurve = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 8, 22, Math.PI * 1.15), pinkMat);
    tailCurve.rotation.y = Math.PI / 2;
    tailCurve.rotation.x = -0.3;
    tailCurve.position.set(0, 0.18, -0.25);
    tailGroup.add(tailCurve);
    bodyGroup.add(headGroup, tailGroup);
  } else if (species === "cat") {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.45, 10, 18), primary);
    torso.rotation.x = Math.PI / 2.2;
    torso.position.set(0, 0.44, -0.02);
    bodyGroup.add(torso);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), belly);
    chest.position.set(0, 0.42, 0.25);
    bodyGroup.add(chest);
    for (const [sx, sz] of [[-0.17, 0.24], [0.17, 0.24], [-0.18, -0.22], [0.18, -0.22]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 10), primary);
      leg.position.set(sx, 0.17, sz);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), belly);
      paw.scale.set(1, 0.65, 1.2);
      paw.position.set(sx, 0.05, sz + 0.03);
      bodyGroup.add(leg, paw);
    }

    headGroup.position.set(0, 0.86, 0.28);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16), primary);
    head.scale.set(1.1, 0.94, 0.96);
    headGroup.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), belly);
    muzzle.scale.set(1.2, 0.72, 0.7);
    muzzle.position.set(0, -0.1, 0.3);
    headGroup.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), pinkMat);
    nose.position.set(0, -0.04, 0.41);
    headGroup.add(nose);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), primary);
      ear.position.set(side * 0.24, 0.34, 0);
      ear.rotation.z = side * -0.16;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 4), pinkMat);
      inner.position.set(side * 0.23, 0.31, 0.05);
      inner.rotation.z = side * -0.16;
      headGroup.add(ear, inner);
    }
    const eyes = createEyePair(0.15, 0.05, 0.32, 0.072, 0x10b981, true);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.39;

    tailGroup.position.set(0, 0.42, -0.38);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.72, 10), secondary);
    tail.position.set(0, 0.3, -0.14);
    tail.rotation.x = -0.38;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), belly);
    tip.position.set(0, 0.63, -0.27);
    tailGroup.add(tail, tip);
    bodyGroup.add(headGroup, tailGroup);
  } else if (species === "dog") {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.46, 10, 18), primary);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.46, 0);
    bodyGroup.add(torso);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), belly);
    chest.position.set(0, 0.44, 0.26);
    bodyGroup.add(chest);
    // Red collar + gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 18), stdMat(0xe11d48, 0.4));
    collar.rotation.x = Math.PI / 2.3;
    collar.position.set(0, 0.64, 0.22);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), stdMat(0xfbbf24, 0.2, 0.9));
    bell.position.set(0, 0.56, 0.48);
    bodyGroup.add(collar, bell);

    for (const [sx, sz] of [[-0.18, 0.24], [0.18, 0.24], [-0.18, -0.24], [0.18, -0.24]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.34, 10), primary);
      leg.position.set(sx, 0.18, sz);
      bodyGroup.add(leg);
    }

    headGroup.position.set(0, 0.88, 0.3);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 20, 16), primary);
    head.scale.set(1.08, 0.96, 1.0);
    headGroup.add(head);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), belly);
    snout.scale.set(1.05, 0.82, 0.95);
    snout.position.set(0, -0.09, 0.32);
    headGroup.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), darkMat);
    nose.position.set(0, -0.02, 0.5);
    headGroup.add(nose);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6), primary);
      ear.position.set(side * 0.25, 0.36, 0.0);
      ear.rotation.z = side * -0.24;
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), belly);
      brow.position.set(side * 0.15, 0.19, 0.34);
      headGroup.add(ear, brow);
    }
    const eyes = createEyePair(0.16, 0.06, 0.34, 0.068);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.41;

    // Fluffy curled Shiba donut tail
    tailGroup.position.set(0, 0.58, -0.34);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.085, 10, 18, Math.PI * 1.45), primary);
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.14, -0.08);
    tailGroup.add(tail);
    bodyGroup.add(headGroup, tailGroup);
  } else if (species === "owl") {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.45, 22, 18), primary);
    torso.scale.set(0.95, 1.16, 0.92);
    torso.position.set(0, 0.58, 0);
    bodyGroup.add(torso);
    const bel = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 14), belly);
    bel.scale.set(0.9, 1.0, 0.55);
    bel.position.set(0, 0.54, 0.28);
    bodyGroup.add(bel);

    // Orange feet
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), stdMat(0xf59e0b, 0.5));
      foot.scale.set(1.1, 0.45, 1.3);
      foot.position.set(side * 0.18, 0.06, 0.12);
      bodyGroup.add(foot);
    }

    // Articulated flapping wings
    leftWing = new THREE.Group();
    leftWing.position.set(-0.4, 0.68, 0);
    const lwMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), secondary);
    lwMesh.scale.set(0.4, 1.35, 0.85);
    lwMesh.position.set(-0.08, -0.15, -0.04);
    leftWing.add(lwMesh);
    rightWing = new THREE.Group();
    rightWing.position.set(0.4, 0.68, 0);
    const rwMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), secondary);
    rwMesh.scale.set(0.4, 1.35, 0.85);
    rwMesh.position.set(0.08, -0.15, -0.04);
    rightWing.add(rwMesh);
    bodyGroup.add(leftWing, rightWing);

    headGroup.position.set(0, 1.06, 0.04);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 20, 16), primary);
    head.scale.set(1.12, 0.9, 0.98);
    headGroup.add(head);
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 12), belly);
    disc.scale.set(1.15, 0.88, 0.45);
    disc.position.set(0, 0.0, 0.28);
    headGroup.add(disc);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), stdMat(0xf59e0b, 0.4));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.06, 0.42);
    headGroup.add(beak);
    for (const side of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), secondary);
      tuft.position.set(side * 0.28, 0.34, 0);
      tuft.rotation.z = side * -0.45;
      headGroup.add(tuft);
    }
    const eyes = createEyePair(0.16, 0.05, 0.36, 0.085, 0xfbbf24, true);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.42;

    tailGroup.position.set(0, 0.3, -0.36);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 6), secondary);
    tail.rotation.x = -Math.PI * 0.7;
    tailGroup.add(tail);
    bodyGroup.add(headGroup, tailGroup);
  } else if (species === "fox") {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.48, 10, 18), primary);
    torso.rotation.x = Math.PI / 2.1;
    torso.position.set(0, 0.46, 0);
    bodyGroup.add(torso);
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), belly);
    ruff.scale.set(1.0, 0.88, 0.82);
    ruff.position.set(0, 0.52, 0.26);
    bodyGroup.add(ruff);
    for (const [sx, sz] of [[-0.16, 0.24], [0.16, 0.24], [-0.16, -0.22], [0.16, -0.22]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.38, 10), secondary);
      leg.position.set(sx, 0.19, sz);
      bodyGroup.add(leg);
    }

    headGroup.position.set(0, 0.88, 0.3);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), primary);
    head.scale.set(1.18, 0.88, 1.0);
    headGroup.add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 10), belly);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.07, 0.38);
    headGroup.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), darkMat);
    nose.position.set(0, -0.04, 0.56);
    headGroup.add(nose);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), primary);
      ear.position.set(side * 0.25, 0.36, -0.02);
      ear.rotation.z = side * -0.18;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), secondary);
      tip.position.set(side * 0.28, 0.5, -0.02);
      tip.rotation.z = side * -0.18;
      headGroup.add(ear, tip);
    }
    const eyes = createEyePair(0.15, 0.05, 0.31, 0.065, 0xfb7185, true);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.39;

    // 3 glowing Kitsune spirit tails!
    tailGroup.position.set(0, 0.45, -0.35);
    for (const angle of [-0.45, 0, 0.45]) {
      const t = new THREE.Group();
      t.rotation.y = angle;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 10), primary);
      cone.rotation.x = -Math.PI * 0.32;
      cone.position.set(0, 0.3, -0.32);
      const glowTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), stdMat(0xfff7ed, 0.2, 0.1, 0xfb923c, 0.7));
      glowTip.position.set(0, 0.52, -0.68);
      t.add(cone, glowTip);
      tailGroup.add(t);
    }
    bodyGroup.add(headGroup, tailGroup);
  } else if (species === "bot") {
    hoverHeight = 0.26;
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.22, 10, 20), primary);
    hull.position.set(0, 0.55, 0);
    bodyGroup.add(hull);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), stdMat(0x22d3ee, 0.1, 0.2, 0x22d3ee, 1.5));
    core.position.set(0, 0.58, 0.3);
    bodyGroup.add(core);
    const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 20), stdMat(0x22d3ee, 0.2, 0.3, 0x06b6d4, 1.6));
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.set(0, 0.18, 0);
    bodyGroup.add(hoverRing);

    leftArm = new THREE.Group();
    leftArm.position.set(-0.39, 0.62, 0);
    const la = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 8, 12), secondary);
    la.position.set(-0.04, -0.1, 0.04);
    leftArm.add(la);
    rightArm = new THREE.Group();
    rightArm.position.set(0.39, 0.62, 0);
    const ra = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 8, 12), secondary);
    ra.position.set(0.04, -0.1, 0.04);
    rightArm.add(ra);
    bodyGroup.add(leftArm, rightArm);

    headGroup.position.set(0, 1.05, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.54), primary);
    headGroup.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.32, 0.08), stdMat(0x0b1220, 0.1, 0.8));
    visor.position.set(0, 0.0, 0.25);
    headGroup.add(visor);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), secondary);
    antenna.position.set(0, 0.38, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), stdMat(0x22d3ee, 0.1, 0.1, 0x22d3ee, 1.7));
    orb.position.set(0, 0.52, 0);
    headGroup.add(antenna, orb);
    const eyes = createEyePair(0.15, 0.0, 0.3, 0.07, 0x22d3ee, true);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.4;
    bodyGroup.add(headGroup, tailGroup);
  } else {
    // GPU DRAGON (Legendary!)
    hoverHeight = 0.14;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), primary);
    torso.scale.set(0.96, 1.1, 1.12);
    torso.position.set(0, 0.52, 0);
    bodyGroup.add(torso);
    const bel = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), belly);
    bel.scale.set(0.86, 0.96, 0.72);
    bel.position.set(0, 0.48, 0.25);
    bodyGroup.add(bel);
    for (const [sx, sz] of [[-0.22, 0.24], [0.22, 0.24], [-0.22, -0.2], [0.22, -0.2]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.34, 10), secondary);
      leg.position.set(sx, 0.16, sz);
      bodyGroup.add(leg);
    }
    // Glowing GPU dorsal spines
    for (let i = 0; i < 4; i++) {
      const spine = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.22, 6),
        stdMat(0x34d399, 0.15, 0.2, 0x10b981, 1.2)
      );
      spine.position.set(0, 0.88 - i * 0.12, -0.18 - i * 0.15);
      spine.rotation.x = -0.55;
      bodyGroup.add(spine);
    }

    // Articulated dragon wings
    leftWing = new THREE.Group();
    leftWing.position.set(-0.34, 0.76, -0.08);
    const lwShape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.05), secondary);
    lwShape.position.set(-0.38, 0.14, -0.06);
    lwShape.rotation.z = 0.25;
    leftWing.add(lwShape);
    rightWing = new THREE.Group();
    rightWing.position.set(0.34, 0.76, -0.08);
    const rwShape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.05), secondary);
    rwShape.position.set(0.38, 0.14, -0.06);
    rwShape.rotation.z = -0.25;
    rightWing.add(rwShape);
    bodyGroup.add(leftWing, rightWing);

    headGroup.position.set(0, 1.05, 0.22);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), primary);
    head.scale.set(1.04, 0.94, 1.15);
    headGroup.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.34), primary);
    snout.position.set(0, -0.06, 0.36);
    headGroup.add(snout);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.4, 8), stdMat(0xfbbf24, 0.25, 0.8));
      horn.position.set(side * 0.24, 0.36, -0.1);
      horn.rotation.x = -0.4;
      horn.rotation.z = side * -0.22;
      headGroup.add(horn);
    }
    const eyes = createEyePair(0.16, 0.08, 0.35, 0.075, 0x34d399, true);
    headGroup.add(eyes.group);
    eyelids = eyes.eyelids;
    headRadius = 0.42;

    tailGroup.position.set(0, 0.34, -0.42);
    const tailSeg = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 10), primary);
    tailSeg.rotation.x = -Math.PI * 0.46;
    tailSeg.position.set(0, 0.12, -0.42);
    const spade = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), stdMat(0x22d3ee, 0.15, 0.3, 0x10b981, 1.2));
    spade.position.set(0, 0.2, -0.92);
    tailGroup.add(tailSeg, spade);
    bodyGroup.add(headGroup, tailGroup);
  }

  attachAccessories(headGroup, bodyGroup, accessories, headRadius);

  const laptopGroup = buildMiniLaptop();
  laptopGroup.visible = false;
  root.add(laptopGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.32,
    depthWrite: false
  });
  const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(0.56, 24), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.01;
  root.add(shadowMesh);

  return {
    root,
    bodyGroup,
    headGroup,
    tailGroup,
    leftWing,
    rightWing,
    leftArm,
    rightArm,
    eyelids,
    laptopGroup,
    shadowMesh,
    species,
    baseY: hoverHeight,
    phaseOffset,
    blinkTimer: 2 + Math.random() * 2.5,
    isBlinking: false,
    action: "idle",
    actionTimer: 0,
    targetLookX: 0,
    targetLookY: 0,
    hoverHeight
  };
}

export function updatePetRig(rig: PetRig, dt: number, elapsed: number) {
  const t = elapsed + rig.phaseOffset;

  // Countdown temporary action
  if (rig.actionTimer > 0) {
    rig.actionTimer -= dt;
    if (rig.actionTimer <= 0) {
      rig.action = rig.laptopGroup?.visible ? "study" : "idle";
    }
  }

  // Eyelid blinking
  rig.blinkTimer -= dt;
  if (!rig.isBlinking && rig.blinkTimer <= 0) {
    rig.isBlinking = true;
    rig.blinkTimer = 0.12;
    rig.eyelids.forEach((l) => { l.visible = true; l.scale.y = 1; });
  } else if (rig.isBlinking && rig.blinkTimer <= 0) {
    rig.isBlinking = false;
    rig.blinkTimer = 2.6 + Math.random() * 2.8;
    rig.eyelids.forEach((l) => { l.visible = false; l.scale.y = 0.001; });
  }

  if (rig.action === "sleep") {
    rig.bodyGroup.position.y = rig.baseY - 0.16 + Math.sin(t * 1.4) * 0.025;
    rig.bodyGroup.scale.set(1.04, 0.88 + Math.sin(t * 1.4) * 0.025, 1.04);
    rig.bodyGroup.rotation.z = 0;
    rig.headGroup.rotation.x = 0.25;
    rig.headGroup.rotation.y = Math.sin(t * 0.5) * 0.08;
    rig.eyelids.forEach((l) => { l.visible = true; l.scale.y = 1; });
    rig.shadowMesh.scale.setScalar(1.08);
    return;
  }

  let yOff = Math.sin(t * 2.4) * 0.04;
  let rotY = 0;
  let rotZ = 0;
  let breath = 1 + Math.sin(t * 2.6) * 0.025;

  if (rig.action === "walk") {
    yOff = Math.abs(Math.sin(t * 11)) * 0.18;
    rotZ = Math.sin(t * 11) * 0.12;
    breath = 1 + Math.abs(Math.sin(t * 11)) * 0.04;
    rig.headGroup.rotation.x = 0.1;
  } else if (rig.action === "sit") {
    yOff = -0.06 + Math.sin(t * 1.8) * 0.02;
    breath = 1 + Math.sin(t * 2.0) * 0.025;
    rig.bodyGroup.scale.set(1.03, 0.94, 1.03);
  } else if (rig.action === "dangle") {
    yOff = Math.sin(t * 14) * 0.05;
    rotZ = Math.sin(t * 16) * 0.24;
    rotY = Math.sin(t * 10) * 0.18;
  } else if (rig.action === "happy") {
    const hop = Math.abs(Math.sin(t * 10));
    yOff = hop * 0.55;
    rotY = Math.sin(t * 8) * 0.35;
    breath = 1 + hop * 0.06;
  } else if (rig.action === "eat") {
    yOff = Math.abs(Math.sin(t * 12)) * 0.12;
    rig.headGroup.rotation.x = Math.sin(t * 14) * 0.22 + 0.18;
  } else if (rig.action === "study") {
    yOff = Math.sin(t * 1.8) * 0.03;
    rig.headGroup.rotation.x = Math.sin(t * 2.2) * 0.08 + 0.16;
  }

  if (rig.species === "bot" || rig.species === "dragon") {
    yOff += Math.sin(t * 2.8) * (rig.action === "walk" ? 0.14 : 0.08);
  }

  rig.bodyGroup.position.y = rig.baseY + yOff;
  rig.bodyGroup.rotation.y = THREE.MathUtils.lerp(rig.bodyGroup.rotation.y, rotY, Math.min(1, dt * 8));
  rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, rotZ, Math.min(1, dt * 10));
  if (rig.action !== "sit") rig.bodyGroup.scale.set(1, breath, 1);

  // Smooth cursor head tracking
  if (rig.action !== "eat" && rig.action !== "study" && rig.action !== "walk") {
    const tx = THREE.MathUtils.clamp(rig.targetLookX, -0.55, 0.55);
    const ty = THREE.MathUtils.clamp(rig.targetLookY, -0.3, 0.35);
    rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, tx, Math.min(1, dt * 6));
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, -ty * 0.6, Math.min(1, dt * 6));
  }

  // Wag tail
  const tailSpeed = rig.action === "happy" || rig.action === "walk" ? 14 : rig.action === "dangle" ? 20 : 3.2;
  rig.tailGroup.rotation.y = Math.sin(t * tailSpeed) * (rig.action === "happy" || rig.action === "dangle" ? 0.52 : 0.25);

  // Flap wings for Owl & Dragon
  if (rig.leftWing && rig.rightWing) {
    const flapSpeed = rig.action === "happy" || rig.action === "walk" || rig.action === "dangle" ? 13 : rig.species === "dragon" ? 4.2 : 2.6;
    const amp = rig.action === "happy" || rig.action === "walk" || rig.action === "dangle" ? 0.55 : 0.22;
    rig.leftWing.rotation.z = Math.sin(t * flapSpeed) * amp + 0.12;
    rig.rightWing.rotation.z = -Math.sin(t * flapSpeed) * amp - 0.12;
  }

  // Bot arms gentle wave
  if (rig.leftArm && rig.rightArm) {
    const armSpeed = rig.action === "happy" || rig.action === "walk" || rig.action === "dangle" ? 12 : 2.2;
    rig.leftArm.rotation.x = Math.sin(t * armSpeed) * 0.32;
    rig.rightArm.rotation.x = -Math.sin(t * armSpeed) * 0.32;
  }

  // Laptop hover
  if (rig.laptopGroup && rig.laptopGroup.visible) {
    rig.laptopGroup.position.y = 0.34 + Math.sin(t * 2.5) * 0.03;
  }

  // Dynamic contact shadow
  const shadowScale = Math.max(0.55, 1 - yOff * 0.7);
  rig.shadowMesh.scale.setScalar(shadowScale);
}

export function buildRoomEnvironment(roomId: PetRoomId): {
  envGroup: THREE.Group;
  particles: THREE.Points;
} {
  const def = PET_ROOMS_MAP[roomId];
  const envGroup = new THREE.Group();

  // Floor stage platform
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.45, 0.34, 48),
    stdMat(def.floorColor, roomId === "neon" ? 0.35 : 0.78, roomId === "neon" ? 0.45 : 0.08)
  );
  floor.position.y = -0.17;
  envGroup.add(floor);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(4.22, 0.06, 12, 48),
    stdMat(
      roomId === "neon" ? 0x22d3ee : roomId === "forest" ? 0x34d399 : roomId === "lunar" ? 0x60a5fa : 0xd97706,
      0.25,
      0.5,
      roomId === "neon" ? 0xf472b6 : roomId === "lunar" ? 0x38bdf8 : 0x000000,
      roomId === "neon" ? 1.2 : roomId === "lunar" ? 0.4 : 0
    )
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.0;
  envGroup.add(rim);

  if (roomId === "desk") {
    // Cozy stacked books + coffee mug + desk lamp
    const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.7), stdMat(0x2563eb, 0.7));
    book1.position.set(-2.3, 0.08, -1.2);
    book1.rotation.y = 0.35;
    const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.62), stdMat(0xe11d48, 0.7));
    book2.position.set(-2.25, 0.23, -1.18);
    book2.rotation.y = -0.15;
    envGroup.add(book1, book2);

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.34, 16), stdMat(0xf8fafc, 0.3));
    mug.position.set(2.2, 0.17, -1.1);
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 14), stdMat(0x3e2723, 0.2));
    coffee.position.set(2.2, 0.33, -1.1);
    envGroup.add(mug, coffee);

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 16), stdMat(0x1f2937, 0.4, 0.7));
    lampBase.position.set(2.1, 0.05, -2.0);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), stdMat(0x374151, 0.4, 0.7));
    lampStem.position.set(2.1, 0.8, -2.0);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.42, 16, 1, true), stdMat(0xf59e0b, 0.5, 0.1, 0xfbbf24, 0.4));
    shade.position.set(1.9, 1.52, -1.8);
    shade.rotation.z = 0.25;
    envGroup.add(lampBase, lampStem, shade);
  } else if (roomId === "forest") {
    const trunkMat = stdMat(0x5c3a21, 0.9);
    const leafMat = stdMat(0x15803d, 0.75);
    const treeCoords = [[-2.6, -1.9], [-1.6, -2.9], [2.4, -2.2], [1.4, -3.1]];
    treeCoords.forEach(([x, z], idx) => {
      const s = 0.85 + (idx % 2) * 0.3;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.18 * s, 0.9 * s, 8), trunkMat);
      trunk.position.set(x, 0.45 * s, z);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 1.2 * s, 8), leafMat);
      c1.position.set(x, 1.2 * s, z);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.5 * s, 1.0 * s, 8), stdMat(0x22c55e, 0.75));
      c2.position.set(x, 1.85 * s, z);
      envGroup.add(trunk, c1, c2);
    });
    // Glowing mushrooms
    for (const [x, z] of [[-1.7, 1.4], [2.1, 0.8]]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8), stdMat(0xfef3c7, 0.7));
      st.position.set(x, 0.12, z);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stdMat(0xf43f5e, 0.3, 0.1, 0xfb7185, 0.6));
      cap.position.set(x, 0.22, z);
      envGroup.add(st, cap);
    }
  } else if (roomId === "neon") {
    const bMat = stdMat(0x0f172a, 0.5, 0.6);
    const towers = [
      { x: -3.2, z: -3.2, h: 3.4, c: 0xf472b6 },
      { x: -1.4, z: -3.6, h: 4.5, c: 0x22d3ee },
      { x: 0.9, z: -3.8, h: 2.9, c: 0xa78bfa },
      { x: 2.8, z: -3.0, h: 3.9, c: 0x38bdf8 }
    ];
    towers.forEach((tw) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, tw.h, 1.1), bMat);
      mesh.position.set(tw.x, tw.h / 2 - 0.5, tw.z);
      const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.12), stdMat(tw.c, 0.1, 0.1, tw.c, 1.6));
      neonStrip.position.set(tw.x, tw.h - 0.7, tw.z);
      envGroup.add(mesh, neonStrip);
    });
  } else if (roomId === "lunar") {
    // Glowing blue-marble Earth in the sky
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 24, 24),
      stdMat(0x2563eb, 0.5, 0.1, 0x38bdf8, 0.45)
    );
    earth.position.set(2.4, 2.8, -4.6);
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), stdMat(0xe2e8f0, 0.3, 0.8));
    flagPole.position.set(-2.2, 0.7, -1.6);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 0.04), stdMat(0x38bdf8, 0.4, 0.1, 0x0ea5e9, 0.35));
    flag.position.set(-1.86, 1.18, -1.6);
    envGroup.add(earth, flagPole, flag);
  }

  // Ambient floating particles (dust motes / fireflies / synth sparks / stars)
  const count = 48;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 1] = Math.random() * 4.5 + 0.3;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: roomId === "forest" ? 0xfef08a : roomId === "neon" ? 0xf472b6 : roomId === "lunar" ? 0xe0f2fe : 0xfde68a,
    size: 0.075,
    transparent: true,
    opacity: 0.7
  });
  const particles = new THREE.Points(pGeo, pMat);
  envGroup.add(particles);

  return { envGroup, particles };
}

export function disposeGroup(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    }
  });
}
