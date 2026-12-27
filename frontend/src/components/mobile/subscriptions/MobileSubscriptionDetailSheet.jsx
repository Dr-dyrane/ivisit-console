import {CopilotActionButton} from '../../../features/copilot';
import {createSubscriberRecordRequest} from '../../../features/copilot/finalDomainRequests';
import React from 'react';
import { BadgeCheck, Clock, Crown, Eye, Mail } from 'lucide-react';
import { resolveVital } from '../../../constants/vitalTracks';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import {
  dateLabel,
  normalizeSubscriptionStatus,
  planLabel,
} from './mobileSubscriptionModel';

export const MobileSubscriptionDetailSheet = ({ activeSubscriber, onClose, onView }) => {
  if (!activeSubscriber) return null;

  const status = normalizeSubscriptionStatus(activeSubscriber);
  const paid = activeSubscriber.type === 'paid';
  const vital = resolveVital('subscription', status);

  return (
    <MobileDetailSheet
      summaryWorkflow compactSummary secondaryFocus workflowDisclosure
      isOpen={!!activeSubscriber}
      onClose={onClose}
      icon={paid ? Crown : Mail}
      iconTone={vital?.tone}
      eyebrow="Subscriber"
      title={activeSubscriber.email || 'No email'}
      statusPill={vital?.pill}
      vital={vital ? { ...vital, label: 'Subscription status' } : null}
      summaryActions={<><WorkflowGroup iconRows family="metric">
        {[
        { icon: Crown, label: 'List type', value: ['free','paid'].includes(activeSubscriber.type) ? planLabel(activeSubscriber.type) : 'Unknown' },
        { icon: Clock, label: 'Subscribed', value: dateLabel(activeSubscriber.subscription_date || activeSubscriber.created_at) },
      ].map(({icon,label,value})=><WorkflowRow key={label} icon={icon} label={label} detail={value ?? 'Unavailable'} valueOnRight summary/>)}
      </WorkflowGroup>
        <WorkflowRow label="Details" icon={Eye} onClick={()=>{onClose(); onView?.(activeSubscriber);}} />
      <CopilotActionButton compact label="Explain this subscriber" request={createSubscriberRecordRequest({subscriber:activeSubscriber})} onBeforeOpen={onClose}/>
      </>}
      secondaryLabel="Subscriber information"
      secondaryIslands={[
        { icon: BadgeCheck, label: 'Status', value: vital?.pill?.label || status },
        { icon: Mail, label: 'Welcome email', value: activeSubscriber.welcome_email_sent === true ? 'Sent' : activeSubscriber.welcome_email_sent === false ? 'Not sent' : 'Unavailable' },
      ].map(field=>({...field,valueOnRight:true}))}
      primary={{
        label: 'Details',
        icon: Eye,
        onClick: () => {
          onClose();
          onView?.(activeSubscriber);
        },
      }}
    />
  );
};
