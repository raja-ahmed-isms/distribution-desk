const amount = value => Number(value ?? 0);
const round = value => Math.round((value + Number.EPSILON) * 100) / 100;

export function reconcileLedgerEntries(entries) {
  const accounts = new Map();
  const references = new Map();
  let debit = 0;
  let credit = 0;
  for (const entry of entries) {
    const d = amount(entry.debit);
    const c = amount(entry.credit);
    debit += d;
    credit += c;
    const account = accounts.get(entry.accountType) || { accountType: entry.accountType, debit: 0, credit: 0 };
    account.debit += d;
    account.credit += c;
    accounts.set(entry.accountType, account);
    if (entry.reference) {
      const ref = references.get(entry.reference) || { reference: entry.reference, debit: 0, credit: 0 };
      ref.debit += d;
      ref.credit += c;
      references.set(entry.reference, ref);
    }
  }
  const totalDebit = round(debit);
  const totalCredit = round(credit);
  const difference = round(totalDebit - totalCredit);
  return {
    summary: { debit: totalDebit, credit: totalCredit, difference, balanced: Math.abs(difference) <= 0.01, entryCount: entries.length, unbalancedReferenceCount: [...references.values()].filter(x => Math.abs(round(x.debit) - round(x.credit)) > 0.01).length },
    accounts: [...accounts.values()].map(x => ({ ...x, debit: round(x.debit), credit: round(x.credit), balance: round(x.debit - x.credit) })),
    unbalancedReferences: [...references.values()].filter(x => Math.abs(round(x.debit) - round(x.credit)) > 0.01).map(x => ({ ...x, debit: round(x.debit), credit: round(x.credit), difference: round(x.debit - x.credit) }))
  };
}
