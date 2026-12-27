import type {
  OwnedPet,
  PartnerId,
  PartnerPetState,
  PetAccessoryId,
  PetRoomId,
  PetSpeciesId,
  PetTreatId,
  SprintState
} from "../types";

export interface PetSpeciesDef {
  id: PetSpeciesId;
  name: string;
  icon: string;
  tagline: string;
  rarity: "Starter" | "Common" | "Rare" | "Epic" | "Mythic" | "Legendary";
  price: number;           // ₹ Bank Balance price (or ₹0 for starter choice)
  starterOption?: boolean; // Free starter choice: Squirrel or Mouse
  accent: string;
  bodyColor: number;
  secondaryColor: number;
  bellyColor: number;
}

export const PET_SPECIES: PetSpeciesDef[] = [
  {
    id: "squirrel",
    name: "Nimble Squirrel",
    icon: "🐿️",
    tagline: "Fluffy-tailed nut hoarder who cheers every commit.",
    rarity: "Starter",
    price: 3500,
    starterOption: true,
    accent: "#f59e0b",
    bodyColor: 0xc26e2d,
    secondaryColor: 0x8f4616,
    bellyColor: 0xf7dfc2
  },
  {
    id: "mouse",
    name: "Byte Mouse",
    icon: "🐭",
    tagline: "Tiny pink-eared debugger who lives near your keyboard.",
    rarity: "Starter",
    price: 3500,
    starterOption: true,
    accent: "#94a3b8",
    bodyColor: 0x9aa4b2,
    secondaryColor: 0xf4a9b8,
    bellyColor: 0xe6ebf2
  },
  {
    id: "cat",
    name: "Pixel Cat",
    icon: "🐱",
    tagline: "Cool emerald-eyed purr machine for late-night debugging.",
    rarity: "Common",
    price: 8000,
    accent: "#38bdf8",
    bodyColor: 0xf29f4b,
    secondaryColor: 0xd97324,
    bellyColor: 0xfff3e0
  },
  {
    id: "dog",
    name: "Shiba Pup",
    icon: "🐶",
    tagline: "Loyal golden study buddy with nonstop tail wags.",
    rarity: "Rare",
    price: 15000,
    accent: "#fbbf24",
    bodyColor: 0xd98a36,
    secondaryColor: 0x8c531c,
    bellyColor: 0xfff5e4
  },
  {
    id: "owl",
    name: "Night Owl",
    icon: "🦉",
    tagline: "Wise midnight guardian with animated flapping wings.",
    rarity: "Rare",
    price: 25000,
    accent: "#a78bfa",
    bodyColor: 0x6b5b7b,
    secondaryColor: 0x453953,
    bellyColor: 0xede6d6
  },
  {
    id: "fox",
    name: "Kitsune Fox",
    icon: "🦊",
    tagline: "Sleek crimson-orange fox with a glowing spirit tail.",
    rarity: "Epic",
    price: 42000,
    accent: "#fb7185",
    bodyColor: 0xe85a2a,
    secondaryColor: 0x262938,
    bellyColor: 0xfff7ed
  },
  {
    id: "bot",
    name: "Mini Agent Bot",
    icon: "🤖",
    tagline: "Hovering autonomous droid with glowing cyan visor.",
    rarity: "Mythic",
    price: 65000,
    accent: "#22d3ee",
    bodyColor: 0xe2e8f0,
    secondaryColor: 0x334155,
    bellyColor: 0x0ea5e9
  },
  {
    id: "dragon",
    name: "GPU Dragon",
    icon: "🐉",
    tagline: "Mythic cyber-emerald dragon powered by pure H100 vibes.",
    rarity: "Legendary",
    price: 120000,
    accent: "#34d399",
    bodyColor: 0x10b981,
    secondaryColor: 0x064e3b,
    bellyColor: 0xa7f3d0
  }
];

export const PET_SPECIES_MAP: Record<PetSpeciesId, PetSpeciesDef> = Object.fromEntries(
  PET_SPECIES.map((p) => [p.id, p])
) as Record<PetSpeciesId, PetSpeciesDef>;

export interface PetTreatDef {
  id: PetTreatId;
  name: string;
  icon: string;
  desc: string;
  priceCash: number; // Bought with WALLET CASH (gives purpose to ATM withdrawals!)
  hungerGain: number;
  moodGain: number;
  energyGain: number;
}

export const PET_TREATS: PetTreatDef[] = [
  {
    id: "acorn",
    name: "Roasted Acorn Pack",
    icon: "🌰",
    desc: "Crunchy classic snack. +25 Hunger, +10 Mood.",
    priceCash: 150,
    hungerGain: 25,
    moodGain: 10,
    energyGain: 8
  },
  {
    id: "cheese",
    name: "Cheese Bites",
    icon: "🧀",
    desc: "Extra savory bites. +32 Hunger, +16 Mood.",
    priceCash: 200,
    hungerGain: 32,
    moodGain: 16,
    energyGain: 12
  },
  {
    id: "ramen",
    name: "Midnight Ramen Bowl",
    icon: "🍜",
    desc: "Coder's comfort meal. +55 Hunger, +30 Mood, +25 Energy.",
    priceCash: 450,
    hungerGain: 55,
    moodGain: 30,
    energyGain: 25
  },
  {
    id: "thermal",
    name: "Turbo Thermal Snack",
    icon: "⚡",
    desc: "Maxes out Hunger, Mood & Energy instantly!",
    priceCash: 900,
    hungerGain: 100,
    moodGain: 100,
    energyGain: 100
  }
];

export interface PetAccessoryDef {
  id: PetAccessoryId;
  name: string;
  icon: string;
  desc: string;
  price: number; // Bank Balance
}

export const PET_ACCESSORIES: PetAccessoryDef[] = [
  { id: "shades", name: "Cool Shades", icon: "🕶️", desc: "Sleek dark visor shades mounted in 3D.", price: 1500 },
  { id: "headphones", name: "Lo-Fi Headphones", icon: "🎧", desc: "Glowing studio headset for deep focus.", price: 2800 },
  { id: "gradcap", name: "Grad Cap", icon: "🎓", desc: "Square academic cap with gold tassel.", price: 4000 },
  { id: "goldchain", name: "Gold Chain", icon: "⛓️", desc: "Shimmering gold collar chain in 3D.", price: 6500 },
  { id: "crown", name: "Royal Crown", icon: "👑", desc: "Jeweled 3D crown for top sprint legends.", price: 12000 }
];

export interface PetRoomDef {
  id: PetRoomId;
  name: string;
  icon: string;
  desc: string;
  price: number;
  skyTop: string;
  skyBottom: string;
  fogColor: number;
  floorColor: number;
  accentLight: number;
  hemisphereSky: number;
  hemisphereGround: number;
}

export const PET_ROOMS: PetRoomDef[] = [
  {
    id: "desk",
    name: "Cozy Study Desk",
    icon: "🪵",
    desc: "Warm oak studio desk with soft amber lamp light.",
    price: 0,
    skyTop: "#131c31",
    skyBottom: "#0c1322",
    fogColor: 0x0e1628,
    floorColor: 0x4b3626,
    accentLight: 0xffb36b,
    hemisphereSky: 0xbfd9ff,
    hemisphereGround: 0x2a1f16
  },
  {
    id: "forest",
    name: "Forest Glade",
    icon: "🌲",
    desc: "Sun-dappled mossy meadow with pine silhouettes.",
    price: 5000,
    skyTop: "#0f2e2b",
    skyBottom: "#0a1c1a",
    fogColor: 0x0d2622,
    floorColor: 0x2e5b38,
    accentLight: 0x9ef0b0,
    hemisphereSky: 0xa7f3d0,
    hemisphereGround: 0x1a3322
  },
  {
    id: "neon",
    name: "Neon Tokyo Rooftop",
    icon: "🌃",
    desc: "Cyberpunk synth-lit rooftop overlooking the city.",
    price: 12000,
    skyTop: "#1f1235",
    skyBottom: "#090a1a",
    fogColor: 0x150e28,
    floorColor: 0x1f2438,
    accentLight: 0xf472b6,
    hemisphereSky: 0x38bdf8,
    hemisphereGround: 0x2e1065
  },
  {
    id: "lunar",
    name: "Lunar Outpost",
    icon: "🌙",
    desc: "Low-gravity moon crater base with distant Earth.",
    price: 22000,
    skyTop: "#060b19",
    skyBottom: "#02040a",
    fogColor: 0x050914,
    floorColor: 0x64748b,
    accentLight: 0x7dd3fc,
    hemisphereSky: 0x93c5fd,
    hemisphereGround: 0x1e293b
  }
];

export const PET_ROOMS_MAP: Record<PetRoomId, PetRoomDef> = Object.fromEntries(
  PET_ROOMS.map((r) => [r.id, r])
) as Record<PetRoomId, PetRoomDef>;

export const CHAI_TICKET_PRICE = 1200;

export function createDefaultPartnerPets(): PartnerPetState {
  return {
    starterClaimed: false,
    ownedPets: [],
    primaryPetId: null,
    activeRoom: "desk",
    ownedRooms: ["desk"],
    ownedAccessories: [],
    treatInventory: { acorn: 2 },
    dockMinimized: false,
    totalPetsCount: 0,
    totalFeedsCount: 0
  };
}

export function ensurePartnerPets(state: SprintState, user: PartnerId): PartnerPetState {
  if (!state.pets) state.pets = {};
  if (!state.pets[user]) state.pets[user] = createDefaultPartnerPets();
  const ps = state.pets[user]!;
  if (!Array.isArray(ps.ownedPets)) ps.ownedPets = [];
  if (!Array.isArray(ps.ownedRooms) || ps.ownedRooms.length === 0) ps.ownedRooms = ["desk"];
  if (!ps.activeRoom || !ps.ownedRooms.includes(ps.activeRoom)) ps.activeRoom = "desk";
  if (!Array.isArray(ps.ownedAccessories)) ps.ownedAccessories = [];
  if (!ps.treatInventory || typeof ps.treatInventory !== "object") ps.treatInventory = {};
  return ps;
}

export function createOwnedPet(species: PetSpeciesId, nickname?: string): OwnedPet {
  const now = new Date().toISOString();
  const def = PET_SPECIES_MAP[species];
  return {
    id: `pet_${species}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    species,
    nickname: (nickname || def.name).trim(),
    location: "screen",
    hunger: 88,
    mood: 92,
    energy: 95,
    accessories: [],
    adoptedAt: now,
    lastUpdatedAt: now
  };
}

/** Smoothly computes current live stats without mutating storage every frame. */
export function computeLivePetStats(pet: OwnedPet, nowMs = Date.now()): {
  hunger: number;
  mood: number;
  energy: number;
  isSleepy: boolean;
  isHungry: boolean;
} {
  const elapsedHrs = Math.max(0, (nowMs - new Date(pet.lastUpdatedAt).getTime()) / 3600000);
  // Gentle decay so pets feel alive without punishing students who sleep overnight!
  const hungerDrop = pet.location === "house" ? elapsedHrs * 1.2 : elapsedHrs * 2.8;
  const moodDrop = pet.location === "house" ? elapsedHrs * 0.5 : elapsedHrs * 2.0;
  const energyDelta = pet.location === "house" ? elapsedHrs * 18 : -elapsedHrs * 1.6;

  const hunger = Math.max(10, Math.min(100, Math.round(pet.hunger - hungerDrop)));
  const mood = Math.max(12, Math.min(100, Math.round(pet.mood - moodDrop)));
  const energy = Math.max(10, Math.min(100, Math.round(pet.energy + energyDelta)));

  return {
    hunger,
    mood,
    energy,
    isSleepy: energy < 30 || pet.location === "house",
    isHungry: hunger < 35
  };
}

export function getActiveScreenPets(ps: PartnerPetState | undefined): OwnedPet[] {
  if (!ps) return [];
  return ps.ownedPets.filter((p) => p.location === "screen");
}
