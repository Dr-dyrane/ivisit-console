import { useCallback, useEffect, useRef, useState } from 'react';
import { Ambulance, Bed, Check, ChevronDown, ChevronRight, CircleDollarSign, Loader2 } from 'lucide-react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { loadFacilityPricing, changeFacilityPrice, parseFacilityPriceInput } from '../../../services/pricing/facilityPricing';
import { formatPricingAmountWithUnit } from '../../pages/pricing/pricingPageModel';
import { ConfirmedActionCard } from '../../console/ConfirmedActionCard';
import { rateIdentity } from '../../../constants/recordIdentity';
import { HospitalSection } from './HospitalModalPrimitives';
import { HospitalWorkflowLayout, WorkflowActions, WorkFlowPanel, WorkflowBack, WorkflowHeading, WorkflowInput, WorkflowPrimary, WorkflowRow, WorkflowGroup } from './HospitalWorkflowLayout';

const displayedPrice = row => row.quoteAmount ?? row.snapshotAmount ?? row.amount ?? row.fallbackAmount;
const money = row => displayedPrice(row)==null?'Price not set':formatPricingAmountWithUnit({...row, amount:displayedPrice(row), currency:'USD'});
const draftAmount = row => row.amount==null?'':String(row.snapshotAmount??row.amount);
const sourceLabel = row => row.quoteSource==='hospital'||row.snapshotAmount!=null||row.source==='facility'?'Hospital price':row.source==='unconfigured'&&displayedPrice(row)==null?'Not set':'Default price';
const allRows = snapshot => [...(snapshot?.rows||[]),...(snapshot?.configurable||[])];
const needsPositive = row => row?.source==='unconfigured'||row?.family==='service'&&['ambulance','ambulance_advanced','ambulance_critical'].includes(String(row.type).trim().toLowerCase());

export function HospitalPricingSection({hospitalId,initialPrice=null,initialRule=initialPrice,startOpen=false,onSavingChange,onEditingChange,onPriceConfirmed,workspace=false,wide=false,embedded=false,scopeRule=null,onBack}) {
  const [open, setOpen] = useState(startOpen);
  const [snapshot, setSnapshot] = useState(null);
  const [selected, setSelected] = useState(null);
  const [inspection,setInspection] = useState(null);
  const [choosing,setChoosing] = useState(false);
  const [selectedFromPicker,setSelectedFromPicker] = useState(false);
  const [amount, setAmount] = useState('');
  const [review, setReview] = useState(false);
  const [state, setState] = useState('idle');
  const [notice, setNotice] = useState('');
  const [retryDraft, setRetryDraft] = useState(null);
  const [confirmedChange,setConfirmedChange] = useState(null);
  const operation = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => { onEditingChange?.(Boolean(selected)||choosing); }, [selected,choosing,onEditingChange]);

  useEffect(() => () => { operation.current++; }, []);
  const load = useCallback(async (draft = null) => {
    const seq = ++operation.current;
    setState('loading'); setNotice(''); setSnapshot(null); setSelected(null); setInspection(null); setReview(false); setConfirmedChange(null);
    try {
      const result = await loadFacilityPricing(hospitalId);
      if (seq !== operation.current) return;
      setSnapshot(result); setState('ready'); if(!draft&&initialRule){const row=allRows(result).find(row=>row.family===initialRule.family&&row.type===initialRule.type);if(!row||(initialRule.facilityId&&row.id!==initialRule.id)){setNotice('This price changed. Select a current rate.');}else{setSelected(row);setAmount(draftAmount(row));}}
      if (draft) {
        const current = allRows(result).find(row => row.family === draft.family && row.type === draft.type);
        if (current && current.source === 'facility' && current.amount === parseFacilityPriceInput(draft.amount) && displayedPrice(current)===Number(current.amount)) {
          setNotice('The current price matches your change.');
        } else if (current) {
          setSelected(current); setAmount(draft.amount);
          setNotice('Review the current price before saving your draft.');
        }
        setRetryDraft(null);
      }
    } catch {
      if (seq !== operation.current) return;
      setState('error'); setNotice('Prices could not be loaded. Try again.');
    }
  }, [hospitalId,initialRule]);
  useEffect(() => { if (startOpen) void load(); }, [startOpen, load]);
  const toggle = () => {
    if (state === 'saving') return;
    if (open) {
      operation.current++;
      setOpen(false); setSelected(null); setSnapshot(null); setState('idle'); setNotice(''); setReview(false); setRetryDraft(null);
    } else { setOpen(true); void load(); }
  };
  const choose = (row) => {
    setInspection(null);setSelectedFromPicker(choosing); setSelected(row); setChoosing(false); setAmount(draftAmount(row)); setReview(false); setNotice(''); setConfirmedChange(null);
  };
  const parsedPrice=parseFacilityPriceInput(amount);
  const invalidPrice=parsedPrice===null||(needsPositive(selected)&&parsedPrice<=0);
  const save = async () => {
    if (inFlight.current || !review || !selected || invalidPrice) return;
    inFlight.current = true;
    onSavingChange?.(true);
    setState('saving'); setNotice('');
    const seq = ++operation.current;
    try {
      const verified = await changeFacilityPrice({hospitalId, selected, amount});
      if (seq !== operation.current) return;
      const confirmedRow=verified.rows.find(row=>row.family===selected.family&&row.type===selected.type);
      setConfirmedChange(confirmedRow || null);
      if(confirmedRow)onPriceConfirmed?.(confirmedRow);
      setSnapshot(verified); setSelected(null); setReview(false); setState('ready'); setNotice('Price updated.');
    } catch (error) {
      if (seq !== operation.current) return;
      setRetryDraft({family:selected.family,type:selected.type,amount});
      setState('error'); setSnapshot(null); setSelected(null); setReview(false);
      setNotice(error.code === 'price_changed' ? 'This price changed. Reload it before editing.' :
        'The change could not be confirmed. Reload prices to check the result.');
    } finally { inFlight.current = false; onSavingChange?.(false); }
  };

  if(workspace) {
    const selectionBack = () => {setInspection(null);setSelected(null);setChoosing(selectedFromPicker);};
    const actionBack = review ? ()=>setReview(false) : selectionBack;
    const facility = snapshot?.facility.name || '';
    const orderedRows = allRows(snapshot).filter(row=>!scopeRule||(row.family===scopeRule.family&&row.type===scopeRule.type)).sort((a,b)=>{const order=row=>row.family==='room'?(row.type==='standard'?0:row.type==='icu'?1:2):3;return order(a)-order(b);});
    const priceLabel = selected?.family === 'room' ? 'Price per night (USD)' : 'Price (USD)';
    const overview = <>
      <WorkflowHeading title={scopeRule?"Ambulance pricing":"Services & pricing"} subtitle={facility} onBack={onBack}/>
      {state==='loading' && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Loading prices…</p>}
      {state==='error' && <><p role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{notice}</p><WorkflowPrimary onClick={()=>load(retryDraft)}>Reload prices</WorkflowPrimary></>}
      {state==='ready' && notice && !confirmedChange && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
      {snapshot && orderedRows.length===0 && <p role="status" className="text-sm text-muted-foreground">{scopeRule?'No exact canonical rate for this care level could be verified. Review this facility in Pricing.':'No prices are configured.'}</p>}
      {scopeRule&&snapshot&&orderedRows.length>0&&<p className="text-xs text-muted-foreground">Applies to the care level at {facility}, not just this unit.</p>}
      {['room','service'].map(family=><WorkflowGroup key={family} family="record" iconRows>{orderedRows.filter(row=>row.family===family).map(row=><WorkflowRow key={row.family+':'+row.type} label={row.name} {...rateIdentity(row)}
        detail={`${money(row)} · ${sourceLabel(row)}`} disclosure={!selected&&!choosing?{description:displayedPrice(row)==null?'Set a price for this hospital.':sourceLabel(row)==='Hospital price'?'Applies to this hospital.':'Uses the default rate.',actionLabel:'Edit price'}:undefined}
        onClick={state==='saving'?undefined:selected?(wide?()=>setInspection(row):undefined):choosing&&!wide?undefined:()=>choose(row)}/>)}</WorkflowGroup>)}
      {confirmedChange && <ConfirmedActionCard title="Price updated." detail={`${confirmedChange.name} · ${money(confirmedChange)}`} onDismiss={()=>setConfirmedChange(null)}/>}
      {!embedded && !selected && !choosing && allRows(snapshot).length>0 && <WorkflowActions><WorkflowPrimary onClick={()=>setChoosing(true)}>Edit a service price</WorkflowPrimary></WorkflowActions>}
    </>;
    const picker=choosing && <WorkFlowPanel wide={wide} embedded={embedded} onBack={()=>setChoosing(false)} stepKey="choose-service"><WorkflowHeading title="Select a service" subtitle={facility}/><WorkflowGroup family="record" iconRows>{orderedRows.map(row=><WorkflowRow key={row.family+':'+row.type} label={row.name} detail={money(row)} {...rateIdentity(row)} onClick={()=>choose(row)}/>)}</WorkflowGroup></WorkFlowPanel>;
    const panel=selected && <WorkFlowPanel wide={wide} embedded={embedded} onBack={actionBack} backDisabled={state==='saving'} stepKey={state==='saving'?'saving':review?'review':'edit'}>
      <WorkflowHeading compact title={state==='saving'?'Saving':review?'Review changes':'Edit price'} subtitle={facility}/>
      {notice && state==='ready' && <p role="status" className="rounded-inner bg-muted/45 p-3 text-sm">{notice}</p>}
      {!review && <><WorkflowRow {...rateIdentity(selected)} label={selected.name} detail={money(selected)}/><WorkflowInput focusOnEntry label={priceLabel} id="hospital-price-input" placeholder="e.g. 150.00" inputMode="decimal" value={amount} onChange={event=>setAmount(event.target.value)}/></>}
      {review && <><WorkflowRow {...rateIdentity(selected)} label={selected.name} detail={`Current: ${money(selected)}`}/><WorkflowInput label={priceLabel} id="hospital-price-input" placeholder="e.g. 150.00" inputMode="decimal" value={amount} onChange={event=>setAmount(event.target.value)} disabled={state==='saving'}/><p className="text-xs text-muted-foreground">{money(selected)} → {invalidPrice?'—':money({...selected,quoteAmount:null,snapshotAmount:null,amount:parsedPrice})}</p><p className="text-sm text-muted-foreground">Applies to {facility} only.</p></>}
      <WorkflowActions>
        {review ? <><WorkflowPrimary onClick={save} disabled={state==='saving'||invalidPrice}>{state==='saving'?'Saving…':'Save changes'}</WorkflowPrimary></> : <><WorkflowPrimary disabled={invalidPrice} onClick={()=>setReview(true)}>Continue</WorkflowPrimary></>}
      </WorkflowActions>
    </WorkFlowPanel>;
    const peek=inspection&&<WorkFlowPanel wide={wide} embedded={embedded} onBack={()=>setInspection(null)} stepKey={'price-context:'+inspection.family+':'+inspection.type}>
      <WorkflowHeading title="Rate details" subtitle={facility}/>
      
      <WorkflowRow summary {...rateIdentity(inspection)} label={inspection.name} detail={money(inspection)}/>
      <WorkflowRow summary label="Last loaded rate" detail={sourceLabel(inspection)}/>
      <WorkflowActions><WorkflowPrimary onClick={()=>setInspection(null)}>Return to draft</WorkflowPrimary></WorkflowActions>
    </WorkFlowPanel>;
    return <HospitalWorkflowLayout wide={wide} overview={overview} panel={peek || panel || picker}/>;
  }

  return (
    <HospitalSection icon={<CircleDollarSign />} title="Services and pricing">
      {!startOpen && <Button type="button" variant="secondary" className="min-h-11 w-full justify-between" onClick={toggle} aria-expanded={open} disabled={state === 'saving'}>
        {open ? 'Hide prices' : 'View hospital prices'}
        {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
      </Button>}
      {open && (
        <div className="mt-4 space-y-3" aria-busy={state === 'loading' || state === 'saving'}>
          {state === 'loading' && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Loading prices…</p>}
          {notice && <p role={state === 'error' ? 'alert' : 'status'} className="flex gap-2 text-sm text-foreground">{state === 'ready' && <Check className="h-4 w-4 shrink-0" />}{notice}</p>}
          {state === 'error' && <Button type="button" variant="secondary" onClick={() => load(retryDraft)} className="min-h-11">Reload prices</Button>}
          {snapshot && (
            <p className="text-sm text-muted-foreground">{snapshot.facility.name} · USD</p>
          )}
          {!selected && allRows(snapshot).length === 0 && <p className="text-sm text-muted-foreground">No prices are configured.</p>}
          {!selected && allRows(snapshot).map(row => (
            <Button type="button" variant="ghost" key={row.family + ':' + row.type} onClick={() => choose(row)}
              className="h-auto min-h-12 w-full justify-between gap-3 whitespace-normal rounded-inner bg-muted/30 px-3 py-3 text-left hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{row.name}</span>
                <span className="block text-xs text-muted-foreground">{sourceLabel(row)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 tabular-nums">{money(row)}</span>
            </Button>
          ))}
          {selected && (
            <div className="mx-auto max-w-md space-y-4 rounded-inner bg-background/60 p-4">
              <div>
                <h4 className="text-base font-medium">{review ? 'Review price' : selected.name}</h4>
                <p className="mt-1 text-sm text-muted-foreground">{selected.name} · Current: {money(selected)}</p>
              </div>
              {review ? (
                <>
                  <p className="text-lg tabular-nums">{money({...selected, amount: parseFacilityPriceInput(amount)})}</p>
                  <p className="text-sm text-muted-foreground">This sets the price for {snapshot.facility.name} only.</p>
                  <Button type="button" onClick={save} disabled={state === 'saving'||invalidPrice} className="min-h-11 w-full bg-foreground text-background hover:bg-foreground/90">{state === 'saving' ? 'Saving…' : 'Save price'}</Button>
                  <Button type="button" variant="ghost" onClick={() => setReview(false)} disabled={state === 'saving'} className="min-h-11 w-full">Back</Button>
                </>
              ) : (
                <>
                  <Label htmlFor="hospital-price-input">{selected.family === 'room' ? 'Price per night (USD)' : 'Price (USD)'}</Label>
                  <Input id="hospital-price-input" placeholder="e.g. 150.00" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} className="h-12" />
                  <Button type="button" className="min-h-11 w-full bg-foreground text-background hover:bg-foreground/90" disabled={invalidPrice} onClick={() => setReview(true)}>Continue</Button>
                  <Button type="button" variant="ghost" className="min-h-11 w-full" onClick={() => setSelected(null)}>Back</Button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </HospitalSection>
  );
}
