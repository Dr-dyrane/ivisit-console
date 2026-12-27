import React,{useEffect,useMemo,useState} from 'react';
import { AlertCircle, Flag, Headphones, MessageSquare, Tag, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { handleApiError } from '../../utils/errorHandler';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import {
 WorkflowActions,WorkflowGroup,WorkflowRow,WorkflowPrimary,WorkflowProgress,
 WorkflowInput,WorkflowTextarea,
} from './hospital/HospitalWorkflowLayout';
import { TapCard } from '../mobile/canon/Tap';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { SUPPORT_CATEGORY_IDENTITY,SUPPORT_PRIORITY_TONES,SUPPORT_STATUS_TONES } from '../pages/support/supportTicketsModel';

const DEFAULT_FORM={subject:'',message:'',category:'general',priority:'normal'};
const fields=['subject','message','category','priority'];
const labels=['Subject','Message','Category','Priority'];
const statusLabels={open:'Open',in_progress:'In progress',resolved:'Resolved',closed:'Closed'};
const titleCase=value=>String(value||'').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const optionValue=option=>typeof option==='string'?option:option.value;
const optionLabel=option=>typeof option==='string'?titleCase(option):option.label;
const SelectOptions=({options,value,onChange,identity,disabled})=><WorkflowGroup family="filter">
  <div role="radiogroup" className="space-y-1">
    {options.map(option=>{
      const id=optionValue(option), selected=value===id, meta=identity(id), Icon=meta.icon;
      return <TapCard key={id} role="radio" aria-label={optionLabel(option)} aria-checked={selected} disabled={disabled}
        onClick={()=>onChange(id)} className="flex min-h-[48px] w-full items-center gap-3 rounded-inner px-2 py-2 text-left hover:bg-foreground/[0.05]">
        {Icon?<span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[meta.tone]}`}><Icon className="h-4 w-4"/></span>:<span className={`flex h-9 w-9 items-center justify-center ${ROW_IDENTITY_TONES[meta.tone].split(' ').filter(c=>c.includes('text-')).join(' ')}`}><span className="h-2.5 w-2.5 rounded-pill bg-current"/></span>}
        <span className="flex-1 text-sm font-medium">{optionLabel(option)}</span>
        <span className={`h-5 w-5 rounded-pill flex items-center justify-center ${selected?'bg-foreground text-background':'bg-foreground/[0.10]'}`} aria-hidden>{selected?'✓':''}</span>
      </TapCard>;
    })}
  </div>
</WorkflowGroup>;

export const SupportTicketModal=({isOpen=true,ticket,mode,onClose,onSave,priorities=[],categories=[]})=>{
  const isCreate=mode==='create',isEdit=mode==='edit',isView=mode==='view';
  const [formData,setFormData]=useState(DEFAULT_FORM);
  const [step,setStep]=useState(isEdit?-1:0);
  const [loading,setLoading]=useState(false);
  useEffect(()=>{
    setStep(isEdit?-1:0);
    if(ticket)setFormData({subject:ticket.subject||'',message:ticket.message||'',category:ticket.category||'general',priority:ticket.priority||'normal'});
    else if(isCreate)setFormData(DEFAULT_FORM);
  },[ticket,isCreate,isEdit]);
  const guided=isCreate||(isEdit&&step>=0);
  const statusLabel=statusLabels[ticket?.status]||statusLabels.open;
  const priorityLabel=useMemo(()=>priorities.find(p=>optionValue(p)===formData.priority)?.label||titleCase(formData.priority),[priorities,formData.priority]);
  const hasStepValue=step===0?Boolean(formData.subject.trim()):step===1?Boolean(formData.message.trim()):true;
  const close=()=>{if(!loading)onClose?.()};
  const change=(key,value)=>setFormData(prev=>({...prev,[key]:value}));
  const back=()=>{if(loading)return; if(isEdit){if(ticket)change(fields[step],ticket[fields[step]]||DEFAULT_FORM[fields[step]]);setStep(-1);return;} if(step>0)setStep(prev=>prev-1);};
  const submit=async event=>{
    event?.preventDefault();
    if(isView||loading||!guided)return;
    if(isCreate&&step<3){if(hasStepValue)setStep(prev=>prev+1);return;}
    if(!formData.subject.trim()||!formData.message.trim())return;
    setLoading(true);
    try {
      if(isCreate){await onSave(formData);toast.success('Support request created');}
      else {const key=fields[step];if(!key)return;await onSave(ticket.id,{[key]:formData[key]});toast.success('Support request updated');}
      onClose?.();
    }catch(error){handleApiError(error,isCreate?'create':'update');}
    finally{setLoading(false);}
  };
  const header=isCreate?'New support request':guided?('Edit '+labels[step].toLowerCase()):'Support request';
  return <MobileDetailSheet isOpen={Boolean(mode)&&isOpen} onClose={close} title={header} workflowActive onWorkflowClose={close}
    workflowCloseDisabled={loading} workflow={<>
      <WorkflowSheetHeader title={header} onBack={guided&&(isEdit||step>0)?back:undefined} backDisabled={loading}/>
      <form onSubmit={submit} className="space-y-4 pb-5" data-support-crud={mode}>
        {!guided&&<>
          <section className="surface-card rounded-card p-4 space-y-2">
            <div className="flex items-center gap-3"><span className={`rounded-pill flex h-11 w-11 items-center justify-center ${ROW_IDENTITY_TONES[SUPPORT_STATUS_TONES[ticket?.status]||'muted']}`}><Headphones className="h-5 w-5"/></span><span className="text-xs font-medium text-muted-foreground">{statusLabel}</span></div>
            <h3 className="text-xl font-semibold break-words">{formData.subject}</h3>
            <p className="text-sm leading-6 whitespace-pre-wrap break-words text-muted-foreground">{formData.message}</p>
          </section>
          <WorkflowGroup iconRows family="record">
            <WorkflowRow icon={Tag} tone={SUPPORT_CATEGORY_IDENTITY[formData.category]?.tone} label="Category" trailingValue={titleCase(formData.category)}/>
            <WorkflowRow icon={Flag} tone={SUPPORT_PRIORITY_TONES[formData.priority]} label="Priority" trailingValue={priorityLabel}/>
            <WorkflowRow icon={AlertCircle} tone={SUPPORT_STATUS_TONES[ticket?.status]} label="Status" trailingValue={statusLabel}/>
          </WorkflowGroup>
          {isEdit&&<WorkflowGroup iconRows family="action">
            {fields.map((key,index)=><WorkflowRow key={key} icon={[Ticket,MessageSquare,Tag,Flag][index]} label={`Edit ${labels[index].toLowerCase()}`} onClick={()=>setStep(index)}/>)}
          </WorkflowGroup>}
        </>}
        {guided&&<>
          {isCreate&&<WorkflowProgress step={step+1} total={4} variant="donut"/>}
          {step===0&&<WorkflowInput id="support-subject" label="Subject" value={formData.subject} onChange={e=>change('subject',e.target.value)} disabled={loading} placeholder="Brief description" required focusOnEntry/>}
          {step===1&&<WorkflowTextarea id="support-message" label="Message" value={formData.message} onChange={e=>change('message',e.target.value)} disabled={loading} placeholder="What happened?" required focusOnEntry/>}
          {step===2&&<SelectOptions options={categories} value={formData.category} onChange={v=>change('category',v)} identity={id=>SUPPORT_CATEGORY_IDENTITY[id]||{icon:Tag,tone:'muted'}} disabled={loading}/>}
          {step===3&&<SelectOptions options={priorities} value={formData.priority} onChange={v=>change('priority',v)} identity={id=>({tone:SUPPORT_PRIORITY_TONES[id]||'muted'})} disabled={loading}/>}
          <WorkflowActions><WorkflowPrimary type="button" onClick={submit} disabled={loading||!hasStepValue}>{loading?'Saving…':isCreate?(step<3?'Continue':'Create request'):'Save changes'}</WorkflowPrimary></WorkflowActions>
        </>}
      </form>
    </>}/>;
};
