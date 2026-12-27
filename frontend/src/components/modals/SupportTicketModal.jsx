import React,{useEffect,useMemo,useState} from 'react';
import { Calendar, Flag, MessageSquare, Tag, Ticket, Trash2, User, UserCheck, UserPlus } from 'lucide-react';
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
import { CopilotActionButton, createSupportTicketGuidanceRequest } from '../../features/copilot';
import { getSupportCompactIdentity, getSupportRequesterLabel, getSupportAssigneeLabel, formatSupportDate, SUPPORT_CATEGORY_IDENTITY,SUPPORT_PRIORITY_TONES } from '../pages/support/supportTicketsModel';

const DEFAULT_FORM={subject:'',message:'',category:'general',priority:'normal'};
const fields=['subject','message','category','priority'];
const labels=['Subject','Message','Category','Priority'];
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

export const SupportTicketModal=({isOpen=true,ticket,mode,onClose,onSave,priorities=[],categories=[],canEdit=mode==='edit',canManage=false,canAssign=false,assignPending=false,deletePending=false,onAssign,onDelete,faqs=[]})=>{
  const isCreate=mode==='create', editable=!isCreate&&canEdit&&Boolean(ticket?.id);
  const formFor=record=>({subject:record?.subject||'',message:record?.message||'',category:record?.category||'general',priority:record?.priority||'normal'});
  const [formData,setFormData]=useState(()=>isCreate?DEFAULT_FORM:formFor(ticket));
  const [step,setStep]=useState(isCreate?0:-1);
  const [readingMessage,setReadingMessage]=useState(false);
  const [loading,setLoading]=useState(false);
  const [committed,setCommitted]=useState(ticket);
  useEffect(()=>{
    setStep(isCreate?0:-1);
    setReadingMessage(false);
    setCommitted(ticket);
    setFormData(isCreate?DEFAULT_FORM:formFor(ticket));
  // Selecting another exact record must discard the former draft.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ticket?.id,isCreate,isOpen]);
  useEffect(()=>{if(!isCreate&&!editable)setStep(-1);},[editable,isCreate]);
  const record=committed?.id===ticket?.id?committed:ticket;
  const guided=isCreate||(editable&&step>=0);
  const identity=getSupportCompactIdentity(record||{});
  const CategoryIcon=identity.category.icon,Marker=identity.marker;
  const priorityLabel=useMemo(()=>priorities.find(p=>optionValue(p)===formData.priority)?.label||titleCase(formData.priority),[priorities,formData.priority]);
  const hasStepValue=step===0?Boolean(formData.subject.trim()):step===1?Boolean(formData.message.trim()):true;
  const close=()=>{if(!loading)onClose?.()};
  const change=(key,value)=>setFormData(prev=>({...prev,[key]:value}));
  const openEdit=index=>{if(editable){setReadingMessage(false);setStep(index);}};
  const back=()=>{
    if(loading)return;
    if(readingMessage){setReadingMessage(false);return;}
    if(!isCreate){setFormData(formFor(record));setStep(-1);return;}
    if(step>0)setStep(prev=>prev-1);
  };
  const submit=async event=>{
    event?.preventDefault();
    if(loading||!guided||!onSave)return;
    if(isCreate&&step<3){if(hasStepValue)setStep(prev=>prev+1);return;}
    if(!hasStepValue)return;
    if(isCreate&&(!formData.subject.trim()||!formData.message.trim()))return;
    setLoading(true);
    try {
      if(isCreate){await onSave(formData);toast.success('Support request created');onClose?.();}
      else {
        if(!editable)return;
        const key=fields[step];if(!key)return;
        const saved=await onSave(ticket.id,{[key]:formData[key]});
        // The route returns the existing receiver's exact committed row.
        // Never synthesize a different record or silently present a local edit as saved.
        if(!saved||saved.id!==ticket.id)throw new Error('The saved request could not be confirmed');
        setCommitted({...record,...saved});
        setFormData(formFor({...record,...saved}));
        setStep(-1);
        toast.success('Support request updated');
      }
    }catch(error){handleApiError(error,isCreate?'create':'update');}
    finally{setLoading(false);}
  };
  const header=isCreate?'New support request':guided?('Edit '+labels[step].toLowerCase()):readingMessage?'Message':'Support request';
  return <MobileDetailSheet isOpen={Boolean(mode)&&isOpen} onClose={close} title={header} workflowActive onWorkflowClose={close}
    workflowCloseDisabled={loading} workflow={<>
      <WorkflowSheetHeader title={header} onBack={readingMessage||guided&&(!isCreate||step>0)?back:undefined} backDisabled={loading}/>
      <form onSubmit={submit} className="space-y-3 pb-5" data-support-crud={mode}>
        {!guided&&!readingMessage&&<>
          <section className="surface-card rounded-card p-4 space-y-3" data-support-overview>
            <div className="flex items-center gap-3">
              <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[identity.category.tone]}`}>
                <CategoryIcon className="h-6 w-6" aria-hidden="true"/>
                <span data-orb-status={identity.markerKey} title={identity.markerLabel} aria-label={identity.markerLabel} role="img" className={`identity-orb-marker absolute -bottom-px -right-px flex h-[17px] w-[17px] items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[identity.markerTone]}`}><Marker size={11} strokeWidth={2.7}/></span>
              </span>
              <div className="min-w-0"><h3 className="text-lg font-semibold break-words">{record?.subject||'Untitled request'}</h3><p className="text-xs text-muted-foreground">{identity.status}</p></div>
            </div>
          </section>
          <WorkflowGroup iconRows family="action">
            {editable&&<WorkflowRow icon={Ticket} label="Edit subject" onClick={()=>openEdit(0)}/>}
            <WorkflowRow icon={MessageSquare} label="Message" onClick={()=>setReadingMessage(true)}/>
            <WorkflowRow icon={CategoryIcon} tone={identity.category.tone} label={editable?'Edit category':'Category'} trailingValue={titleCase(record?.category||'Unknown')} onClick={editable?()=>openEdit(2):undefined}/>
            <WorkflowRow icon={Flag} tone={SUPPORT_PRIORITY_TONES[record?.priority]} label={editable?'Edit priority':'Priority'} trailingValue={record?.priority?priorityLabel:'Unknown'} onClick={editable?()=>openEdit(3):undefined}/>
          </WorkflowGroup>
          <WorkflowGroup iconRows family="record">
            <WorkflowRow icon={User} label="Requester" trailingValue={getSupportRequesterLabel(record)}/>
            <WorkflowRow icon={UserCheck} label="Assigned to" trailingValue={getSupportAssigneeLabel(record)}/>
            <WorkflowRow icon={Calendar} label="Created" trailingValue={formatSupportDate(record?.created_at)}/>
          </WorkflowGroup>
          <WorkflowGroup iconRows family="action">
            {canAssign&&onAssign&&!record?.assigned_to&&record?.status==='open'&&<WorkflowRow icon={UserPlus} label="Assign to me" directAction disabled={assignPending} onClick={()=>{close();onAssign(record);}}/>}
            {canManage&&onDelete&&<WorkflowRow icon={Trash2} tone="danger" label="Delete request" disabled={deletePending} onClick={()=>{close();onDelete(record);}}/>}
          </WorkflowGroup>
          {record?.id&&<CopilotActionButton label="Review with Copilot" compact request={createSupportTicketGuidanceRequest({ticket:record,faqs})} onBeforeOpen={close}/>}
        </>}
        {!guided&&readingMessage&&<>
          <section className="surface-card rounded-card p-4 space-y-3"><p className="text-sm leading-6 whitespace-pre-wrap break-words">{record?.message||'No message provided.'}</p></section>
          {editable&&<WorkflowGroup family="action" iconRows><WorkflowRow icon={MessageSquare} label="Edit message" onClick={()=>openEdit(1)}/></WorkflowGroup>}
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
