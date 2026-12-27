import type { BankTransaction, BankTxKind, PartnerId, SprintBankState, SprintState } from "../types";

export const PAY_RATES = {
  studyPerMin: 15,         // ₹150 per 10 min = ₹900/hr focused study
  pomodoro50Bonus: 400,    // +₹400 extra for finishing a 50m+ Deep Work block
  topicDone: 300,          // ₹300 per topic checked
  topicVerified: 500,      // +₹500 bonus to teacher when partner marks ✓ Understood
  programDone: 600,        // ₹600 per shared program completed
  proofSubmitted: 1000,    // ₹1,000 per proof + bug log
  testPass80: 1500,        // ₹1,500 for ≥80% daily test
  testPass50: 800,         // ₹800 for ≥50% daily test
  doubtResolved: 400,      // ₹400 for resolving a doubt
  prMerged: 750,           // ₹750 for merged real GitHub PR
  openingBonus: 500        // ₹500 opening welcome deposit
};

export function formatINR(amount: number, decimals = false): string {
  const n = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0
  }).format(n);
}

export function generateBankRef(): string {
  return `SBNK${Math.floor(100000 + Math.random() * 899999)}`;
}

export function getStreakMultiplier(streakDays: number): number {
  if (streakDays >= 21) return 2.0;
  if (streakDays >= 14) return 1.5;
  if (streakDays >= 7) return 1.25;
  if (streakDays >= 3) return 1.1;
  return 1.0;
}

export function createDefaultBankState(): SprintBankState {
  const nowIso = new Date().toISOString();
  return {
    accounts: {
      binit: {
        accountNo: "4821",
        ifsc: "SBNK0003101",
        bankBalance: PAY_RATES.openingBonus,
        walletCash: 0,
        totalEarned: PAY_RATES.openingBonus,
        totalSpent: 0
      },
      arman: {
        accountNo: "7392",
        ifsc: "SBNK0003101",
        bankBalance: PAY_RATES.openingBonus,
        walletCash: 0,
        totalEarned: PAY_RATES.openingBonus,
        totalSpent: 0
      }
    },
    transactions: [
      {
        id: "tx_welcome_binit",
        user: "binit",
        kind: "credit",
        amount: PAY_RATES.openingBonus,
        balanceAfter: PAY_RATES.openingBonus,
        walletAfter: 0,
        title: "Sprint Bank Opening Bonus",
        ref: "SBNK000001",
        sourceKey: "opening_binit",
        createdAt: nowIso
      },
      {
        id: "tx_welcome_arman",
        user: "arman",
        kind: "credit",
        amount: PAY_RATES.openingBonus,
        balanceAfter: PAY_RATES.openingBonus,
        walletAfter: 0,
        title: "Sprint Bank Opening Bonus",
        ref: "SBNK000002",
        sourceKey: "opening_arman",
        createdAt: nowIso
      }
    ],
    loans: []
  };
}

export function ensureBank(state: SprintState): SprintBankState {
  if (!state.bank || !state.bank.accounts) {
    state.bank = createDefaultBankState();
  }
  if (!Array.isArray(state.bank.transactions)) state.bank.transactions = [];
  if (!Array.isArray(state.bank.loans)) state.bank.loans = [];
  return state.bank;
}

export function isIncomingTx(kind: BankTxKind): boolean {
  return kind === "credit" || kind === "gift_in" || kind === "loan_in" || kind === "repay_in";
}

export function buildBankSmsText(
  accountNo: string,
  kind: BankTxKind,
  amount: number,
  title: string,
  balanceAfter: number,
  walletAfter?: number
): string {
  const amt = formatINR(amount, true);
  const bal = formatINR(balanceAfter, true);
  if (kind === "atm_withdraw") {
    return `A/C XX${accountNo} debited by ${amt} — ATM Cash Withdrawal. Bank: ${bal}${walletAfter !== undefined ? ` | Cash: ${formatINR(walletAfter)}` : ""}`;
  }
  if (kind === "atm_deposit") {
    return `A/C XX${accountNo} credited by ${amt} — ATM Cash Deposit. Bank: ${bal}${walletAfter !== undefined ? ` | Cash: ${formatINR(walletAfter)}` : ""}`;
  }
  if (isIncomingTx(kind)) {
    return `A/C XX${accountNo} credited by ${amt} — ${title}. Avl Bal: ${bal}`;
  }
  return `A/C XX${accountNo} debited by ${amt} — ${title}. Avl Bal: ${bal}`;
}

export function pushBankTx(
  state: SprintState,
  opts: {
    user: PartnerId;
    kind: BankTxKind;
    amount: number;
    title: string;
    sourceKey?: string;
  }
): BankTransaction | null {
  const bank = ensureBank(state);
  const amt = Math.round(opts.amount);
  if (!Number.isFinite(amt) || amt <= 0) return null;

  // Idempotency guard: never double-pay the exact same sourceKey!
  if (opts.sourceKey && bank.transactions.some((t) => t.user === opts.user && t.sourceKey === opts.sourceKey)) {
    return null;
  }

  const acc = bank.accounts[opts.user];
  if (opts.kind === "atm_withdraw") {
    if (acc.bankBalance < amt) return null;
    acc.bankBalance -= amt;
    acc.walletCash += amt;
  } else if (opts.kind === "atm_deposit") {
    if (acc.walletCash < amt) return null;
    acc.walletCash -= amt;
    acc.bankBalance += amt;
  } else if (isIncomingTx(opts.kind)) {
    acc.bankBalance += amt;
    if (opts.kind === "credit") acc.totalEarned += amt;
  } else {
    if (acc.bankBalance < amt) return null;
    acc.bankBalance -= amt;
    if (opts.kind === "debit") acc.totalSpent += amt;
  }

  const tx: BankTransaction = {
    id: `tx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    user: opts.user,
    kind: opts.kind,
    amount: amt,
    balanceAfter: acc.bankBalance,
    walletAfter: acc.walletCash,
    title: opts.title,
    ref: generateBankRef(),
    sourceKey: opts.sourceKey,
    createdAt: new Date().toISOString()
  };

  bank.transactions.unshift(tx);
  if (bank.transactions.length > 250) bank.transactions = bank.transactions.slice(0, 250);
  return tx;
}

export function playBankChime(enabled: boolean, incoming = true): void {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = incoming ? [784, 1046.5] : [523.25, 392];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = f;
      const t = ctx.currentTime + i * 0.1;
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  } catch { /* noop */ }
}
