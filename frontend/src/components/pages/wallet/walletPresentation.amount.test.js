import { getWalletAmountTone } from './walletPresentation';
describe('wallet amount identity', () => {
  it('distinguishes positive ledger credits from other activity without conflating status and direction', () => {
    expect(getWalletAmountTone({isLedger:true,transactionType:'credit',amount:20})).toContain('text-emerald-700');
    for (const row of [
      {isLedger:true,transactionType:'credit',amount:0},
      {isLedger:true,transactionType:'credit',amount:-5},
      {isLedger:true,transactionType:'debit',amount:10},
      {isLedger:false,transactionType:'credit',amount:20},
      {isLedger:true,transactionType:'unknown',amount:20},
    ]) expect(getWalletAmountTone(row)).toBe('font-semibold text-foreground');
  });
});
