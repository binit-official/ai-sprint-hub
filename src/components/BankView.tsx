import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  Check,
  CreditCard,
  Gift,
  HandCoins,
  Landmark,
  Receipt,
  Send,
  Wallet,
  X
} from "lucide-react";
import { PARTNERS } from "../data/curriculum";
import {
  buildBankSmsText,
  createDefaultBankState,
  ensureBank,
  formatINR,
  getStreakMultiplier,
  isIncomingTx,
  PAY_RATES,
  pushBankTx
} from "../lib/bank";
import { uid } from "../lib/store";
import type { LiveEvent } from "../lib/presence";
import type { BankTxKind, LoanAgreement, PartnerId, SprintState, ViewId } from "../types";

export interface BankSmsAlert {
  id: string;
  incoming: boolean;
  text: string;
  ref: string;
  createdAt: string;
}

type EmitFn = (kind: LiveEvent["kind"], title: string, detail: string, targetView?: ViewId, sourceId?: string) => void;

/* ==================== TOPBAR ₹ BALANCE PILL ==================== */
export function BankBalanceHeaderPill({
  balance,
  onOpenBank
}: {
  balance: number;
  onOpenBank: () => void;
}) {
  return (
    <button
      onClick={onOpenBank}
      className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11.5px] font-mono font-extrabold border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer transition"
      title="Open Sprint Bank (₹ INR), ATM, Gifts & Passbook"
    >
      <Landmark className="w-3 h-3" />
      <span>{formatINR(balance)}</span>
    </button>
  );
}

/* ==================== REALISTIC BANK SMS ALERT POP-UP ==================== */
export function BankSmsStack({
  alerts,
  onDismiss
}: {
  alerts: BankSmsAlert[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-16 right-4 z-[55] flex flex-col gap-2 w-[min(350px,calc(100vw-2rem))] pointer-events-none">
      <AnimatePresence>
        {alerts.slice(0, 2).map((al) => (
          <motion.div
            key={al.id}
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.95 }}
            className="pointer-events-auto rounded-2xl p-3 shadow-2xl border backdrop-blur-xl bg-[#07130f]/95 space-y-1"
            style={{
              borderColor: al.incoming ? "rgba(52,211,153,0.55)" : "rgba(251,191,36,0.5)"
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-extrabold uppercase tracking-wider" style={{ color: al.incoming ? "#34d399" : "#fbbf24" }}>
                <Landmark className="w-3 h-3" /> {al.incoming ? "VK-SBNK · CREDIT" : "VK-SBNK · DEBIT"}
              </span>
              <button onClick={() => onDismiss(al.id)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="text-[11.5px] font-medium text-slate-100 leading-snug">{al.text}</div>
            <div className="text-[9.5px] font-mono text-slate-400">Ref: {al.ref}</div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ==================== ATM TERMINAL MODAL ==================== */
function ATMModal({
  accountNo,
  bankBalance,
  walletCash,
  onClose,
  onExecute
}: {
  accountNo: string;
  bankBalance: number;
  walletCash: number;
  onClose: () => void;
  onExecute: (mode: "withdraw" | "deposit", amount: number) => { ref: string; newBank: number; newWallet: number } | null;
}) {
  const [mode, setMode] = useState<"withdraw" | "deposit">("withdraw");
  const [amountStr, setAmountStr] = useState("500");
  const [pin, setPin] = useState("");
  const [stage, setStage] = useState<"entry" | "processing" | "receipt">("entry");
  const [err, setErr] = useState("");
  const [receipt, setReceipt] = useState<{ mode: "withdraw" | "deposit"; amount: number; ref: string; newBank: number; newWallet: number } | null>(null);

  const pressDigit = (d: string) => {
    setErr("");
    if (d === "C") { setPin(""); return; }
    if (d === "⌫") { setPin((p) => p.slice(0, -1)); return; }
    if (pin.length < 4) setPin((p) => p + d);
  };

  const confirmATM = () => {
    const amt = Math.round(Number(amountStr));
    if (!Number.isFinite(amt) || amt <= 0) { setErr("Enter a valid ₹ amount."); return; }
    if (pin.length !== 4) { setErr("Enter any 4-digit ATM PIN."); return; }
    if (mode === "withdraw" && amt > bankBalance) { setErr(`Insufficient Bank balance (${formatINR(bankBalance)}).`); return; }
    if (mode === "deposit" && amt > walletCash) { setErr(`Insufficient Wallet Cash (${formatINR(walletCash)}).`); return; }

    setErr("");
    setStage("processing");
    window.setTimeout(() => {
      const res = onExecute(mode, amt);
      if (!res) { setStage("entry"); setErr("Transaction declined."); return; }
      setReceipt({ mode, amount: amt, ...res });
      setStage("receipt");
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-emerald-500/40 bg-[#081219] shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="flex items-center justify-between px-4 py-3 bg-emerald-950/60 border-b border-emerald-500/25">
          <div className="flex items-center gap-2">
            <Banknote className="w-4 h-4 text-emerald-400" />
            <span className="font-mono font-extrabold text-xs tracking-wider uppercase text-emerald-300">SPRINT BANK ATM</span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-4">
          {stage === "processing" && (
            <div className="py-12 text-center space-y-3">
              <div className="w-10 h-10 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin mx-auto" />
              <div className="font-mono text-xs text-emerald-300">
                {mode === "withdraw" ? "Verifying PIN… Dispensing Cash…" : "Counting Notes… Crediting A/C…"}
              </div>
            </div>
          )}

          {stage === "receipt" && receipt && (
            <div className="space-y-3">
              <div className="rounded-xl bg-white text-slate-900 p-4 font-mono text-[11.5px] space-y-1.5 shadow-inner border-2 border-dashed border-slate-300">
                <div className="text-center font-extrabold text-sm pb-1 border-b border-dashed border-slate-400">
                  SPRINT BANK ATM RECEIPT
                </div>
                <div className="flex justify-between"><span>A/C NO:</span><span>XXXX-XXXX-{accountNo}</span></div>
                <div className="flex justify-between"><span>REF NO:</span><span>{receipt.ref}</span></div>
                <div className="flex justify-between"><span>TYPE:</span><span>{receipt.mode === "withdraw" ? "CASH WITHDRAWAL" : "CASH DEPOSIT"}</span></div>
                <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-dashed border-slate-400">
                  <span>AMOUNT:</span><span>{formatINR(receipt.amount, true)}</span>
                </div>
                <div className="flex justify-between"><span>BANK BAL:</span><span>{formatINR(receipt.newBank, true)}</span></div>
                <div className="flex justify-between"><span>WALLET CASH:</span><span>{formatINR(receipt.newWallet, true)}</span></div>
                <div className="text-center text-[10px] text-slate-500 pt-2">Thank you for banking with Sprint Bank!</div>
              </div>
              <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer">
                Take Receipt &amp; Close
              </button>
            </div>
          )}

          {stage === "entry" && (
            <>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10">
                <button
                  onClick={() => { setMode("withdraw"); setErr(""); }}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${mode === "withdraw" ? "bg-emerald-500 text-slate-950" : "text-slate-300"}`}
                >
                  Withdraw
                </button>
                <button
                  onClick={() => { setMode("deposit"); setErr(""); }}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${mode === "deposit" ? "bg-sky-500 text-slate-950" : "text-slate-300"}`}
                >
                  Deposit
                </button>
              </div>

              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Bank: <b className="text-emerald-300">{formatINR(bankBalance)}</b></span>
                <span>Wallet Cash: <b className="text-amber-300">{formatINR(walletCash)}</b></span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[200, 500, 1000, 2000].map((v) => (
                  <button
                    key={v}
                    onClick={() => { setAmountStr(String(v)); setErr(""); }}
                    className={`py-1.5 rounded-lg text-[11px] font-mono font-bold border cursor-pointer ${amountStr === String(v) ? "bg-emerald-500/20 border-emerald-400 text-emerald-300" : "bg-white/5 border-white/10 text-slate-300"}`}
                  >
                    ₹{v}
                  </button>
                ))}
              </div>
              <input
                type="number"
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 font-mono text-sm text-white outline-none focus:border-emerald-400"
                placeholder="Enter ₹ amount"
                value={amountStr}
                onChange={(e) => { setAmountStr(e.target.value); setErr(""); }}
              />

              {/* PIN Display + Pad */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Enter any 4-digit PIN</span>
                  <span className="tracking-[0.4em] text-emerald-300 font-extrabold text-sm">
                    {"●".repeat(pin.length)}{"○".repeat(4 - pin.length)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {["1","2","3","4","5","6","7","8","9","C","0","⌫"].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => pressDigit(d)}
                      className="py-2 rounded-lg bg-white/10 hover:bg-white/20 font-mono font-bold text-sm cursor-pointer transition"
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {err && <div className="text-[11px] text-rose-400 font-semibold">{err}</div>}
              <button
                onClick={confirmATM}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                {mode === "withdraw" ? `Withdraw ${formatINR(Number(amountStr) || 0)} Cash` : `Deposit ${formatINR(Number(amountStr) || 0)} to Bank`}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ==================== UPI GIFT / MUTUAL LOAN MODAL ==================== */
function TransferModal({
  mode: initialMode,
  partnerName,
  bankBalance,
  onClose,
  onGift,
  onProposeLoan
}: {
  mode: "gift" | "loan";
  partnerName: string;
  bankBalance: number;
  onClose: () => void;
  onGift: (amount: number, note: string) => boolean;
  onProposeLoan: (amount: number, reason: string, dueLabel: string) => void;
}) {
  const [mode, setMode] = useState<"gift" | "loan">(initialMode);
  const [amountStr, setAmountStr] = useState("500");
  const [note, setNote] = useState("");
  const [dueLabel, setDueLabel] = useState("Day 14");
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(amountStr));
    if (!Number.isFinite(amt) || amt <= 0) { setErr("Enter a valid ₹ amount."); return; }
    if (amt > bankBalance) { setErr(`Insufficient Bank balance (${formatINR(bankBalance)}).`); return; }
    if (mode === "gift") {
      if (onGift(amt, note.trim() || "UPI Gift")) onClose();
    } else {
      onProposeLoan(amt, note.trim() || "Sprint Loan", dueLabel.trim());
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <div>
            <h2 className="font-extrabold text-sm">UPI Transfer → {partnerName}</h2>
            <p className="text-[11px] text-[var(--text-faint)]">Available Bank Bal: <b>{formatINR(bankBalance)}</b></p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[var(--surface-hover)] cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("gift")}
              className="p-2.5 rounded-xl border text-left cursor-pointer"
              style={mode === "gift" ? { background: "var(--green-soft)", borderColor: "var(--green)" } : { background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <div className="text-xs font-extrabold">🎁 Gift (Instant)</div>
              <div className="text-[10.5px] text-[var(--text-muted)]">No repayment needed</div>
            </button>
            <button
              type="button"
              onClick={() => setMode("loan")}
              className="p-2.5 rounded-xl border text-left cursor-pointer"
              style={mode === "loan" ? { background: "var(--amber-soft)", borderColor: "var(--amber)" } : { background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              <div className="text-xs font-extrabold">🤝 Lend (Loan)</div>
              <div className="text-[10.5px] text-[var(--text-muted)]">Needs partner OK</div>
            </button>
          </div>

          <div className="flex gap-1.5">
            {[200, 500, 1000, 2500].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => { setAmountStr(String(v)); setErr(""); }}
                className="flex-1 py-1.5 rounded-lg text-xs font-mono font-bold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer hover:border-emerald-400"
              >
                ₹{v}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Amount (₹)</label>
            <input type="number" className="input-ui font-mono text-sm" value={amountStr} onChange={(e) => { setAmountStr(e.target.value); setErr(""); }} />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Note / Reason</label>
            <input className="input-ui text-xs" placeholder={mode === "gift" ? "e.g. 'Chai treat / Great explanation!'" : "e.g. 'For adopting Byte Cat'"} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {mode === "loan" && (
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Due Target (optional)</label>
              <input className="input-ui text-xs" placeholder="e.g. Day 14" value={dueLabel} onChange={(e) => setDueLabel(e.target.value)} />
            </div>
          )}
          {err && <div className="text-xs text-rose-400 font-semibold">{err}</div>}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-[var(--border)] bg-[var(--bg-elev)]/50">
          <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer">Cancel</button>
          <button type="submit" className="btn-brand inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
            <Send className="w-3.5 h-3.5" /> {mode === "gift" ? `Send ${formatINR(Number(amountStr) || 0)}` : `Offer Loan (${formatINR(Number(amountStr) || 0)})`}
          </button>
        </div>
      </motion.form>
    </div>
  );
}

/* ==================== MAIN SPRINT BANK VIEW ==================== */
export function BankView({
  state,
  streakDays,
  onUpdate,
  onToast,
  onEmitLive,
  onBankSms
}: {
  state: SprintState;
  streakDays: number;
  onUpdate: (fn: (s: SprintState) => void) => void;
  onToast: (msg: string) => void;
  onEmitLive?: EmitFn;
  onBankSms: (kind: BankTxKind, amount: number, title: string, ref: string, bal: number, wallet?: number) => void;
}) {
  const active: PartnerId = state.settings.activeUser;
  const partner: PartnerId = active === "binit" ? "arman" : "binit";
  const bank = state.bank || createDefaultBankState();
  const myAcc = bank.accounts[active];
  const partnerAcc = bank.accounts[partner];
  const mult = getStreakMultiplier(streakDays);

  const [atmOpen, setAtmOpen] = useState(false);
  const [transferMode, setTransferMode] = useState<"gift" | "loan" | null>(null);
  const [txFilter, setTxFilter] = useState<"all" | "credit" | "debit" | "atm" | "social">("all");
  const [repayDraft, setRepayDraft] = useState<Record<string, string>>({});

  const visibleTxs = useMemo(() => {
    return (bank.transactions || [])
      .filter((t) => t.user === active)
      .filter((t) => {
        if (txFilter === "credit") return isIncomingTx(t.kind);
        if (txFilter === "debit") return t.kind === "debit" || t.kind === "gift_out" || t.kind === "loan_out" || t.kind === "repay_out";
        if (txFilter === "atm") return t.kind === "atm_withdraw" || t.kind === "atm_deposit";
        if (txFilter === "social") return t.kind.startsWith("gift_") || t.kind.startsWith("loan_") || t.kind.startsWith("repay_");
        return true;
      })
      .slice(0, 60);
  }, [bank.transactions, active, txFilter]);

  const activeLoans = (bank.loans || []).filter((l) => l.status === "pending" || l.status === "active");

  const handleATM = (mode: "withdraw" | "deposit", amount: number) => {
    let created: { ref: string; newBank: number; newWallet: number } | null = null;
    onUpdate((s) => {
      const tx = pushBankTx(s, {
        user: active,
        kind: mode === "withdraw" ? "atm_withdraw" : "atm_deposit",
        amount,
        title: mode === "withdraw" ? "ATM Cash Withdrawal" : "ATM Cash Deposit"
      });
      if (tx) created = { ref: tx.ref, newBank: tx.balanceAfter, newWallet: tx.walletAfter };
    });
    if (!created) return null;
    const c = created as { ref: string; newBank: number; newWallet: number };
    onBankSms(mode === "withdraw" ? "atm_withdraw" : "atm_deposit", amount, mode === "withdraw" ? "ATM Cash Withdrawal" : "ATM Cash Deposit", c.ref, c.newBank, c.newWallet);
    return c;
  };

  const handleGift = (amount: number, note: string) => {
    if (amount > myAcc.bankBalance) return false;
    let outRef = "";
    let outBal = 0;
    onUpdate((s) => {
      const txOut = pushBankTx(s, { user: active, kind: "gift_out", amount, title: `UPI Gift to ${PARTNERS[partner].name}: ${note}` });
      if (!txOut) return;
      outRef = txOut.ref;
      outBal = txOut.balanceAfter;
      pushBankTx(s, { user: partner, kind: "gift_in", amount, title: `UPI Gift from ${PARTNERS[active].name}: ${note}` });
    });
    if (!outRef) return false;
    onBankSms("gift_out", amount, `Sent to ${PARTNERS[partner].name} (${note})`, outRef, outBal);
    onEmitLive?.("status", `🎁 ${PARTNERS[active].name} sent you ${formatINR(amount)}!`, `Credited via Sprint UPI — "${note}"`, "focus");
    onToast(`Sent ${formatINR(amount)} to ${PARTNERS[partner].name}!`);
    return true;
  };

  const handleProposeLoan = (amount: number, reason: string, dueLabel: string) => {
    const lid = uid("loan");
    onUpdate((s) => {
      const b = ensureBank(s);
      b.loans.unshift({
        id: lid,
        lender: active,
        borrower: partner,
        principal: amount,
        repaid: 0,
        reason,
        dueLabel,
        status: "pending",
        createdAt: new Date().toISOString()
      });
    });
    onEmitLive?.("status", `🤝 ${PARTNERS[active].name} offered you a ${formatINR(amount)} Loan`, `${reason}${dueLabel ? ` · Due: ${dueLabel}` : ""} — Accept in Sprint Bank!`, "focus", lid);
    onToast(`Loan offer sent to ${PARTNERS[partner].name}! Needs their approval.`);
  };

  const respondLoan = (loan: LoanAgreement, decision: "active" | "declined" | "cancelled") => {
    if (decision === "active" && loan.borrower !== active) return;
    if (decision === "active" && bank.accounts[loan.lender].bankBalance < loan.principal) {
      onToast(`${PARTNERS[loan.lender].name} no longer has enough Bank balance.`);
      return;
    }
    let bRef = "";
    let bBal = 0;
    onUpdate((s) => {
      const target = ensureBank(s).loans.find((x) => x.id === loan.id);
      if (!target) return;
      target.status = decision;
      target.resolvedAt = new Date().toISOString();
      if (decision === "active") {
        const txLend = pushBankTx(s, { user: loan.lender, kind: "loan_out", amount: loan.principal, title: `Loan to ${PARTNERS[loan.borrower].name}: ${loan.reason}` });
        if (!txLend) { target.status = "declined"; return; }
        const txBor = pushBankTx(s, { user: loan.borrower, kind: "loan_in", amount: loan.principal, title: `Loan from ${PARTNERS[loan.lender].name}: ${loan.reason}` });
        if (txBor) { bRef = txBor.ref; bBal = txBor.balanceAfter; }
      }
    });
    if (decision === "active" && bRef) {
      onBankSms("loan_in", loan.principal, `Loan credited from ${PARTNERS[loan.lender].name}`, bRef, bBal);
      onEmitLive?.("status", `🤝 ${PARTNERS[active].name} accepted ${formatINR(loan.principal)} Loan`, `${loan.reason}`, "focus", loan.id);
    } else {
      onToast(decision === "cancelled" ? "Loan offer cancelled." : "Loan declined.");
    }
  };

  const repayLoan = (loan: LoanAgreement, amtInput?: number) => {
    const remaining = loan.principal - loan.repaid;
    const amt = Math.min(remaining, Math.round(amtInput ?? remaining));
    if (amt <= 0 || amt > myAcc.bankBalance) {
      onToast(`Enter a valid amount up to ${formatINR(Math.min(remaining, myAcc.bankBalance))}.`);
      return;
    }
    let outRef = "";
    let outBal = 0;
    onUpdate((s) => {
      const target = ensureBank(s).loans.find((x) => x.id === loan.id);
      if (!target) return;
      const txOut = pushBankTx(s, { user: loan.borrower, kind: "repay_out", amount: amt, title: `Loan repayment to ${PARTNERS[loan.lender].name}` });
      if (!txOut) return;
      outRef = txOut.ref;
      outBal = txOut.balanceAfter;
      pushBankTx(s, { user: loan.lender, kind: "repay_in", amount: amt, title: `Loan repaid by ${PARTNERS[loan.borrower].name}` });
      target.repaid += amt;
      if (target.repaid >= target.principal) {
        target.status = "repaid";
        target.resolvedAt = new Date().toISOString();
      }
    });
    if (outRef) {
      onBankSms("repay_out", amt, `Loan repaid to ${PARTNERS[loan.lender].name}`, outRef, outBal);
      onEmitLive?.("status", `💸 ${PARTNERS[active].name} repaid ${formatINR(amt)}!`, `Loan repayment credited to your Sprint Bank A/C.`, "focus", loan.id);
      setRepayDraft((p) => ({ ...p, [loan.id]: "" }));
    }
  };

  return (
    <div className="space-y-5">
      {/* Metallic Debit Card + Balances */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-4">
        <div
          className="rounded-2xl p-6 text-white shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[210px] border border-white/15"
          style={{
            background: active === "binit"
              ? "linear-gradient(135deg, #06182c 0%, #0b3c5d 52%, #0d9488 100%)"
              : "linear-gradient(135deg, #1b0f35 0%, #4c1d95 55%, #0ea5e9 100%)"
          }}
        >
          <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[10.5px] font-mono uppercase tracking-[0.22em] opacity-80 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" /> SPRINT BANK INDIA
              </div>
              <div className="text-3xl font-extrabold font-mono mt-2 tracking-tight">
                {formatINR(myAcc.bankBalance, true)}
              </div>
              <div className="text-[10.5px] opacity-75 font-mono">Available Bank Balance</div>
            </div>
            <CreditCard className="w-8 h-8 opacity-75" />
          </div>

          <div className="flex items-end justify-between gap-2 pt-5 flex-wrap">
            <div>
              <div className="font-mono text-sm tracking-[0.2em] opacity-90">
                **** **** **** {myAcc.accountNo}
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider mt-1">
                {PARTNERS[active].name} · <span className="font-mono opacity-75">IFSC {myAcc.ifsc}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider opacity-75 font-mono">Multiplier</div>
              <div className="text-sm font-extrabold font-mono text-amber-300">{mult}× ({streakDays}d)</div>
            </div>
          </div>
        </div>

        {/* Wallet Cash + Earned/Spent + Actions */}
        <div className="glass-card p-5 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="surface-inset p-3">
              <div className="text-[10.5px] font-bold uppercase text-[var(--text-faint)] flex items-center gap-1">
                <Wallet className="w-3 h-3 text-amber-400" /> ATM Cash
              </div>
              <div className="text-lg font-extrabold font-mono text-amber-300 mt-0.5">{formatINR(myAcc.walletCash)}</div>
            </div>
            <div className="surface-inset p-3">
              <div className="text-[10.5px] font-bold uppercase text-[var(--text-faint)] flex items-center gap-1">
                <Building2 className="w-3 h-3 text-sky-400" /> {PARTNERS[partner].name} Bal
              </div>
              <div className="text-lg font-extrabold font-mono mt-0.5" style={{ color: partner === "binit" ? "var(--binit)" : "var(--arman)" }}>
                {formatINR(partnerAcc.bankBalance)}
              </div>
            </div>
            <div className="surface-inset p-3">
              <div className="text-[10.5px] font-bold uppercase text-[var(--text-faint)]">Total Earned</div>
              <div className="text-base font-extrabold font-mono text-emerald-400 mt-0.5">{formatINR(myAcc.totalEarned)}</div>
            </div>
            <div className="surface-inset p-3">
              <div className="text-[10.5px] font-bold uppercase text-[var(--text-faint)]">Total Spent</div>
              <div className="text-base font-extrabold font-mono text-rose-300 mt-0.5">{formatINR(myAcc.totalSpent)}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button onClick={() => setAtmOpen(true)} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 cursor-pointer">
              <Banknote className="w-3.5 h-3.5" /> ATM
            </button>
            <button onClick={() => setTransferMode("gift")} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 cursor-pointer">
              <Gift className="w-3.5 h-3.5" /> Gift ₹
            </button>
            <button onClick={() => setTransferMode("loan")} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 cursor-pointer">
              <HandCoins className="w-3.5 h-3.5" /> Lend
            </button>
          </div>
        </div>
      </div>

      {/* Active & Pending Loans */}
      {activeLoans.length > 0 && (
        <section className="glass-card p-5 space-y-3" style={{ borderColor: "rgba(251,191,36,0.4)" }}>
          <h3 className="font-bold text-sm flex items-center gap-1.5">
            <HandCoins className="w-4 h-4 text-amber-400" /> Loans &amp; Agreements ({activeLoans.length})
          </h3>
          <div className="space-y-2.5">
            {activeLoans.map((l) => {
              const isBorrower = l.borrower === active;
              const isLender = l.lender === active;
              const rem = l.principal - l.repaid;
              const pct = Math.round((l.repaid / Math.max(1, l.principal)) * 100);
              return (
                <div key={l.id} className="surface-inset p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="text-xs space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold">{PARTNERS[l.lender].name} → {PARTNERS[l.borrower].name}</span>
                        <span className="font-mono font-extrabold text-amber-300">{formatINR(l.principal)}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">
                          {l.status === "pending" ? "Pending Approval" : `Due ${l.dueLabel || "Anytime"}`}
                        </span>
                      </div>
                      <div className="text-[var(--text-muted)]">{l.reason}</div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {l.status === "pending" && isBorrower && (
                        <>
                          <button onClick={() => respondLoan(l, "active")} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 cursor-pointer"><Check className="w-3 h-3" /> Accept</button>
                          <button onClick={() => respondLoan(l, "declined")} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--surface-solid)] border border-[var(--border)] cursor-pointer">Decline</button>
                        </>
                      )}
                      {l.status === "pending" && isLender && (
                        <button onClick={() => respondLoan(l, "cancelled")} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-solid)] border border-[var(--border)] cursor-pointer">Cancel</button>
                      )}
                    </div>
                  </div>

                  {l.status === "active" && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span>Repaid: {formatINR(l.repaid)} / {formatINR(l.principal)} ({pct}%)</span>
                        <span className="text-amber-300">Remaining: {formatINR(rem)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      {isBorrower && (
                        <div className="flex items-center gap-2 flex-wrap pt-1">
                          <input
                            type="number"
                            className="input-ui text-xs py-1 px-2.5 w-28 font-mono"
                            placeholder={`${rem}`}
                            value={repayDraft[l.id] || ""}
                            onChange={(e) => setRepayDraft((p) => ({ ...p, [l.id]: e.target.value }))}
                          />
                          <button
                            onClick={() => repayLoan(l, Number(repayDraft[l.id]) || rem)}
                            className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 cursor-pointer"
                          >
                            Repay
                          </button>
                          <button
                            onClick={() => repayLoan(l, rem)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer"
                          >
                            Repay Full ({formatINR(rem)})
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Earning Rates Legend */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--text-faint)]">How You Earn ₹ (Active Streak Bonus: {mult}×)</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px]">
          {[
            ["Study (10m)", `₹${PAY_RATES.studyPerMin * 10}`],
            ["50m Pomodoro Bonus", `+${formatINR(PAY_RATES.pomodoro50Bonus)}`],
            ["Topic Covered", formatINR(PAY_RATES.topicDone)],
            ["Partner Verified ✓", formatINR(PAY_RATES.topicVerified)],
            ["Program Done", formatINR(PAY_RATES.programDone)],
            ["Proof + Bug Post", formatINR(PAY_RATES.proofSubmitted)],
            ["Daily Test ≥80%", formatINR(PAY_RATES.testPass80)],
            ["PR Merged / Doubt", `${formatINR(PAY_RATES.prMerged)} / ${formatINR(PAY_RATES.doubtResolved)}`]
          ].map(([k, v]) => (
            <div key={k} className="surface-inset px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)] truncate">{k}</span>
              <span className="font-mono font-bold text-emerald-400 shrink-0">{v}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Passbook / Statement */}
      <section className="glass-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-sm flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-emerald-400" /> Passbook Statement — A/C XX{myAcc.accountNo}
          </h3>
          <div className="inline-flex gap-1 p-0.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-wrap">
            {([["all","All"],["credit","Credits"],["debit","Debits"],["atm","ATM"],["social","Gifts & Loans"]] as const).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setTxFilter(k)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${txFilter === k ? "bg-[var(--surface-solid)] text-[var(--text)]" : "text-[var(--text-faint)]"}`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[var(--border)] max-h-[380px] overflow-y-auto">
          {visibleTxs.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-faint)]">No transactions in this filter yet.</div>
          ) : (
            visibleTxs.map((t) => {
              const inc = isIncomingTx(t.kind) || t.kind === "atm_deposit";
              const isAtm = t.kind === "atm_withdraw" || t.kind === "atm_deposit";
              return (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: isAtm ? "rgba(251,191,36,0.14)" : inc ? "rgba(52,211,153,0.14)" : "rgba(251,113,133,0.14)",
                        color: isAtm ? "#fbbf24" : inc ? "#34d399" : "#fb7185"
                      }}
                    >
                      {isAtm ? <Banknote className="w-4 h-4" /> : inc ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{t.title}</div>
                      <div className="text-[10px] font-mono text-[var(--text-faint)]">
                        {t.ref} · {new Date(t.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-extrabold" style={{ color: inc ? "#34d399" : "#fb7185" }}>
                      {inc ? "+" : "-"}{formatINR(t.amount)}
                    </div>
                    <div className="text-[10px] font-mono text-[var(--text-faint)]">
                      Bal {formatINR(t.balanceAfter)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {atmOpen && (
        <ATMModal
          accountNo={myAcc.accountNo}
          bankBalance={myAcc.bankBalance}
          walletCash={myAcc.walletCash}
          onClose={() => setAtmOpen(false)}
          onExecute={handleATM}
        />
      )}

      {transferMode && (
        <TransferModal
          mode={transferMode}
          partnerName={PARTNERS[partner].name}
          bankBalance={myAcc.bankBalance}
          onClose={() => setTransferMode(null)}
          onGift={handleGift}
          onProposeLoan={handleProposeLoan}
        />
      )}
    </div>
  );
}

export { buildBankSmsText };
