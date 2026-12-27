import { projectOrganizationPaymentActivity, groupOrganizationPaymentActivity } from './organizationPaymentActivity';
import { getWalletActivityPresentation } from './walletPresentation';
import { getWalletFilterSchema, selectWalletActivity, buildLoadedPaymentAnalytics } from './walletPageModel';
import { walletRecordProjection } from './WalletRecordOverview';

jest.mock('../../../features/copilot', () => ({CopilotActionButton:()=>null}));

const f = (amount,currency)=>`${currency} ${Number(amount).toFixed(2)}`;
const service = {id:'payment',organization_id:'org',emergency_request_id:'request',status:'completed',payment_method:'cash',currency:'USD',amount:25,ivisit_fee_amount:1.25,created_at:'2026-12-01'};
describe('organization patient payment evidence',()=>{
  it('separates gross receipt and explicit fee in distinct local rows without mutating source or counting either as a wallet settlement',()=>{
    const rows=projectOrganizationPaymentActivity([service]);
    expect(rows.map(r=>[r.id,r.activity_type,r.amount])).toEqual([['payment','receipt',25],['payment:fee','fee',1.25]]);
    expect(service.activity_type).toBeUndefined();
    expect(projectOrganizationPaymentActivity([service, service])).toEqual(rows);
    const p = row=>getWalletActivityPresentation({item:row,isLedger:false,formatCurrency:f});
    expect(p(rows[0]).label).toBe('+USD 25.00');
    expect(p(rows[0]).amountTone).toContain('emerald');
    expect(p(rows[1]).label).toBe('-USD 1.25');
    expect(p(rows[1]).amountTone).not.toContain('emerald');
    expect(p(rows[0]).icon).not.toBe(p(rows[1]).icon);
    expect(walletRecordProjection({item:rows[1],kind:'payments',formatCurrency:f})).toMatchObject({reference:'payment',grossAmount:'USD 25.00',amount:'-USD 1.25'});
    expect(buildLoadedPaymentAnalytics({payments:[service]}).paymentCount).toBe(1);
    expect(groupOrganizationPaymentActivity(rows).map(g=>g.items.length)).toEqual([1,1]);
  });
  it.each(['pending','refunded','declined','failed'])('never signs %s as posted receipt or fee',status=>{
    const [row,...extra]=projectOrganizationPaymentActivity([{...service,status}]);
    expect(extra).toHaveLength(0);
    expect(row.activity_type).toBe('other');
    expect(getWalletActivityPresentation({item:row,isLedger:false,formatCurrency:f}).label).toBe('USD 25.00');
  });
  it.each([null,undefined,'',0,-1,50,'not a number'])('does not invent a fee when source is %s',ivisit_fee_amount=>{
    expect(projectOrganizationPaymentActivity([{...service,ivisit_fee_amount}]).map(r=>r.activity_type)).toEqual(['receipt']);
  });
  it('fails closed for unscoped/nonservice/top-up/unknown currency and preserves platform payment neutrality',()=>{
    for(const payment of [{...service,organization_id:null},{...service,emergency_request_id:null},{...service,metadata:{is_top_up:true}},{...service,currency:null}]){
      expect(projectOrganizationPaymentActivity([payment]).map(r=>r.activity_type)).toEqual(['other']);
    }
    expect(getWalletActivityPresentation({item:service,isLedger:false,formatCurrency:f}).label).toBe('USD 25.00');
  });
  it('exposes direction filter only for organization activity and retains raw payment identity on fee',()=>{
    const rows=projectOrganizationPaymentActivity([service]);
    expect(getWalletFilterSchema('payments',true).map(s=>s.key)).toContain('activityDirection');
    expect(getWalletFilterSchema('payments',false).map(s=>s.key)).not.toContain('activityDirection');
    const selected=selectWalletActivity({items:rows,activeTab:'payments',filters:{activityDirection:'fee'},search:'platform fee'});
    expect(selected).toHaveLength(1);
    expect(selected[0].source_payment_id).toBe(service.id);
  });
});
