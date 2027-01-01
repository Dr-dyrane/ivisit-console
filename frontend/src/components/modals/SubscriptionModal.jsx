import {CopilotActionButton} from '../../features/copilot';
import {createSubscriberRecordRequest} from '../../features/copilot/finalDomainRequests';
import React,{useState} from 'react';
import { Calendar, Clock, CheckCircle2, Mail, MailX, Crown, FileText } from 'lucide-react';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { WorkflowGroup, WorkflowRow } from './hospital/HospitalWorkflowLayout';
import { FinanceRecordOverview } from './FinanceRecordOverview';
import { getSubscriberIdentity, getSubscriberStatusTone, getJoinedDateLabel, getWelcomeEmailEvidenceLabel, getSubscriptionDateEvidenceLabel, getUnsubscribedEvidenceLabel } from '../pages/subscriptions/subscriptionPageModel';

const formatText = (value, fallback = 'Unknown') => {
  const text = String(value || '').trim();
  return text ? text.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : fallback;
};

export const SubscriberRecordWorkflow = ({subscriber,onClose}) => {
  const [step,setStep]=useState(null);
  const status=formatText(subscriber.status);
  const plan=formatText(subscriber.type);
  const identity=getSubscriberIdentity(subscriber);
  const subscribed=getSubscriptionDateEvidenceLabel(subscriber);
  const unsubscribed=getUnsubscribedEvidenceLabel(subscriber);
  return <div className="min-w-0 space-y-4 pb-5" data-subscriber-workflow-stage={step || 'summary'}>
    <WorkflowSheetHeader title={step==='activity'?'View details':'Subscriber details'} onBack={step?()=>setStep(null):undefined}/>
    {!step && <>
      <FinanceRecordOverview kind="subscriber" icon={identity.category.icon} name={subscriber.email || 'Unknown subscriber'} context={plan} tone={identity.category.tone} state={{label:status,className:getSubscriberStatusTone(subscriber.status)}}/>
      <WorkflowGroup family="metric" iconRows>
        <WorkflowRow icon={Calendar} label="Joined" detail={getJoinedDateLabel(subscriber)} valueOnRight/>
      </WorkflowGroup>
      <WorkflowGroup family="action" iconRows>
        <WorkflowRow icon={FileText} label="View details" onClick={()=>setStep('activity')}/>
      </WorkflowGroup>
      <CopilotActionButton compact label="Explain this subscriber" request={createSubscriberRecordRequest({subscriber})} onBeforeOpen={onClose}/>
    </>}
    {step==='activity' && <><WorkflowGroup family="metric" iconRows>
      <WorkflowRow icon={identity.category.icon} tone={identity.category.tone} label="List type" detail={plan} valueOnRight/>
      <WorkflowRow icon={Calendar} label="Joined" detail={getJoinedDateLabel(subscriber)} valueOnRight/>
      {subscribed && <WorkflowRow icon={Calendar} label="Subscribed" detail={subscribed} valueOnRight/>}
      <WorkflowRow icon={CheckCircle2} label="Welcome email" detail={getWelcomeEmailEvidenceLabel(subscriber)} valueOnRight/>
      {unsubscribed && <WorkflowRow icon={MailX} label="Unsubscribed" detail={unsubscribed} valueOnRight/>}
    </WorkflowGroup><p className="px-2 text-xs text-muted-foreground">Subscriber and email changes are not available from this page.</p></>}
  </div>;
};

export const SubscriptionModal = ({isOpen,onClose,subscriber,mode,canRead=false}) => {
  const viewMode = canRead && mode === 'view' && Boolean(subscriber?.id);
  const title=viewMode?'Subscriber details':'Subscriber changes unavailable';
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title={title} workflowActive onWorkflowClose={onClose}
    workflow={viewMode && isOpen?<SubscriberRecordWorkflow key={subscriber.id} subscriber={subscriber} onClose={onClose}/>:
      <><WorkflowSheetHeader title={title}/><p className="px-2 text-sm text-muted-foreground">Adding subscribers and sending emails are not available here.</p></>}/>;
};

export default SubscriptionModal;
