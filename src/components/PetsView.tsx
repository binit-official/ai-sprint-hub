import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Coffee,
  Eye,
  Heart,
  Home,
  Moon,
  Pencil,
  ShoppingBag,
  Sparkles,
  Star,
  Utensils,
  Wallet
} from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import { ensureBank, formatINR, generateBankRef, pushBankTx } from "../lib/bank";
import {
  CHAI_TICKET_PRICE,
  PET_ACCESSORIES,
  PET_ROOMS,
  PET_ROOMS_MAP,
  PET_SPECIES,
  PET_SPECIES_MAP,
  PET_TREATS,
  computeLivePetStats,
  createOwnedPet,
  ensurePartnerPets,
  getActiveScreenPets
} from "../lib/pets";
import { PetStage3D, toStageSpecs } from "./PetStage3D";
import type { LiveEvent } from "../lib/presence";
import type {
  BankTxKind,
  OwnedPet,
  PartnerId,
  PetAccessoryId,
  PetRoomId,
  PetSpeciesId,
  PetTreatId,
  SprintState,
  ViewId
} from "../types";

export function PetsView({
  state,
  studying,
  onUpdate,
  onToast,
  onEmitLive,
  onBankSms,
  onGoToBank
}: {
  state: SprintState;
  studying: boolean;
  onUpdate: (mut: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;
  onBankSms: (kind: BankTxKind, amount: number, title: string, ref: string, bal: number, wallet?: number) => void;
  onGoToBank: () => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const partner: PartnerId = active === "binit" ? "arman" : "binit";

  const [viewingOwner, setViewingOwner] = useState<PartnerId>(active);
  const [innerTab, setInnerTab] = useState<"habitat" | "house" | "shop">("habitat");
  const [shopCat, setShopCat] = useState<"pets" | "treats" | "gear" | "rooms" | "duo">("pets");
  const [previewSpecies, setPreviewSpecies] = useState<PetSpeciesId | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [selectedTreat, setSelectedTreat] = useState<PetTreatId>("acorn");
  const [actionSignal, setActionSignal] = useState<{ petId?: string; action: "idle" | "happy" | "eat" | "sleep" | "study"; emoji?: string; nonce: number } | null>(null);

  const readOnly = viewingOwner !== active;
  const petState = state.pets?.[viewingOwner];
  const myPetState = state.pets?.[active];
  const myBank = state.bank?.accounts?.[active];
  const bankBal = myBank?.bankBalance || 0;
  const walletCash = myBank?.walletCash || 0;

  const ownedPets = petState?.ownedPets || [];
  const screenPets = useMemo(() => getActiveScreenPets(petState), [petState]);
  const currentRoom: PetRoomId = petState?.activeRoom || "desk";
  const selectedPet: OwnedPet | undefined =
    ownedPets.find((p) => p.id === selectedPetId) ||
    ownedPets.find((p) => p.id === petState?.primaryPetId) ||
    screenPets[0] ||
    ownedPets[0];

  const liveSelected = selectedPet ? computeLivePetStats(selectedPet) : null;
  const stageSpecs = useMemo(
    () => toStageSpecs(screenPets, (p) => computeLivePetStats(p).isSleepy),
    [screenPets]
  );

  const fireAnim = (action: "happy" | "eat" | "sleep", emoji: string, petId?: string) => {
    setActionSignal((prev) => ({ petId, action, emoji, nonce: (prev?.nonce || 0) + 1 }));
  };

  /* -------------------- ACTIONS -------------------- */
  const claimStarter = (species: "squirrel" | "mouse") => {
    const newPet = createOwnedPet(species);
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      if (ps.starterClaimed) return;
      ps.starterClaimed = true;
      ps.ownedPets.push(newPet);
      ps.primaryPetId = newPet.id;
    });
    setSelectedPetId(newPet.id);
    setPreviewSpecies(null);
    fireAnim("happy", "🎉", newPet.id);
    onEmitLive?.("status", `🐾 ${PARTNERS[active].name} adopted their FREE starter ${PET_SPECIES_MAP[species].name}!`, "Check out their live 3D habitat in Focus Lab.", "focus");
    onToast(`🎉 Adopted ${PET_SPECIES_MAP[species].icon} ${PET_SPECIES_MAP[species].name} for FREE!`);
  };

  const handlePetAction = (petId: string) => {
    if (readOnly) return;
    fireAnim("happy", "❤️", petId);
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      const p = ps.ownedPets.find((x) => x.id === petId);
      if (!p) return;
      p.mood = Math.min(100, Math.round(computeLivePetStats(p).mood + 10));
      p.lastUpdatedAt = new Date().toISOString();
      ps.totalPetsCount = (ps.totalPetsCount || 0) + 1;
    });
  };

  const handlePlay = (pet: OwnedPet) => {
    if (readOnly) return;
    fireAnim("happy", "✨", pet.id);
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      const p = ps.ownedPets.find((x) => x.id === pet.id);
      if (!p) return;
      const cur = computeLivePetStats(p);
      p.mood = Math.min(100, cur.mood + 22);
      p.energy = Math.max(10, cur.energy - 8);
      p.hunger = Math.max(10, cur.hunger - 5);
      p.lastPlayedAt = new Date().toISOString();
      p.lastUpdatedAt = new Date().toISOString();
    });
    onToast(`Played with ${pet.nickname}! Mood boosted +22.`);
  };

  const handleFeed = (pet: OwnedPet) => {
    if (readOnly) return;
    const count = myPetState?.treatInventory?.[selectedTreat] || 0;
    const treat = PET_TREATS.find((t) => t.id === selectedTreat)!;
    if (count <= 0) {
      onToast(`No ${treat.name} left! Withdraw Cash at ATM & buy treats in Shop.`);
      setInnerTab("shop");
      setShopCat("treats");
      return;
    }
    fireAnim("eat", treat.icon, pet.id);
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      const p = ps.ownedPets.find((x) => x.id === pet.id);
      if (!p) return;
      if ((ps.treatInventory[selectedTreat] || 0) <= 0) return;
      ps.treatInventory[selectedTreat] = (ps.treatInventory[selectedTreat] || 0) - 1;
      const cur = computeLivePetStats(p);
      p.hunger = Math.min(100, cur.hunger + treat.hungerGain);
      p.mood = Math.min(100, cur.mood + treat.moodGain);
      p.energy = Math.min(100, cur.energy + treat.energyGain);
      p.lastFedAt = new Date().toISOString();
      p.lastUpdatedAt = new Date().toISOString();
      ps.totalFeedsCount = (ps.totalFeedsCount || 0) + 1;
    });
    onToast(`Fed ${pet.nickname} a ${treat.icon} ${treat.name}!`);
  };

  const handleRest = (pet: OwnedPet) => {
    if (readOnly) return;
    fireAnim("sleep", "💤", pet.id);
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      const p = ps.ownedPets.find((x) => x.id === pet.id);
      if (!p) return;
      const cur = computeLivePetStats(p);
      p.energy = Math.min(100, cur.energy + 30);
      p.lastUpdatedAt = new Date().toISOString();
    });
    onToast(`${pet.nickname} took a power nap (+30 Energy).`);
  };

  const toggleLocation = (petId: string, next: "screen" | "house") => {
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      const p = ps.ownedPets.find((x) => x.id === petId);
      if (!p) return;
      const cur = computeLivePetStats(p);
      p.hunger = cur.hunger;
      p.mood = cur.mood;
      p.energy = cur.energy;
      p.lastUpdatedAt = new Date().toISOString();
      p.location = next;
    });
  };

  const setAllLocations = (next: "screen" | "house") => {
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      ps.ownedPets.forEach((p) => {
        const cur = computeLivePetStats(p);
        p.hunger = cur.hunger;
        p.mood = cur.mood;
        p.energy = cur.energy;
        p.lastUpdatedAt = new Date().toISOString();
        p.location = next;
      });
    });
    onToast(next === "screen" ? "All pets brought out to your screen!" : "All pets tucked safely into Pet House.");
  };

  const toggleAccessoryOnPet = (petId: string, accId: PetAccessoryId) => {
    onUpdate((s) => {
      const ps = ensurePartnerPets(s, active);
      const p = ps.ownedPets.find((x) => x.id === petId);
      if (!p) return;
      if (!ps.ownedAccessories.includes(accId)) return;
      const set = new Set(p.accessories || []);
      if (set.has(accId)) set.delete(accId);
      else set.add(accId);
      p.accessories = Array.from(set);
    });
  };

  /* -------------------- SHOP PURCHASES -------------------- */
  const buyPet = (species: PetSpeciesId) => {
    const def = PET_SPECIES_MAP[species];
    if (bankBal < def.price) {
      onToast(`Need ${formatINR(def.price)} in Bank Balance. Keep grinding!`);
      return;
    }
    const newPet = createOwnedPet(species);
    const balAfter = bankBal - def.price;
    const smsRef = generateBankRef();
    onUpdate((s) => {
      const tx = pushBankTx(s, {
        user: active,
        kind: "debit",
        amount: def.price,
        title: `Adopted 3D Pet: ${def.name}`
      });
      if (!tx) return;
      const ps = ensurePartnerPets(s, active);
      ps.ownedPets.push(newPet);
      if (!ps.primaryPetId) ps.primaryPetId = newPet.id;
    });
    onBankSms("debit", def.price, `Adopted ${def.name}`, smsRef, balAfter, walletCash);
    setViewingOwner(active);
    setSelectedPetId(newPet.id);
    setPreviewSpecies(null);
    setInnerTab("habitat");
    fireAnim("happy", def.icon, newPet.id);
    onEmitLive?.("status", `🐾 ${PARTNERS[active].name} bought a 3D ${def.name}!`, `Paid ${formatINR(def.price)} from Sprint Bank.`, "focus");
    onToast(`🎉 ${def.icon} ${def.name} moved into your 3D habitat!`);
  };

  const buyTreat = (treatId: PetTreatId) => {
    const treat = PET_TREATS.find((t) => t.id === treatId)!;
    if (walletCash < treat.priceCash) {
      onToast(`Need ${formatINR(treat.priceCash)} Wallet Cash! Withdraw from ATM in Sprint Bank.`);
      return;
    }
    const txRef = generateBankRef();
    const walletAfter = walletCash - treat.priceCash;
    onUpdate((s) => {
      const bank = ensureBank(s);
      const acc = bank.accounts[active];
      if (acc.walletCash < treat.priceCash) return;
      acc.walletCash -= treat.priceCash;
      acc.totalSpent += treat.priceCash;
      bank.transactions.unshift({
        id: `tx_${Date.now().toString(36)}`,
        user: active,
        kind: "debit",
        amount: treat.priceCash,
        balanceAfter: acc.bankBalance,
        walletAfter: acc.walletCash,
        title: `Cash Purchase: ${treat.name} (x2)`,
        ref: txRef,
        createdAt: new Date().toISOString()
      });
      const ps = ensurePartnerPets(s, active);
      ps.treatInventory[treatId] = (ps.treatInventory[treatId] || 0) + 2;
    });
    onBankSms("debit", treat.priceCash, `Cash: ${treat.name} x2`, txRef, bankBal, walletAfter);
    onToast(`Bought 2× ${treat.icon} ${treat.name} with Wallet Cash!`);
  };

  const buyAccessory = (accId: PetAccessoryId) => {
    const acc = PET_ACCESSORIES.find((a) => a.id === accId)!;
    if (myPetState?.ownedAccessories.includes(accId)) {
      onToast("You already own this 3D accessory!");
      return;
    }
    if (bankBal < acc.price) {
      onToast(`Need ${formatINR(acc.price)} in Sprint Bank.`);
      return;
    }
    const smsRef = generateBankRef();
    const balAfter = bankBal - acc.price;
    onUpdate((s) => {
      const tx = pushBankTx(s, {
        user: active,
        kind: "debit",
        amount: acc.price,
        title: `3D Gear: ${acc.name}`
      });
      if (!tx) return;
      const ps = ensurePartnerPets(s, active);
      if (!ps.ownedAccessories.includes(accId)) ps.ownedAccessories.push(accId);
      const target = ps.ownedPets.find((p) => p.id === selectedPet?.id) || ps.ownedPets[0];
      if (target && !target.accessories.includes(accId)) target.accessories.push(accId);
    });
    onBankSms("debit", acc.price, `3D Gear: ${acc.name}`, smsRef, balAfter, walletCash);
    onToast(`Unlocked ${acc.icon} ${acc.name}! Put it on any pet in 3D.`);
  };

  const buyRoom = (roomId: PetRoomId) => {
    const room = PET_ROOMS_MAP[roomId];
    const owned = myPetState?.ownedRooms.includes(roomId);
    if (owned) {
      onUpdate((s) => { ensurePartnerPets(s, active).activeRoom = roomId; });
      setViewingOwner(active);
      onToast(`Switched habitat to ${room.icon} ${room.name}!`);
      return;
    }
    if (bankBal < room.price) {
      onToast(`Need ${formatINR(room.price)} in Sprint Bank.`);
      return;
    }
    const smsRef = generateBankRef();
    const balAfter = bankBal - room.price;
    onUpdate((s) => {
      const tx = pushBankTx(s, {
        user: active,
        kind: "debit",
        amount: room.price,
        title: `3D Habitat: ${room.name}`
      });
      if (!tx) return;
      const ps = ensurePartnerPets(s, active);
      if (!ps.ownedRooms.includes(roomId)) ps.ownedRooms.push(roomId);
      ps.activeRoom = roomId;
    });
    onBankSms("debit", room.price, `3D Room: ${room.name}`, smsRef, balAfter, walletCash);
    setViewingOwner(active);
    onToast(`Unlocked & moved into ${room.icon} ${room.name}!`);
  };

  const buyChaiTicket = () => {
    if (bankBal < CHAI_TICKET_PRICE) {
      onToast(`Need ${formatINR(CHAI_TICKET_PRICE)} in Sprint Bank.`);
      return;
    }
    const smsRef = generateBankRef();
    const balAfter = bankBal - CHAI_TICKET_PRICE;
    onUpdate((s) => {
      pushBankTx(s, {
        user: active,
        kind: "debit",
        amount: CHAI_TICKET_PRICE,
        title: `Chai Break Ticket → ${PARTNERS[partner].name}`
      });
    });
    onBankSms("debit", CHAI_TICKET_PRICE, `Chai Ticket (${PARTNERS[partner].name})`, smsRef, balAfter, walletCash);
    onEmitLive?.(
      "status",
      `☕ ${PARTNERS[active].name} redeemed a Chai Ticket!`,
      `${PARTNERS[partner].name}, you owe a chai break right now 😄`,
      "focus"
    );
    onToast(`☕ Sent Chai Ticket ping to ${PARTNERS[partner].name}!`);
  };

  return (
    <div className="space-y-4">
      {/* Top Wallet Strip + Owner Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          <button
            onClick={() => { setViewingOwner(active); setPreviewSpecies(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${viewingOwner === active ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}
          >
            {PARTNERS[active].name}&apos;s Habitat
          </button>
          <button
            onClick={() => { setViewingOwner(partner); setPreviewSpecies(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${viewingOwner === partner ? "bg-[var(--surface-solid)] text-[var(--text)] shadow" : "text-[var(--text-muted)]"}`}
          >
            <Eye className="w-3.5 h-3.5" /> Visit {PARTNERS[partner].name}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onGoToBank}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-mono font-bold cursor-pointer hover:bg-emerald-500/25"
            title="Open Sprint Bank"
          >
            Bank: {formatINR(bankBal)}
          </button>
          <button
            onClick={onGoToBank}
            className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-bold cursor-pointer hover:bg-amber-500/25 inline-flex items-center gap-1"
            title="Withdraw cash via ATM to buy Treats!"
          >
            <Wallet className="w-3 h-3" /> Cash: {formatINR(walletCash)}
          </button>
        </div>
      </div>

      {/* Starter Free Pet Adoption Banner */}
      {!myPetState?.starterClaimed && viewingOwner === active && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 border-amber-400/40 bg-gradient-to-r from-amber-500/10 via-sky-500/10 to-purple-500/10"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
            <div>
              <div className="text-sm font-extrabold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-300" /> Claim Your FREE Starter 3D Pet (₹0)!
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Pick one living 3D buddy to start your collection. The other stays in the Shop for ₹3,500.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(["squirrel", "mouse"] as const).map((sp) => {
              const def = PET_SPECIES_MAP[sp];
              return (
                <div key={sp} className="rounded-xl p-3 bg-[var(--surface-2)] border border-[var(--border-strong)] flex flex-col gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="text-3xl shrink-0">{def.icon}</div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold">{def.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)] leading-snug">{def.tagline}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => setPreviewSpecies(previewSpecies === sp ? null : sp)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[var(--surface-solid)] border border-[var(--border)] cursor-pointer"
                    >
                      3D View
                    </button>
                    <button
                      onClick={() => claimStarter(sp)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      Adopt FREE
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* LIVE 3D WEBGL HABITAT STAGE */}
      <div className="glass-card p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap px-1">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span>{PET_ROOMS_MAP[currentRoom].icon} {PET_ROOMS_MAP[currentRoom].name}</span>
            {previewSpecies ? (
              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/35">
                Previewing: {PET_SPECIES_MAP[previewSpecies].icon} {PET_SPECIES_MAP[previewSpecies].name}
              </span>
            ) : (
              <span className="text-[var(--text-faint)]">
                {screenPets.length} on screen · {ownedPets.length - screenPets.length} resting in house
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {previewSpecies && (
              <button
                onClick={() => setPreviewSpecies(null)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer"
              >
                Exit Preview
              </button>
            )}
            <span className="text-[11px] text-[var(--text-faint)]">Drag to orbit · Click pet to cuddle</span>
          </div>
        </div>

        <div className="relative h-[340px] sm:h-[380px] rounded-2xl overflow-hidden border border-[var(--border-strong)]">
          {!previewSpecies && screenPets.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[var(--surface-2)] text-center p-6">
              <div className="text-4xl mb-2">🏡</div>
              <div className="text-sm font-extrabold">
                {ownedPets.length === 0
                  ? readOnly
                    ? `${PARTNERS[viewingOwner].name} hasn't adopted a pet yet.`
                    : "Claim your FREE Squirrel or Mouse above to bring this 3D stage to life!"
                  : "All pets are resting comfortably inside the Pet House."}
              </div>
              {!readOnly && ownedPets.length > 0 && (
                <button
                  onClick={() => setAllLocations("screen")}
                  className="mt-3 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 cursor-pointer"
                >
                  Bring All Pets Out
                </button>
              )}
            </div>
          ) : (
            <PetStage3D
              pets={stageSpecs}
              roomId={currentRoom}
              studying={studying && !readOnly}
              previewSpecies={previewSpecies}
              actionSignal={actionSignal}
              selectedPetId={selectedPet?.id || null}
              onClickPet={(pid) => {
                setSelectedPetId(pid);
                if (!readOnly) handlePetAction(pid);
              }}
            />
          )}

          {/* Subtle Studying badge overlay */}
          {studying && !readOnly && !previewSpecies && screenPets.length > 0 && (
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-sky-500/25 border border-sky-400/50 text-sky-200 text-[11px] font-bold backdrop-blur-sm">
              💻 Study Mode Active — Your pet is studying with you!
            </div>
          )}

          {/* Quick Preview Buy Overlay */}
          {previewSpecies && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-white/15 backdrop-blur-md">
              <span className="text-xs font-bold">
                {PET_SPECIES_MAP[previewSpecies].icon} {PET_SPECIES_MAP[previewSpecies].name}
              </span>
              {!myPetState?.starterClaimed && PET_SPECIES_MAP[previewSpecies].starterOption ? (
                <button
                  onClick={() => claimStarter(previewSpecies as "squirrel" | "mouse")}
                  className="px-3 py-1 rounded-lg text-xs font-extrabold bg-amber-400 text-slate-950 cursor-pointer"
                >
                  Adopt FREE (₹0)
                </button>
              ) : (
                <button
                  onClick={() => buyPet(previewSpecies)}
                  disabled={bankBal < PET_SPECIES_MAP[previewSpecies].price}
                  className="px-3 py-1 rounded-lg text-xs font-extrabold bg-emerald-500 text-slate-950 disabled:opacity-40 cursor-pointer"
                >
                  Buy {formatINR(PET_SPECIES_MAP[previewSpecies].price)}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sub-navigation: Habitat & Care | Pet House | Shop */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          onClick={() => setInnerTab("habitat")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1.5 ${innerTab === "habitat" ? "bg-sky-500/20 border-sky-500/40 text-sky-300" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]"}`}
        >
          <Heart className="w-3.5 h-3.5" /> Habitat &amp; Care
        </button>
        {!readOnly && (
          <>
            <button
              onClick={() => setInnerTab("house")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1.5 ${innerTab === "house" ? "bg-amber-500/20 border-amber-500/40 text-amber-300" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]"}`}
            >
              <Home className="w-3.5 h-3.5" /> Pet House ({ownedPets.length})
            </button>
            <button
              onClick={() => setInnerTab("shop")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1.5 ${innerTab === "shop" ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]"}`}
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Shop
            </button>
          </>
        )}
      </div>

      {/* ===================== HABITAT & CARE ===================== */}
      {innerTab === "habitat" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Selected Pet Care Panel */}
          <div className="lg:col-span-2 glass-card p-4 space-y-4">
            {!selectedPet || !liveSelected ? (
              <div className="text-sm text-[var(--text-muted)] py-6 text-center">
                No pet selected yet. Adopt a starter pet above or visit the Shop!
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{PET_SPECIES_MAP[selectedPet.species].icon}</div>
                    <div>
                      <div className="flex items-center gap-2">
                        {renamingId === selectedPet.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!renameDraft.trim()) return;
                              onUpdate((s) => {
                                const p = ensurePartnerPets(s, active).ownedPets.find((x) => x.id === selectedPet.id);
                                if (p) p.nickname = renameDraft.trim().slice(0, 20);
                              });
                              setRenamingId(null);
                              onToast("Renamed pet!");
                            }}
                            className="flex items-center gap-1"
                          >
                            <input
                              className="input-ui text-xs py-1 px-2 w-36"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              autoFocus
                            />
                            <button className="px-2 py-1 rounded bg-emerald-500 text-slate-950 text-[11px] font-bold cursor-pointer">Save</button>
                          </form>
                        ) : (
                          <>
                            <span className="text-lg font-extrabold">{selectedPet.nickname}</span>
                            {!readOnly && (
                              <button
                                onClick={() => { setRenamingId(selectedPet.id); setRenameDraft(selectedPet.nickname); }}
                                className="p-1 text-[var(--text-faint)] hover:text-[var(--text)] cursor-pointer"
                                title="Rename pet"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {PET_SPECIES_MAP[selectedPet.species].name} · {selectedPet.location === "screen" ? "🟢 On Screen" : "🏠 Resting in Pet House"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Needs Bars */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Hunger", val: liveSelected.hunger, color: "bg-amber-400" },
                    { label: "Mood", val: liveSelected.mood, color: "bg-pink-400" },
                    { label: "Energy", val: liveSelected.energy, color: "bg-sky-400" }
                  ].map((bar) => (
                    <div key={bar.label} className="p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                      <div className="flex justify-between text-[11px] font-bold mb-1">
                        <span className="text-[var(--text-muted)]">{bar.label}</span>
                        <span>{bar.val}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${bar.color}`} style={{ width: `${bar.val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Care Controls */}
                {!readOnly && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handlePetAction(selectedPet.id)}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-pink-500/20 border border-pink-500/40 text-pink-200 hover:bg-pink-500/30 cursor-pointer flex items-center gap-1.5"
                    >
                      <Heart className="w-3.5 h-3.5" /> Pet
                    </button>
                    <button
                      onClick={() => handlePlay(selectedPet)}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-sky-500/20 border border-sky-500/40 text-sky-200 hover:bg-sky-500/30 cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Play
                    </button>
                    <button
                      onClick={() => handleRest(selectedPet)}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-purple-500/20 border border-purple-500/40 text-purple-200 hover:bg-purple-500/30 cursor-pointer flex items-center gap-1.5"
                    >
                      <Moon className="w-3.5 h-3.5" /> Nap
                    </button>
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                      <select
                        className="bg-transparent text-xs font-semibold px-2 py-1 outline-none"
                        value={selectedTreat}
                        onChange={(e) => setSelectedTreat(e.target.value as PetTreatId)}
                      >
                        {PET_TREATS.map((t) => (
                          <option key={t.id} value={t.id} className="bg-[var(--surface-solid)]">
                            {t.icon} {t.name} ({myPetState?.treatInventory?.[t.id] || 0})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleFeed(selectedPet)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer inline-flex items-center gap-1"
                      >
                        <Utensils className="w-3 h-3" /> Feed
                      </button>
                    </div>
                  </div>
                )}

                {/* Equip 3D Accessories */}
                {!readOnly && (myPetState?.ownedAccessories.length || 0) > 0 && (
                  <div className="pt-2 border-t border-[var(--border)]">
                    <div className="text-[11px] font-bold text-[var(--text-muted)] mb-2">Wearable 3D Gear on {selectedPet.nickname}:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {PET_ACCESSORIES.filter((a) => myPetState?.ownedAccessories.includes(a.id)).map((acc) => {
                        const worn = selectedPet.accessories?.includes(acc.id);
                        return (
                          <button
                            key={acc.id}
                            onClick={() => toggleAccessoryOnPet(selectedPet.id, acc.id)}
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${worn ? "bg-amber-400/20 border-amber-400/50 text-amber-200" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]"}`}
                          >
                            {acc.icon} {acc.name} {worn ? "✓" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Owned Pet Roster Selector */}
          <div className="glass-card p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Roster ({ownedPets.length})
            </div>
            {ownedPets.length === 0 ? (
              <div className="text-xs text-[var(--text-faint)]">No pets yet.</div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {ownedPets.map((p) => {
                  const sel = selectedPet?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPetId(p.id)}
                      className={`w-full flex items-center justify-between gap-2 p-2 rounded-xl border text-left cursor-pointer transition ${sel ? "bg-sky-500/15 border-sky-500/40" : "bg-[var(--surface-2)] border-[var(--border)] hover:bg-[var(--surface-hover)]"}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xl">{PET_SPECIES_MAP[p.species].icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{p.nickname}</div>
                          <div className="text-[10px] text-[var(--text-faint)]">
                            {p.location === "screen" ? "On Screen" : "Pet House"}
                          </div>
                        </div>
                      </div>
                      {petState?.primaryPetId === p.id && <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== PET HOUSE MANAGER ===================== */}
      {innerTab === "house" && !readOnly && (
        <div className="glass-card p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-base font-extrabold flex items-center gap-2">
                <Home className="w-4 h-4 text-amber-300" /> Pet House Manager
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Choose which animals stay out on your screen and which rest inside the Pet House (recovers energy faster!).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAllLocations("screen")}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-pointer"
              >
                Bring All Out
              </button>
              <button
                onClick={() => setAllLocations("house")}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer"
              >
                Send All Home
              </button>
            </div>
          </div>

          {ownedPets.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)] py-4">Claim your free starter pet first!</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ownedPets.map((p) => {
                const live = computeLivePetStats(p);
                const isPrimary = myPetState?.primaryPetId === p.id;
                return (
                  <div key={p.id} className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-3xl">{PET_SPECIES_MAP[p.species].icon}</div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold truncate">{p.nickname}</div>
                        <div className="text-[11px] text-[var(--text-faint)]">
                          Hunger {live.hunger}% · Mood {live.mood}% · Energy {live.energy}%
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="inline-flex rounded-lg overflow-hidden border border-[var(--border-strong)] text-[11px] font-bold">
                        <button
                          onClick={() => toggleLocation(p.id, "screen")}
                          className={`px-2.5 py-1 cursor-pointer ${p.location === "screen" ? "bg-emerald-500 text-slate-950" : "bg-[var(--surface-solid)] text-[var(--text-muted)]"}`}
                        >
                          Screen
                        </button>
                        <button
                          onClick={() => toggleLocation(p.id, "house")}
                          className={`px-2.5 py-1 cursor-pointer ${p.location === "house" ? "bg-amber-400 text-slate-950" : "bg-[var(--surface-solid)] text-[var(--text-muted)]"}`}
                        >
                          House
                        </button>
                      </div>
                      <button
                        onClick={() => {
                          onUpdate((s) => { ensurePartnerPets(s, active).primaryPetId = p.id; });
                          onToast(`${p.nickname} set as Primary corner companion!`);
                        }}
                        className={`text-[10px] font-bold cursor-pointer ${isPrimary ? "text-amber-300" : "text-[var(--text-faint)] hover:text-[var(--text)]"}`}
                      >
                        {isPrimary ? "★ Primary Companion" : "☆ Set as Primary"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== SHOP ===================== */}
      {innerTab === "shop" && !readOnly && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {([
              { id: "pets", label: "🐾 3D Pets" },
              { id: "treats", label: "🍪 Treats (Cash)" },
              { id: "gear", label: "🕶️ 3D Gear" },
              { id: "rooms", label: "🏡 3D Rooms" },
              { id: "duo", label: "☕ Chai Ticket" }
            ] as const).map((c) => (
              <button
                key={c.id}
                onClick={() => setShopCat(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${shopCat === c.id ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]"}`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {shopCat === "pets" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PET_SPECIES.map((sp) => {
                const alreadyOwned = (myPetState?.ownedPets || []).filter((p) => p.species === sp.id).length;
                const freeEligible = !myPetState?.starterClaimed && sp.starterOption;
                return (
                  <div key={sp.id} className="glass-card p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-3xl">{sp.icon}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10" style={{ color: sp.accent }}>
                          {sp.rarity}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold">{sp.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{sp.tagline}</div>
                      {alreadyOwned > 0 && (
                        <div className="text-[10px] font-bold text-emerald-300 mt-1">Owned: {alreadyOwned}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setPreviewSpecies(sp.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[var(--surface-2)] border border-[var(--border-strong)] cursor-pointer"
                      >
                        3D
                      </button>
                      {freeEligible ? (
                        <button
                          onClick={() => claimStarter(sp.id as "squirrel" | "mouse")}
                          className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          FREE ₹0
                        </button>
                      ) : (
                        <button
                          onClick={() => buyPet(sp.id)}
                          disabled={bankBal < sp.price}
                          className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-500 text-slate-950 disabled:opacity-40 cursor-pointer"
                        >
                          {formatINR(sp.price)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {shopCat === "treats" && (
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs flex items-center justify-between gap-2 flex-wrap">
                <span>Treats are bought with <strong>ATM Wallet Cash</strong> (Current Cash: <strong>{formatINR(walletCash)}</strong>).</span>
                <button onClick={onGoToBank} className="font-bold text-amber-300 underline cursor-pointer">
                  Withdraw Cash at ATM →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PET_TREATS.map((tr) => (
                  <div key={tr.id} className="glass-card p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-3xl">{tr.icon}</span>
                        <span className="text-[10px] font-bold text-sky-300">Owned: {myPetState?.treatInventory?.[tr.id] || 0}</span>
                      </div>
                      <div className="text-sm font-extrabold mt-1">{tr.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{tr.desc}</div>
                    </div>
                    <button
                      onClick={() => buyTreat(tr.id)}
                      disabled={walletCash < tr.priceCash}
                      className="w-full py-1.5 rounded-lg text-xs font-extrabold bg-amber-400 text-slate-950 disabled:opacity-40 cursor-pointer"
                    >
                      Buy ×2 · {formatINR(tr.priceCash)} Cash
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {shopCat === "gear" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PET_ACCESSORIES.map((acc) => {
                const owned = myPetState?.ownedAccessories.includes(acc.id);
                return (
                  <div key={acc.id} className="glass-card p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{acc.icon}</span>
                      <div>
                        <div className="text-sm font-extrabold">{acc.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{acc.desc}</div>
                      </div>
                    </div>
                    {owned ? (
                      <span className="text-xs font-bold text-emerald-300 shrink-0">Owned ✓</span>
                    ) : (
                      <button
                        onClick={() => buyAccessory(acc.id)}
                        disabled={bankBal < acc.price}
                        className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-500 text-slate-950 disabled:opacity-40 shrink-0 cursor-pointer"
                      >
                        {formatINR(acc.price)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {shopCat === "rooms" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PET_ROOMS.map((rm) => {
                const owned = myPetState?.ownedRooms.includes(rm.id);
                const activeRm = myPetState?.activeRoom === rm.id;
                return (
                  <div key={rm.id} className="glass-card p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border border-white/15 shrink-0"
                        style={{ background: `linear-gradient(135deg, ${rm.skyTop}, ${rm.skyBottom})` }}
                      >
                        {rm.icon}
                      </div>
                      <div>
                        <div className="text-sm font-extrabold">{rm.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{rm.desc}</div>
                      </div>
                    </div>
                    {activeRm ? (
                      <span className="text-xs font-bold text-sky-300 shrink-0">Active ✓</span>
                    ) : (
                      <button
                        onClick={() => buyRoom(rm.id)}
                        disabled={!owned && bankBal < rm.price}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold shrink-0 cursor-pointer disabled:opacity-40 ${owned ? "bg-[var(--surface-2)] border border-[var(--border-strong)]" : "bg-emerald-500 text-slate-950"}`}
                      >
                        {owned ? "Equip" : formatINR(rm.price)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {shopCat === "duo" && (
            <div className="glass-card p-5 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                  <Coffee className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <div className="text-base font-extrabold">Redeemable Chai Break Ticket</div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Sends an instant live ping to {PARTNERS[partner].name}: &ldquo;You owe me a chai break right now!&rdquo;
                  </p>
                </div>
              </div>
              <button
                onClick={buyChaiTicket}
                disabled={bankBal < CHAI_TICKET_PRICE}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-400 text-slate-950 disabled:opacity-40 cursor-pointer"
              >
                Send Ticket · {formatINR(CHAI_TICKET_PRICE)}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
