import { useMemo } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { PET_SPECIES_MAP, computeLivePetStats, getActiveScreenPets } from "../lib/pets";
import { PetStage3D, toStageSpecs } from "./PetStage3D";
import type { PartnerId, SprintState } from "../types";

export function FloatingPetDock({
  state,
  studying,
  hiddenOnPetsView,
  onToggleMinimize,
  onOpenPets,
  onPetClicked
}: {
  state: SprintState;
  studying: boolean;
  hiddenOnPetsView: boolean;
  onToggleMinimize: () => void;
  onOpenPets: () => void;
  onPetClicked: (petId: string) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const petState = state.pets?.[active];
  const screenPets = useMemo(() => getActiveScreenPets(petState), [petState]);

  // Show primary pet first (max 2 side-by-side in the compact corner dock for crisp legibility)
  const dockPets = useMemo(() => {
    if (screenPets.length === 0) return [];
    const primary = screenPets.find((p) => p.id === petState?.primaryPetId);
    if (!primary) return screenPets.slice(0, 2);
    const others = screenPets.filter((p) => p.id !== primary.id);
    return [primary, ...others].slice(0, 2);
  }, [screenPets, petState?.primaryPetId]);

  const specs = useMemo(
    () => toStageSpecs(dockPets, (p) => computeLivePetStats(p).isSleepy),
    [dockPets]
  );

  // Don't clutter screen before adopting a pet, when all sent to Pet House, or when viewing main 3D Habitat
  if (hiddenOnPetsView || dockPets.length === 0) return null;

  if (petState?.dockMinimized) {
    return (
      <button
        onClick={onToggleMinimize}
        className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[var(--surface-solid)]/90 border border-[var(--border-strong)] shadow-xl backdrop-blur-md text-xs font-bold hover:bg-[var(--surface-hover)] cursor-pointer"
        title="Show 3D companion"
      >
        <span className="text-base">{PET_SPECIES_MAP[dockPets[0].species].icon}</span>
        <span>{screenPets.length} {screenPets.length === 1 ? "Pet" : "Pets"}</span>
        <Maximize2 className="w-3 h-3 text-[var(--text-faint)]" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-30 w-[164px] rounded-2xl bg-slate-950/70 border border-white/15 backdrop-blur-md shadow-2xl overflow-hidden hidden sm:block">
      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-white/10">
        <button
          onClick={onOpenPets}
          className="text-[10px] font-extrabold text-sky-300 hover:text-sky-200 truncate cursor-pointer"
          title="Open 3D Habitat & Shop"
        >
          {PET_SPECIES_MAP[dockPets[0].species].icon} {dockPets[0].nickname}
          {screenPets.length > 1 ? ` +${screenPets.length - 1}` : ""}
        </button>
        <button
          onClick={onToggleMinimize}
          className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
          title="Minimize companion"
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      </div>
      <div className="h-[132px] w-full">
        <PetStage3D
          pets={specs}
          roomId={petState?.activeRoom || "desk"}
          studying={studying}
          compact
          selectedPetId={dockPets[0].id}
          onClickPet={onPetClicked}
        />
      </div>
      {studying && (
        <div className="px-2 py-0.5 bg-sky-500/20 text-[9px] font-bold text-sky-200 text-center border-t border-sky-400/25">
          Studying with you 💻
        </div>
      )}
    </div>
  );
}
