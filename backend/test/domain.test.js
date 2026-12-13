import test from 'node:test';
import assert from 'node:assert/strict';
import { toBaseQuantity } from '../src/domain/stock.js';
import { reconcileLedgerEntries } from '../src/domain/accounting.js';

test('base-unit quantities pass through unchanged', () => {
  assert.equal(toBaseQuantity({ baseUnit: 'KG', alternateUnit: 'CTN', unitConversion: 24 }, 3, 'KG'), 3);
});

test('alternate-unit quantities convert into the base unit', () => {
  assert.equal(toBaseQuantity({ baseUnit: 'KG', alternateUnit: 'CTN', unitConversion: 24 }, 2.5, 'CTN'), 60);
});

test('converted quantities above the PostgreSQL decimal limit are rejected', () => {
  assert.throws(() => toBaseQuantity({ baseUnit: 'KG', alternateUnit: 'CTN', unitConversion: 1000000 }, 100000, 'CTN'), /database limit/);
});

test('unknown units and missing conversion factors are rejected', () => {
  assert.throws(() => toBaseQuantity({ baseUnit: 'KG', alternateUnit: 'CTN', unitConversion: null }, 1, 'CTN'), /conversion factor/);
  assert.throws(() => toBaseQuantity({ baseUnit: 'KG', alternateUnit: 'CTN', unitConversion: 24 }, 1, 'BOX'), /does not match/);
});

test('ledger reconciliation confirms balanced transaction references', () => {
  const result = reconcileLedgerEntries([
    { accountType: 'CUSTOMER_AR', reference: 'INV-1', debit: 125, credit: 0 },
    { accountType: 'SALES', reference: 'INV-1', debit: 0, credit: 125 },
    { accountType: 'CASH', reference: 'PAY-1', debit: 50, credit: 0 },
    { accountType: 'CUSTOMER_AR', reference: 'PAY-1', debit: 0, credit: 50 }
  ]);
  assert.equal(result.summary.balanced, true);
  assert.equal(result.summary.debit, 175);
  assert.equal(result.summary.credit, 175);
  assert.equal(result.summary.unbalancedReferenceCount, 0);
});

test('ledger reconciliation identifies an unbalanced reference', () => {
  const result = reconcileLedgerEntries([
    { accountType: 'EXPENSE', reference: 'EXP-1', debit: 40, credit: 0 },
    { accountType: 'CASH', reference: 'EXP-1', debit: 0, credit: 35 }
  ]);
  assert.equal(result.summary.balanced, false);
  assert.equal(result.summary.difference, 5);
  assert.equal(result.unbalancedReferences[0].reference, 'EXP-1');
});
