import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import { Building2, Calendar, Flag, MessageSquare, Tag, Ticket, User, UserCheck } from 'lucide-react';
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
import { SupportRequestOverview } from '../pages/support/SupportRequestOverview';
import { getSupportCompactIdentity, getSupportRequesterLabel, getSupportAssigneeLabel, getSupportOpenAge, formatSupportDate, SUPPORT_CATEGORY_IDENTITY,SUPPORT_PRIORITY_TONES } from '../pages/support/supportTicketsModel';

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
  const entryView=mode==='details'||mode==='edit'?'details':mode==='assign'?'assign':'overview';
  const [view,setView]=useState(entryView);
  const [assignmentReturn,setAssignmentReturn]=useState('overview');
  const panelRef=useRef(null);
  const [loading,setLoading]=useState(false);
  const [assignmentPending,setAssignmentPending]=useState(false);
  const assignmentInFlight=useRef(false);
  const [committed,setCommitted]=useState(ticket);
  useEffect(()=>{
    setStep(isCreate?0:-1);
    setView(entryView);
    setAssignmentReturn('overview');
    setCommitted(ticket);
    setFormData(isCreate?DEFAULT_FORM:formFor(ticket));
  // Selecting another exact record must discard the former draft.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ticket?.id,isCreate,isOpen,entryView]);
  useEffect(()=>{if(!isCreate&&!editable)setStep(-1);},[editable,isCreate]);
  const record=committed?.id===ticket?.id?committed:ticket;
  const guided=isCreate||(editable&&step>=0);
  const identity=getSupportCompactIdentity(record||{});
  const CategoryIcon=identity.category.icon;
  const openAge=getSupportOpenAge(record||{});
  const createdValue=`${formatSupportDate(record?.created_at)}${openAge ? ' · ' + openAge : ''}`;
  const displayId=record?.display_id||(record?.id?`Request ${String(record.id).slice(0,8)}`:null);
  const canSelfAssign=canAssign&&onAssign&&!record?.assigned_to&&record?.status==='open';
  useLayoutEffect(()=>{panelRef.current?.closest('[data-workflow-scrollport]')?.scrollTo?.({top:0,behavior:'instant'});},[view,step]);
  const priorityLabel=useMemo(()=>priorities.find(p=>optionValue(p)===formData.priority)?.label||titleCase(formData.priority),[priorities,formData.priority]);
  const hasStepValue=step===0?Boolean(formData.subject.trim()):step===1?Boolean(formData.message.trim()):true;
  const busy=loading||assignmentPending||assignPending;
  const close=()=>{if(!busy)onClose?.()};
  const confirmAssignment=async()=>{
    if(!canSelfAssign||busy||assignmentInFlight.current)return;
    assignmentInFlight.current=true;setAssignmentPending(true);
    try{
      const saved=await onAssign(record);
      // The command owner reports failure; this sheet stays open for recovery.
      if(saved?.id===record.id&&saved?.assigned_to&&saved?.status==='in_progress'){
        setCommitted({...record,...saved});setView(assignmentReturn);
      }
    }finally{assignmentInFlight.current=false;setAssignmentPending(false);}
  };
  const change=(key,value)=>setFormData(prev=>({...prev,[key]:value}));
  const openEdit=index=>{if(editable){setStep(index);}};
  const back=()=>{
    if(busy)return;
    if(!isCreate&&guided){setFormData(formFor(record));setStep(-1);return;}
    if(!isCreate){setView(view==='message'?'details':view==='assign'?assignmentReturn:'overview');return;}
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
    }catch(error){if(isCreate&&error?.code==='SUPPORT_UNCERTAIN'){setFormData(DEFAULT_FORM);toast.warning(error.message);onClose?.();}else handleApiError(error,isCreate?'create':'update');}
    finally{setLoading(false);}
  };
  const header=isCreate?'New support request':guided?('Edit '+labels[step].toLowerCase()):view==='message'?'Message':view==='details'?'Request details':view==='assign'?'Assign request':'Support request';
  return <MobileDetailSheet isOpen={Boolean(mode)&&isOpen} onClose={close} title={header} workflowActive onWorkflowClose={close}
    workflowCloseDisabled={busy} workflow={<>
      <WorkflowSheetHeader title={header} onBack={(!isCreate&&(view!=='overview'||guided))||(isCreate&&step>0)?back:undefined} backDisabled={busy}/>
      <form ref={panelRef} onSubmit={submit} className="space-y-3 pb-5" data-support-crud={mode} data-support-step={guided?'edit':view}>
        {!guided&&view==='overview'&&<SupportRequestOverview record={record} canAssign={canAssign} canManage={canManage}
          assignPending={assignPending} deletePending={deletePending} onDetails={()=>setView('details')}
          onAssign={onAssign?()=>{setAssignmentReturn('overview');setView('assign');}:undefined} onDelete={onDelete?()=>{close();onDelete(record);}:undefined}
          onBeforeCopilot={close} faqs={faqs}/>}
        {!guided&&view==='details'&&<>
          <WorkflowGroup iconRows family="action">
            {editable?<WorkflowRow icon={Ticket} label="Edit subject" detail={record?.subject} onClick={()=>openEdit(0)}/>:<WorkflowRow icon={Ticket} label="Subject" trailingValue={record?.subject}/>}
            <WorkflowRow icon={MessageSquare} label="Message" onClick={()=>setView('message')}/>
            <WorkflowRow icon={CategoryIcon} tone={identity.category.tone} label="Category" trailingValue={titleCase(record?.category||'Unknown')} onClick={editable?()=>openEdit(2):undefined}/>
            <WorkflowRow icon={Flag} tone={SUPPORT_PRIORITY_TONES[record?.priority]} label="Priority" trailingValue={record?.priority?priorityLabel:'Unknown'} onClick={editable?()=>openEdit(3):undefined}/>
          </WorkflowGroup>
          <WorkflowGroup iconRows family="action">
            <WorkflowRow icon={User} label="Requester" trailingValue={getSupportRequesterLabel(record)}/>
            <WorkflowRow icon={UserCheck} label="Assigned to" trailingValue={getSupportAssigneeLabel(record)} onClick={canSelfAssign?()=>{setAssignmentReturn('details');setView('assign');}:undefined} disabled={assignPending}/>
            {record?.organization_id&&<WorkflowRow icon={Building2} label="Organization" trailingValue={record.organization_name||'Unknown organization'}/>}
            <WorkflowRow icon={Calendar} label="Created" trailingValue={createdValue}/>
            <WorkflowRow icon={Calendar} label="Updated" trailingValue={formatSupportDate(record?.updated_at||record?.created_at)}/>
            {displayId&&<WorkflowRow icon={Ticket} label="Request ID" detail={displayId} copyValue={displayId} copyLabel="Copy ticket ID"/>}
          </WorkflowGroup>
        </>}
        {!guided&&view==='message'&&<>
          <section className="surface-card rounded-card p-4 space-y-3"><p className="text-sm leading-6 whitespace-pre-wrap break-words">{record?.message||'No message provided.'}</p></section>
          {editable&&<WorkflowGroup family="action" iconRows><WorkflowRow icon={MessageSquare} label="Edit message" onClick={()=>openEdit(1)}/></WorkflowGroup>}
        </>}
        {!guided&&view==='assign'&&<>
          <section className="surface-card rounded-card p-4 space-y-3">
            <h3 className="text-base font-semibold break-words">{record?.subject||'Untitled request'}</h3>
            <p className="text-sm text-muted-foreground">{canSelfAssign?'Assign this request to yourself. It will move to In progress.':'Assignment is unavailable for this request.'}</p>
          </section>
          {canSelfAssign&&<WorkflowActions><WorkflowPrimary type="button" disabled={busy} onClick={confirmAssignment}>{busy?'Assigning…':'Assign to me'}</WorkflowPrimary></WorkflowActions>}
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
