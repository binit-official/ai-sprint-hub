import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, Calendar, HelpCircle, Briefcase, Laptop, MessageSquareText, Mic, Rocket, Search, Upload } from "lucide-react";
import { DAYS } from "../data/curriculum";
import { formatShortDate } from "../lib/dates";
import type { ViewId } from "../types";

interface Props {
  open: boolean;
  startDate: string;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
  onSelectDay: (idx: number) => void;
  onOpenProof: () => void;
  onOpenDoubt: () => void;
}

interface CmdItem {
  id: string;
  label: string;
  hint: string;
  group: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette({ open, startDate, onClose, onNavigate, onSelectDay, onOpenProof, onOpenDoubt }: Props) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const items = useMemo<CmdItem[]>(() => {
    const actions: CmdItem[] = [
      { id: "act-setup", label: "Open VS Code & Jupyter Setup Lab", hint: "16 Extensions", group: "Quick Actions", icon: <Laptop className="w-4 h-4" />, run: () => onNavigate("setup") },
      { id: "act-slate", label: "Open Shared Slate & Message Box", hint: "Joint Notes", group: "Quick Actions", icon: <MessageSquareText className="w-4 h-4" />, run: () => onNavigate("slate") },
      { id: "act-projects", label: "Open Projects & Agents (Resume Builds)", hint: "6 Blueprints", group: "Quick Actions", icon: <Rocket className="w-4 h-4" />, run: () => onNavigate("projects") },
      { id: "act-proof", label: "Submit My Daily Proof", hint: "Share Work", group: "Quick Actions", icon: <Upload className="w-4 h-4" />, run: onOpenProof },
      { id: "act-doubt", label: "Raise a Doubt", hint: "Q&A Board", group: "Quick Actions", icon: <HelpCircle className="w-4 h-4" />, run: onOpenDoubt },
      { id: "act-tb", label: "Open Jumbled Daily Test & Teach-Back", hint: "30m Console", group: "Quick Actions", icon: <Mic className="w-4 h-4" />, run: () => onNavigate("teachback") },
      { id: "act-jobs", label: "Open Job Hub & Metrics", hint: "Apps + Charts", group: "Quick Actions", icon: <Briefcase className="w-4 h-4" />, run: () => onNavigate("jobs") },
      { id: "act-rm", label: "Open 31-Day Roadmap & Checklist", hint: "Heatmap", group: "Quick Actions", icon: <BookOpen className="w-4 h-4" />, run: () => onNavigate("roadmap") }
    ];
    const dayItems: CmdItem[] = DAYS.map((d, idx) => ({
      id: `day-${d.id}`,
      label: `${d.code} (${formatShortDate(startDate, idx)}): ${d.title}`,
      hint: d.phase,
      group: "Jump to Day",
      icon: <Calendar className="w-4 h-4 opacity-70" />,
      run: () => {
        onSelectDay(idx);
        onNavigate("today");
      }
    }));
    return [...actions, ...dayItems];
  }, [onNavigate, onOpenDoubt, onOpenProof, onSelectDay, startDate]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter((i) => `${i.label} ${i.hint} ${i.group}`.toLowerCase().includes(q)).slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, activeIdx, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)]"
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
              <Search className="w-4 h-4 text-[var(--text-faint)]" />
              <input
                autoFocus
                className="w-full bg-transparent outline-none text-sm text-[var(--text)] placeholder:text-[var(--text-faint)]"
                placeholder="Jump to any day, switch partner, or trigger an action..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-faint)] border border-[var(--border)]">ESC</kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-sm text-[var(--text-faint)]">No matches found.</div>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.id}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => { item.run(); onClose(); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition ${
                      idx === activeIdx ? "bg-[var(--surface-hover)] text-[var(--text)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {item.icon}
                    <span className="flex-1 truncate font-medium">{item.label}</span>
                    <span className="text-[11px] text-[var(--text-faint)] shrink-0">{item.hint}</span>
                    {idx === activeIdx && <ArrowRight className="w-3.5 h-3.5 text-[var(--binit)]" />}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
