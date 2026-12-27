import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildRoomEnvironment, createPetRig, disposeGroup, type PetAnimAction, type PetRig, updatePetRig } from "../lib/pet3d";
import { PET_ROOMS_MAP, PET_SPECIES_MAP } from "../lib/pets";
import type { OwnedPet, PetAccessoryId, PetRoomId, PetSpeciesId } from "../types";

export interface StagePetSpec {
  id: string;
  species: PetSpeciesId;
  nickname: string;
  accessories: PetAccessoryId[];
  isSleepy?: boolean;
}

interface BurstItem {
  id: number;
  emoji: string;
  x: number;
  y: number;
}

export function PetStage3D({
  pets,
  roomId,
  studying = false,
  compact = false,
  previewSpecies = null,
  actionSignal = null,
  selectedPetId = null,
  onClickPet
}: {
  pets: StagePetSpec[];
  roomId: PetRoomId;
  studying?: boolean;
  compact?: boolean;
  previewSpecies?: PetSpeciesId | null;
  actionSignal?: { petId?: string; action: PetAnimAction; emoji?: string; nonce: number } | null;
  selectedPetId?: string | null;
  onClickPet?: (petId: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rigsRef = useRef<Map<string, PetRig>>(new Map());
  const studyingRef = useRef(studying);
  const onClickPetRef = useRef(onClickPet);
  const orbitRef = useRef({ yaw: 0.2, pitch: 0.22, dragging: false, lastX: 0, lastY: 0, moved: false });
  const lookRef = useRef({ x: 0, y: 0 });
  const [webglError, setWebglError] = useState(false);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const burstSeqRef = useRef(1);

  studyingRef.current = studying;
  onClickPetRef.current = onClickPet;

  const spawnBurst = (emoji: string, count = 4) => {
    const items: BurstItem[] = Array.from({ length: count }, (_, i) => ({
      id: burstSeqRef.current++,
      emoji,
      x: 35 + Math.random() * 30 + (i - count / 2) * 5,
      y: 38 + Math.random() * 20
    }));
    setBursts((prev) => [...prev.slice(-12), ...items]);
    setTimeout(() => {
      const ids = new Set(items.map((x) => x.id));
      setBursts((prev) => prev.filter((x) => !ids.has(x.id)));
    }, 1150);
  };

  // Trigger external action animation (Pet / Feed / Play / Sleep)
  useEffect(() => {
    if (!actionSignal || actionSignal.nonce === 0) return;
    rigsRef.current.forEach((rig, id) => {
      if (!actionSignal.petId || actionSignal.petId === id) {
        rig.action = actionSignal.action;
        rig.actionTimer = actionSignal.action === "sleep" ? 8 : 2.6;
        if (rig.laptopGroup) rig.laptopGroup.visible = actionSignal.action === "study";
      }
    });
    if (actionSignal.emoji) spawnBurst(actionSignal.emoji, actionSignal.action === "eat" ? 5 : 4);
  }, [actionSignal]);

  // Serialize pets structure cleanly so Three.js only rebuilds when composition/accessories change
  const petKey = previewSpecies
    ? `preview:${previewSpecies}`
    : pets.map((p) => `${p.id}:${p.species}:${p.accessories.slice().sort().join(",")}:${p.isSleepy ? 1 : 0}`).join("|");

  const roomDef = PET_ROOMS_MAP[roomId];

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(120, host.clientWidth || (compact ? 180 : 640));
    const height = Math.max(120, host.clientHeight || (compact ? 160 : 340));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    if (!compact) scene.fog = new THREE.FogExp2(roomDef.fogColor, 0.048);

    const camera = new THREE.PerspectiveCamera(compact ? 38 : 36, width / height, 0.1, 60);

    // Rich 3-point lighting so animals pop cleanly!
    const hemi = new THREE.HemisphereLight(roomDef.hemisphereSky, roomDef.hemisphereGround, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(4.5, 7.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(roomDef.accentLight, 1.4, 18);
    rimLight.position.set(-4.2, 3.0, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x93c5fd, 0.7, 16);
    fillLight.position.set(3.2, 1.6, 3.5);
    scene.add(fillLight);

    // Habitat environment (compact mode skips heavy background props for ultra-clean floating feel)
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    let particles: THREE.Points | null = null;
    if (!compact) {
      const env = buildRoomEnvironment(roomId);
      stageGroup.add(env.envGroup);
      particles = env.particles;
    } else {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.25, 0.1, 32),
        new THREE.MeshStandardMaterial({ color: roomDef.floorColor, roughness: 0.7, transparent: true, opacity: 0.65 })
      );
      disc.position.y = -0.05;
      stageGroup.add(disc);
    }

    // Build pet rigs
    const petsToRender: StagePetSpec[] = previewSpecies
      ? [{ id: "preview", species: previewSpecies, nickname: PET_SPECIES_MAP[previewSpecies].name, accessories: [] }]
      : pets;

    const rigs = new Map<string, PetRig>();
    const petGroup = new THREE.Group();
    stageGroup.add(petGroup);

    const count = petsToRender.length;
    petsToRender.forEach((p, idx) => {
      const rig = createPetRig(p.species, p.accessories, idx * 1.7);
      rig.root.userData.petId = p.id;
      if (count === 1) {
        rig.root.position.set(0, 0, 0);
      } else {
        const radius = Math.min(2.3, 0.85 + count * 0.24);
        const span = Math.min(Math.PI * 1.05, 0.65 * (count - 1));
        const angle = -span / 2 + (span / Math.max(1, count - 1)) * idx;
        rig.root.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius * 0.45 - 0.35);
        rig.root.rotation.y = -angle * 0.4;
      }
      if (p.isSleepy && !previewSpecies) {
        rig.action = "sleep";
      } else if (studyingRef.current && !previewSpecies && (p.id === selectedPetId || count === 1 || idx === 0)) {
        rig.action = "study";
        if (rig.laptopGroup) rig.laptopGroup.visible = true;
      }
      petGroup.add(rig.root);
      rigs.set(p.id, rig);
    });
    rigsRef.current = rigs;

    // Camera distance scales automatically with pet count
    const dist = compact ? 3.5 : previewSpecies ? 3.7 : count <= 1 ? 3.9 : count <= 3 ? 5.2 : 6.4;

    // Pointer interaction (drag orbit + hover cursor tracking + raycast click-to-pet)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      lookRef.current.x = nx;
      lookRef.current.y = ny;

      if (orbitRef.current.dragging) {
        const dx = e.clientX - orbitRef.current.lastX;
        const dy = e.clientY - orbitRef.current.lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) orbitRef.current.moved = true;
        orbitRef.current.yaw -= dx * 0.008;
        orbitRef.current.pitch = THREE.MathUtils.clamp(orbitRef.current.pitch + dy * 0.006, 0.05, 0.65);
        orbitRef.current.lastX = e.clientX;
        orbitRef.current.lastY = e.clientY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.moved = false;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDrag = orbitRef.current.moved;
      orbitRef.current.dragging = false;
      if (wasDrag) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(petGroup.children, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.petId) obj = obj.parent;
        const hitId = obj?.userData?.petId as string | undefined;
        if (hitId) {
          const rig = rigs.get(hitId);
          if (rig) {
            rig.action = "happy";
            rig.actionTimer = 2.0;
          }
          spawnBurst("❤️", compact ? 3 : 5);
          if (hitId !== "preview") onClickPetRef.current?.(hitId);
        }
      }
    };

    const dom = renderer.domElement;
    dom.style.cursor = "grab";
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(120, host.clientWidth);
      const h = Math.max(120, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(host);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      if ((previewSpecies || (compact && !orbitRef.current.dragging)) && !orbitRef.current.dragging) {
        orbitRef.current.yaw += dt * (previewSpecies ? 0.55 : 0.25);
      }

      const yaw = orbitRef.current.yaw;
      const pitch = orbitRef.current.pitch;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + (compact ? 0.85 : 1.05),
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, compact ? 0.55 : 0.68, 0);

      rigs.forEach((rig) => {
        rig.targetLookX = lookRef.current.x * 0.7;
        rig.targetLookY = lookRef.current.y * 0.5;
        if (studyingRef.current && !previewSpecies && rig.actionTimer <= 0 && rig.action !== "sleep") {
          rig.action = "study";
          if (rig.laptopGroup) rig.laptopGroup.visible = true;
        } else if (!studyingRef.current && rig.laptopGroup?.visible && rig.action === "study") {
          rig.laptopGroup.visible = false;
          rig.action = "idle";
        }
        updatePetRig(rig, dt, elapsed);
      });

      if (particles) {
        particles.rotation.y = elapsed * 0.04;
        particles.position.y = Math.sin(elapsed * 0.6) * 0.12;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      disposeGroup(stageGroup);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petKey, roomId, compact, previewSpecies]);

  if (webglError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center rounded-2xl bg-[var(--surface-2)] text-center p-4">
        <div className="text-4xl mb-2">{previewSpecies ? PET_SPECIES_MAP[previewSpecies].icon : pets[0] ? PET_SPECIES_MAP[pets[0].species].icon : "🐿️"}</div>
        <div className="text-xs font-semibold text-[var(--text-muted)]">WebGL 3D is unavailable in this browser context.</div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full select-none overflow-hidden rounded-2xl"
      style={
        compact
          ? undefined
          : { background: `radial-gradient(circle at 50% 25%, ${roomDef.skyTop}, ${roomDef.skyBottom})` }
      }
    >
      <div ref={hostRef} className="w-full h-full" />

      {/* Floating Heart / Treat / Sparkle Burst Overlay */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {bursts.map((b) => (
          <div
            key={b.id}
            className="absolute text-xl drop-shadow animate-bounce"
            style={{ left: `${b.x}%`, top: `${b.y}%`, opacity: 0.92 }}
          >
            {b.emoji}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Convenience mapper from OwnedPet[] to StagePetSpec[]. */
export function toStageSpecs(pets: OwnedPet[], getIsSleepy: (p: OwnedPet) => boolean): StagePetSpec[] {
  return pets.map((p) => ({
    id: p.id,
    species: p.species,
    nickname: p.nickname,
    accessories: p.accessories || [],
    isSleepy: getIsSleepy(p)
  }));
}
