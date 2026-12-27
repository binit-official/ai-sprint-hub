import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createPetRig, disposeGroup, type PetRig, updatePetRig } from "../lib/pet3d";
import { PET_SPECIES_MAP, computeLivePetStats, getActiveScreenPets } from "../lib/pets";
import type { OwnedPet, PartnerId, SprintState, ViewId } from "../types";

const PET_SCALE = 56; // 1 3D unit ≈ 56px (~76px tall adorable companion)

interface PerchTarget {
  x: number;
  y: number; // viewport CSS top Y where pet feet rest
  kind: "card" | "heading" | "button" | "floor";
  el?: HTMLElement;
}

type BrainState =
  | "walk"
  | "sit"
  | "sleep"
  | "play"
  | "study"
  | "follow_page"
  | "chase_toy"
  | "boop"
  | "drag"
  | "fall";

interface PetBrain {
  id: string;
  rig: PetRig;
  x: number;
  y: number; // feet Y in CSS viewport coords (0 = top, vh = bottom)
  vy: number;
  targetX: number;
  targetY: number;
  state: BrainState;
  timer: number;
  facingYaw: number;
  boopTargetEl?: HTMLElement;
  dustCooldown: number;
  zzzCooldown: number;
  nickname: string;
  species: OwnedPet["species"];
  isSleepy: boolean;
}

interface FloatFx {
  id: number;
  emoji: string;
  x: number;
  y: number;
}

interface ToyState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mesh: THREE.Mesh;
  life: number;
}

function scanPerches(vw: number, vh: number): PerchTarget[] {
  const list: PerchTarget[] = [
    { x: Math.min(vw - 110, Math.max(300, vw * 0.72)), y: vh - 20, kind: "floor" },
    { x: Math.min(vw - 110, Math.max(290, vw * 0.42)), y: vh - 20, kind: "floor" },
    { x: Math.min(vw - 110, Math.max(300, vw - 130)), y: vh - 20, kind: "floor" }
  ];

  // Skip while modals are open
  const main = document.querySelector("main") || document.body;
  const minX = vw >= 768 ? 275 : 40;
  const maxX = vw - 55;
  const minY = 92;
  const maxY = vh - 24;

  // Card tops (pet sits right ON top of cards!)
  main.querySelectorAll<HTMLElement>(".glass-card, section").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 60) return;
    if (r.top < minY || r.top > maxY - 25) return;
    if (r.left > maxX || r.right < minX) return;
    const clampedLeft = Math.max(minX, r.left + 32);
    const clampedRight = Math.min(maxX, r.right - 32);
    if (clampedRight - clampedLeft < 40) return;
    list.push({
      x: clampedLeft + Math.random() * (clampedRight - clampedLeft),
      y: r.top + 4,
      kind: "card",
      el
    });
  });

  // Headings (pet sits curiously next to titles!)
  main.querySelectorAll<HTMLElement>("h1, h2").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 60 || r.top < minY || r.top > maxY - 30) return;
    if (r.left > maxX || r.right < minX) return;
    const px = Math.min(maxX, Math.max(minX, r.right + 30));
    list.push({ x: px, y: Math.min(maxY, r.bottom + 2), kind: "heading", el });
  });

  // Buttons (pet can walk up and boop gently!)
  document.querySelectorAll<HTMLButtonElement>("main button, header button").forEach((el) => {
    if (el.disabled) return;
    const r = el.getBoundingClientRect();
    if (r.width < 44 || r.width > 240 || r.height < 24 || r.height > 60) return;
    if (r.top < 76 || r.top > maxY - 12 || r.left < minX || r.right > maxX) return;
    list.push({ x: r.left + r.width / 2, y: r.top + 2, kind: "button", el });
  });

  return list;
}

function findLandingY(x: number, fromY: number, vw: number, vh: number): number {
  const candidates: number[] = [vh - 18];
  const main = document.querySelector("main") || document.body;
  main.querySelectorAll<HTMLElement>(".glass-card, button, h1, h2").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 44 || r.top < Math.max(60, fromY - 20) || r.top > vh - 16) return;
    if (x >= r.left - 18 && x <= r.right + 18 && r.top >= fromY - 8) {
      candidates.push(r.top + 4);
    }
  });
  candidates.sort((a, b) => a - b);
  return candidates[0];
}

export function ScreenPetsOverlay({
  state,
  currentView,
  studying,
  hiddenOnHabitat,
  onPetClick,
  onFeedQuick,
  onSendHome,
  onOpenHabitat
}: {
  state: SprintState;
  currentView: ViewId;
  studying: boolean;
  hiddenOnHabitat: boolean;
  onPetClick: (petId: string) => void;
  onFeedQuick: (petId: string) => void;
  onSendHome: (petId: string) => void;
  onOpenHabitat: () => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const petState = state.pets?.[active];
  const roamMode = petState?.roamMode || "playful";
  const screenPets = useMemo(() => getActiveScreenPets(petState), [petState]);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const brainsRef = useRef<Map<string, PetBrain>>(new Map());
  const hitRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const toyRef = useRef<ToyState | null>(null);
  const perchesRef = useRef<PerchTarget[]>([]);
  const pointerRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const dragRef = useRef<{ petId: string; offsetX: number; offsetY: number; moved: boolean } | null>(null);
  const roamModeRef = useRef(roamMode);
  const studyingRef = useRef(studying);
  const hoverPetIdRef = useRef<string | null>(null);
  const hideMenuTimerRef = useRef<number | null>(null);
  const fxSeqRef = useRef(1);
  const prevViewRef = useRef<ViewId>(currentView);
  const savedCoordsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  const [hoveredPetId, setHoveredPetId] = useState<string | null>(null);
  const [floatFx, setFloatFx] = useState<FloatFx[]>([]);
  const [webglFailed, setWebglFailed] = useState(false);

  roamModeRef.current = roamMode;
  studyingRef.current = studying;
  hoverPetIdRef.current = hoveredPetId;

  const spawnFx = (emoji: string, x: number, y: number) => {
    const id = fxSeqRef.current++;
    setFloatFx((prev) => [...prev.slice(-14), { id, emoji, x, y }]);
    window.setTimeout(() => {
      setFloatFx((prev) => prev.filter((f) => f.id !== id));
    }, 1050);
  };

  const tossToyAt = (startX?: number, startY?: number) => {
    const toy = toyRef.current;
    if (!toy) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    toy.active = true;
    toy.x = startX ?? Math.min(vw - 120, Math.max(300, vw * 0.55));
    toy.y = startY ?? Math.max(120, vh * 0.28);
    toy.vx = (Math.random() > 0.5 ? 1 : -1) * (170 + Math.random() * 140);
    toy.vy = -190 - Math.random() * 90;
    toy.life = 8.5;
    toy.mesh.visible = true;

    // Alert all pets to chase the toy!
    brainsRef.current.forEach((b) => {
      if (b.state !== "drag") {
        b.state = "chase_toy";
        b.timer = 6.5;
        spawnFx("!", b.x, b.y - 68);
      }
    });
  };

  // Serialize pet composition (NOT positions) so Three.js only rebuilds rigs on add/remove/gear change
  const petKey = screenPets
    .map((p) => `${p.id}:${p.species}:${(p.accessories || []).slice().sort().join(",")}`)
    .join("|");

  // Trigger dramatic "walks over to follow you to the new page!" whenever currentView changes
  useEffect(() => {
    if (prevViewRef.current === currentView) return;
    prevViewRef.current = currentView;
    if (hiddenOnHabitat || screenPets.length === 0) return;

    const timer = window.setTimeout(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      perchesRef.current = scanPerches(vw, vh);
      const preferred = perchesRef.current.filter((p) => p.kind === "card" || p.kind === "heading");
      const pool = preferred.length > 0 ? preferred : perchesRef.current;

      let idx = 0;
      brainsRef.current.forEach((b) => {
        if (b.state === "drag") return;
        const wasSleeping = b.state === "sleep";
        const pick = pool[idx % Math.max(1, pool.length)] || { x: vw - 160, y: vh - 24, kind: "floor" as const };
        idx++;
        b.targetX = Math.min(vw - 65, Math.max(vw >= 768 ? 285 : 50, pick.x + (idx > 1 ? 75 : 0)));
        b.targetY = Math.min(vh - 20, Math.max(96, pick.y));
        b.state = "follow_page";
        b.timer = 6.0;
        b.boopTargetEl = undefined;
        if (wasSleeping) spawnFx("❗", b.x, b.y - 72);
        else spawnFx("💨", b.x, b.y - 16);
      });
    }, 180);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, hiddenOnHabitat]);

  useEffect(() => {
    if (hiddenOnHabitat || screenPets.length === 0) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setWebglFailed(true);
      return;
    }

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw, vh);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, vw, vh, 0, -500, 500);
    camera.position.z = 220;

    // Bright crisp 3-point studio lighting so borderless animals POP over dark & light themes!
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x3b3545, 1.45);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(0.6, 0.9, 1.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.85);
    rimLight.position.set(-0.9, 0.5, 0.6);
    scene.add(rimLight);

    // Tossable 3D glowing toy ball / acorn!
    const toyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(11, 18, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.1
      })
    );
    toyMesh.visible = false;
    scene.add(toyMesh);
    toyRef.current = { active: false, x: 0, y: 0, vx: 0, vy: 0, mesh: toyMesh, life: 0 };

    // Build all active "screen" pet rigs
    perchesRef.current = scanPerches(vw, vh);
    const brains = new Map<string, PetBrain>();
    const group = new THREE.Group();
    scene.add(group);

    screenPets.forEach((p, idx) => {
      const rig = createPetRig(p.species, p.accessories || [], idx * 1.9);
      rig.root.scale.setScalar(PET_SCALE);
      group.add(rig.root);

      const saved = savedCoordsRef.current.get(p.id);
      const startX = saved ? Math.min(vw - 60, Math.max(280, saved.x)) : Math.max(290, vw - 140 - idx * 105);
      const startY = saved ? Math.min(vh - 18, Math.max(110, saved.y)) : vh - 20;
      const live = computeLivePetStats(p);

      const brain: PetBrain = {
        id: p.id,
        rig,
        x: startX,
        y: startY,
        vy: 0,
        targetX: startX,
        targetY: startY,
        state: live.isSleepy ? "sleep" : studyingRef.current ? "study" : "sit",
        timer: 3.5 + Math.random() * 4,
        facingYaw: -0.25,
        dustCooldown: 0,
        zzzCooldown: 1.5,
        nickname: p.nickname,
        species: p.species,
        isSleepy: live.isSleepy
      };
      brains.set(p.id, brain);
    });
    brainsRef.current = brains;

    const onResize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      camera.right = vw;
      camera.top = vh;
      camera.updateProjectionMatrix();
      renderer.setSize(vw, vh);
      perchesRef.current = scanPerches(vw, vh);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      const drag = dragRef.current;
      if (drag) {
        const b = brainsRef.current.get(drag.petId);
        if (b) {
          drag.moved = true;
          b.x = Math.min(vw - 36, Math.max(36, e.clientX - drag.offsetX));
          b.y = Math.min(vh - 12, Math.max(60, e.clientY - drag.offsetY));
          b.state = "drag";
          b.vy = 0;
        }
      }
    };

    const onPointerUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      const b = brainsRef.current.get(drag.petId);
      dragRef.current = null;
      if (!b) return;
      if (!drag.moved) {
        // Quick click = Pet cuddle!
        b.state = "play";
        b.rig.action = "happy";
        b.rig.actionTimer = 1.9;
        b.timer = 2.0;
        spawnFx("❤️", b.x, b.y - 68);
        onPetClick(b.id);
      } else {
        // Released after dragging = gravity drop onto nearest card/heading/floor!
        b.targetY = findLandingY(b.x, b.y, vw, vh);
        b.targetX = b.x;
        b.state = "fall";
        b.vy = 0;
      }
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const scanTimer = window.setInterval(() => {
      perchesRef.current = scanPerches(vw, vh);
    }, 2200);

    const chooseNextBehavior = (b: PetBrain) => {
      if (studyingRef.current && !b.isSleepy && Math.random() < 0.65) {
        b.state = "study";
        b.timer = 7 + Math.random() * 5;
        return;
      }

      if (roamModeRef.current === "calm") {
        // Calm mode: stays quietly seated or sleeping nearby
        if (Math.random() < 0.35 || b.isSleepy) {
          b.state = "sleep";
          b.timer = 9 + Math.random() * 6;
        } else {
          b.state = "sit";
          b.timer = 6 + Math.random() * 6;
        }
        return;
      }

      // PLAYFUL MODE: rich living autonomous decisions!
      const roll = Math.random();
      const perches = perchesRef.current;

      if (roll < 0.16) {
        b.state = "sleep";
        b.timer = 6 + Math.random() * 5;
      } else if (roll < 0.34) {
        b.state = "sit";
        b.timer = 3.5 + Math.random() * 3.5;
      } else if (roll < 0.50 && perches.some((p) => p.kind === "button" && p.el)) {
        const btns = perches.filter((p) => p.kind === "button" && p.el);
        const pick = btns[Math.floor(Math.random() * btns.length)];
        b.targetX = pick.x;
        b.targetY = pick.y;
        b.boopTargetEl = pick.el;
        b.state = "boop";
        b.timer = 6.5;
      } else if (roll < 0.60 && toyRef.current && !toyRef.current.active) {
        tossToyAt(b.x + (Math.random() > 0.5 ? 60 : -60), b.y - 45);
      } else if (perches.length > 0) {
        const pick = perches[Math.floor(Math.random() * perches.length)];
        b.targetX = Math.min(vw - 56, Math.max(vw >= 768 ? 280 : 48, pick.x));
        b.targetY = Math.min(vh - 18, Math.max(92, pick.y));
        b.state = "walk";
        b.timer = 7.0;
      }
    };

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      // Update toy physics
      const toy = toyRef.current;
      if (toy && toy.active) {
        toy.life -= dt;
        toy.vy += 580 * dt; // gravity
        toy.x += toy.vx * dt;
        toy.y += toy.vy * dt;
        if (toy.x < 40 || toy.x > vw - 40) {
          toy.vx *= -0.78;
          toy.x = Math.min(vw - 40, Math.max(40, toy.x));
        }
        const floorY = vh - 22;
        if (toy.y > floorY) {
          toy.y = floorY;
          toy.vy *= -0.72;
          toy.vx *= 0.88;
        }
        toy.mesh.position.set(toy.x, vh - toy.y, 65);
        toy.mesh.rotation.x += dt * 5;
        toy.mesh.rotation.z += dt * 4;
        if (toy.life <= 0) {
          toy.active = false;
          toy.mesh.visible = false;
        }
      }

      // Update each pet brain + rig
      brains.forEach((b) => {
        b.timer -= dt;
        let moving = false;

        if (b.state === "drag") {
          b.rig.action = "dangle";
          if (b.rig.laptopGroup) b.rig.laptopGroup.visible = false;
        } else if (b.state === "fall") {
          b.vy += 980 * dt;
          b.y += b.vy * dt;
          b.rig.action = "dangle";
          if (b.y >= b.targetY) {
            b.y = b.targetY;
            if (Math.abs(b.vy) > 180) {
              b.vy = -b.vy * 0.28;
            } else {
              b.vy = 0;
              b.state = "sit";
              b.rig.action = "happy";
              b.rig.actionTimer = 0.65;
              b.timer = 3.2;
              spawnFx("✨", b.x, b.y - 54);
            }
          }
        } else if (b.state === "chase_toy" && toy && toy.active) {
          const dx = toy.x - b.x;
          const dy = toy.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 28) {
            const speed = 225;
            b.x += (dx / dist) * speed * dt;
            b.y += (dy / dist) * speed * dt;
            b.facingYaw = Math.atan2(dx, 90) * 1.15;
            b.rig.action = "walk";
            moving = true;
          } else {
            // Pounce & bounce the toy again!
            toy.vy = -260 - Math.random() * 80;
            toy.vx = (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 140);
            b.rig.action = "happy";
            b.rig.actionTimer = 0.7;
            spawnFx("🎉", b.x, b.y - 68);
          }
          if (b.timer <= 0 || !toy.active) {
            chooseNextBehavior(b);
          }
        } else if (b.state === "walk" || b.state === "follow_page" || b.state === "boop") {
          const dx = b.targetX - b.x;
          const dy = b.targetY - b.y;
          const dist = Math.hypot(dx, dy);
          const speed = b.state === "follow_page" ? 210 : b.species === "dragon" || b.species === "owl" ? 135 : 108;

          if (b.rig.laptopGroup) b.rig.laptopGroup.visible = false;

          if (dist > 10 && b.timer > 0) {
            b.x += (dx / dist) * Math.min(speed * dt, dist);
            b.y += (dy / dist) * Math.min(speed * dt, dist);
            b.facingYaw = Math.atan2(dx, 110) * 1.2;
            b.rig.action = "walk";
            moving = true;
            b.dustCooldown -= dt;
            if (b.dustCooldown <= 0 && b.state === "follow_page") {
              b.dustCooldown = 0.32;
              spawnFx("✨", b.x, b.y - 10);
            }
          } else {
            if (b.state === "boop" && b.boopTargetEl && document.body.contains(b.boopTargetEl)) {
              const el = b.boopTargetEl;
              el.classList.remove("pet-boop-wobble");
              void el.offsetWidth; // trigger reflow for replay
              el.classList.add("pet-boop-wobble");
              window.setTimeout(() => el.classList.remove("pet-boop-wobble"), 560);
              spawnFx("💫", b.x, b.y - 52);
              b.boopTargetEl = undefined;
              b.rig.action = "happy";
              b.rig.actionTimer = 0.9;
              b.state = "play";
              b.timer = 1.3;
            } else if (b.state === "follow_page") {
              b.rig.action = "happy";
              b.rig.actionTimer = 0.9;
              b.state = studyingRef.current ? "study" : "sit";
              b.timer = 4.5;
              spawnFx("🐾", b.x, b.y - 60);
            } else {
              b.state = studyingRef.current ? "study" : "sit";
              b.timer = 3.5 + Math.random() * 4;
            }
          }
        } else if (b.state === "sleep") {
          b.rig.action = "sleep";
          b.facingYaw = THREE.MathUtils.lerp(b.facingYaw, 0.25, dt * 4);
          if (b.rig.laptopGroup) b.rig.laptopGroup.visible = false;
          b.zzzCooldown -= dt;
          if (b.zzzCooldown <= 0) {
            b.zzzCooldown = 2.0 + Math.random() * 1.2;
            spawnFx("💤", b.x + 16, b.y - 58);
          }
          if (b.timer <= 0) chooseNextBehavior(b);
        } else if (b.state === "study") {
          b.rig.action = "study";
          b.facingYaw = THREE.MathUtils.lerp(b.facingYaw, 0.12, dt * 4);
          if (b.rig.laptopGroup) b.rig.laptopGroup.visible = true;
          if (!studyingRef.current || b.timer <= 0) {
            if (b.rig.laptopGroup) b.rig.laptopGroup.visible = false;
            chooseNextBehavior(b);
          }
        } else if (b.state === "play") {
          if (b.timer <= 0) chooseNextBehavior(b);
        } else {
          // sit
          b.rig.action = "sit";
          if (b.rig.laptopGroup) b.rig.laptopGroup.visible = false;
          const dx = pointerRef.current.x - b.x;
          const dy = pointerRef.current.y - b.y;
          b.facingYaw = THREE.MathUtils.lerp(b.facingYaw, Math.max(-0.5, Math.min(0.5, dx / 400)), dt * 3);
          b.rig.targetLookX = Math.max(-0.5, Math.min(0.5, dx / 260));
          b.rig.targetLookY = Math.max(-0.3, Math.min(0.35, -dy / 260));
          if (b.timer <= 0) chooseNextBehavior(b);
        }

        // Smooth facing direction while idle/moving
        b.rig.root.rotation.y = THREE.MathUtils.lerp(
          b.rig.root.rotation.y,
          moving ? b.facingYaw : b.facingYaw * 0.7,
          Math.min(1, dt * 8)
        );
        b.rig.root.position.set(b.x, vh - b.y, 40);
        updatePetRig(b.rig, dt, elapsed);

        savedCoordsRef.current.set(b.id, { x: b.x, y: b.y });

        // Sync tiny invisible DOM hitbox to exact pet pixel coords (ZERO React re-renders!)
        const hitEl = hitRefs.current.get(b.id);
        if (hitEl) {
          hitEl.style.transform = `translate(${Math.round(b.x - 42)}px, ${Math.round(b.y - 84)}px)`;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(scanTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      disposeGroup(group);
      toyMesh.geometry.dispose();
      (toyMesh.material as THREE.Material).dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petKey, hiddenOnHabitat]);

  if (hiddenOnHabitat || screenPets.length === 0 || webglFailed) return null;

  return (
    <>
      {/* 1. Full-viewport Borderless Transparent 3D WebGL Layer (click-through!) */}
      <div
        ref={canvasHostRef}
        className="fixed inset-0 pointer-events-none z-40"
        aria-hidden="true"
      />

      {/* 2. Per-pet invisible interactive hitboxes (track exact 3D pixels at 60 FPS!) */}
      {screenPets.map((p) => {
        const isHovered = hoveredPetId === p.id;
        return (
          <div
            key={p.id}
            ref={(el) => {
              if (el) hitRefs.current.set(p.id, el);
              else hitRefs.current.delete(p.id);
            }}
            className="fixed top-0 left-0 w-[84px] h-[88px] z-[41] cursor-grab active:cursor-grabbing select-none"
            style={{ touchAction: "none" }}
            onPointerEnter={() => {
              if (hideMenuTimerRef.current) window.clearTimeout(hideMenuTimerRef.current);
              setHoveredPetId(p.id);
            }}
            onPointerLeave={() => {
              hideMenuTimerRef.current = window.setTimeout(() => setHoveredPetId(null), 550);
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const b = brainsRef.current.get(p.id);
              if (!b) return;
              dragRef.current = {
                petId: p.id,
                offsetX: e.clientX - b.x,
                offsetY: e.clientY - b.y,
                moved: false
              };
            }}
            title={`${PET_SPECIES_MAP[p.species].icon} ${p.nickname} — Drag anywhere or click to cuddle!`}
          >
            {/* Auto-hiding mini action pill (appears ONLY on hover!) */}
            {isHovered && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onPointerEnter={() => {
                  if (hideMenuTimerRef.current) window.clearTimeout(hideMenuTimerRef.current);
                }}
                className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-slate-950/90 border border-white/20 shadow-xl backdrop-blur-md whitespace-nowrap"
              >
                <button
                  onClick={() => {
                    const b = brainsRef.current.get(p.id);
                    if (b) { b.state = "play"; b.rig.action = "happy"; b.rig.actionTimer = 1.6; b.timer = 1.8; spawnFx("❤️", b.x, b.y - 68); }
                    onPetClick(p.id);
                  }}
                  className="p-1 rounded-full hover:bg-white/15 text-xs cursor-pointer"
                  title="Pet"
                >
                  ❤️
                </button>
                <button
                  onClick={() => {
                    const b = brainsRef.current.get(p.id);
                    if (b) { b.state = "play"; b.rig.action = "eat"; b.rig.actionTimer = 1.8; b.timer = 2.0; spawnFx("🍪", b.x, b.y - 68); }
                    onFeedQuick(p.id);
                  }}
                  className="p-1 rounded-full hover:bg-white/15 text-xs cursor-pointer"
                  title="Feed Treat"
                >
                  🍪
                </button>
                <button
                  onClick={() => {
                    const b = brainsRef.current.get(p.id);
                    tossToyAt(b ? b.x : undefined, b ? b.y - 80 : undefined);
                  }}
                  className="p-1 rounded-full hover:bg-white/15 text-xs cursor-pointer"
                  title="Toss Toy Ball"
                >
                  🎾
                </button>
                <button
                  onClick={() => {
                    const b = brainsRef.current.get(p.id);
                    if (!b) return;
                    if (b.state === "sleep") {
                      b.state = "sit";
                      b.timer = 5;
                      spawnFx("☀️", b.x, b.y - 68);
                    } else {
                      b.state = "sleep";
                      b.timer = 14;
                      spawnFx("💤", b.x, b.y - 68);
                    }
                  }}
                  className="p-1 rounded-full hover:bg-white/15 text-xs cursor-pointer"
                  title="Sleep / Wake"
                >
                  💤
                </button>
                <button
                  onClick={() => onSendHome(p.id)}
                  className="p-1 rounded-full hover:bg-white/15 text-xs cursor-pointer"
                  title="Send to Pet House"
                >
                  🏠
                </button>
                <button
                  onClick={onOpenHabitat}
                  className="p-1 rounded-full hover:bg-white/15 text-xs cursor-pointer"
                  title="Open 3D Habitat & Shop"
                >
                  ↗
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* 3. Lightweight Emoji FX overlay (❤️, 💤, ✨, 🍪, 🐾) */}
      <div className="fixed inset-0 pointer-events-none z-[42] overflow-hidden">
        {floatFx.map((f) => (
          <div
            key={f.id}
            className="absolute text-lg drop-shadow pet-float-fx"
            style={{ left: f.x, top: f.y }}
          >
            {f.emoji}
          </div>
        ))}
      </div>
    </>
  );
}
