import { ProgressiveAddress } from '../address/ProgressiveAddress';
import { addressReady, formatAddress } from '../address/addressModel';
import React, { useEffect, useState } from 'react';
import { Ambulance, Building2, Calendar, Check, Clock, CreditCard, Hash, Mail, MapPin, Phone, Shield, UserRound, UserRoundMinus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { demoPreviewEnabled } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getOrganizationOptions } from '../../services/organizationsService';
import { canReviewStaffDeparture, departStaffForReview, departureErrorMessage, departedRecord } from '../../services/profiles/staffDepartureReview';
import { handleApiError } from '../../utils/errorHandler';
import { CopilotActionButton } from '../../features/copilot';
import { createUsersRecordRequest } from '../../features/copilot/usersEvidence';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetNavigationProvider } from '../mobile/canon/WorkflowSheetNavigation';
import { UserIdentityFallback } from '../pages/users/UserIdentityFallback';
import { ProfileIdentityHero } from '../ui/ProfileIdentityHero';
import { Input } from '../ui/input';
import { WorkflowHeading, WorkflowGroup, WorkflowRow, WorkflowField, WorkflowPrimary, workflowFieldControlClass } from './hospital/HospitalWorkflowLayout';
import { getRoleMeta, formatJoinedDate, getUserInitials, canEditUserField, getUsersProjection } from '../pages/users/usersPageModel';

const orgRoles = ['provider','viewer','dispatcher'];
const allRoles = [...orgRoles,'patient','sponsor','org_admin','admin'];
const types = ['doctor','driver','paramedic','ambulance_service','pharmacy','clinic','hospital','ambulance'];
const label = value => String(value || '').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const fields = {
  full_name:['Full name',UserRound], username:['Username',UserRound], phone:['Phone',Phone], date_of_birth:['Date of birth',Calendar], address:['Address',MapPin], gender:['Gender',UserRound], role:['Role',Shield], organization_id:['Organization',Building2], provider_type:['Provider type',Users], bvn_verified:['Identity verification',Shield],
};


export const UserRecordWorkflow = ({isOpen=true,onClose,user,mode,onSave,onDeparted,embedded=false}) => {
  const auth=useAuth();
  const admin=auth.isAdmin(),orgAdmin=auth.isOrgAdmin();
  const [departure,setDeparture]=useState(null),[departureError,setDepartureError]=useState('');
  const [record,setRecord]=useState(user||{}),[group,setGroup]=useState(null),[editing,setEditing]=useState(null),[draft,setDraft]=useState(''),[nextType,setNextType]=useState(''),[nextOrg,setNextOrg]=useState(''),[organizations,setOrganizations]=useState([]),[saving,setSaving]=useState(false),[orgError,setOrgError]=useState(false);
  useEffect(()=>{setRecord(user||{});setGroup(null);setEditing(null);setDeparture(null);setDepartureError('');},[isOpen,user?.id]);
  useEffect(()=>{if(!isOpen||!admin)return;let active=true;setOrgError(false);getOrganizationOptions({ limit: 200 }).then(r=>{if(active)setOrganizations(r||[]);}).catch(()=>{if(active)setOrgError(true);});return()=>{active=false;};},[isOpen,admin]);
  const privateOmitted=field=>record.directory_private_fields_omitted===true&&['date_of_birth','address','gender'].includes(field);
  const editable=field=>!privateOmitted(field)&&Boolean(onSave)&&canEditUserField({admin,orgAdmin,orgId:auth.orgId,actorId:auth.user?.id,target:record,field});
  const edit=field=>{if(!editable(field))return;setDraft(field==='address'?{}:field==='bvn_verified'?String(Boolean(record[field])):(record[field]??''));setNextType(record.provider_type||'');setNextOrg(record.organization_id||'');setEditing(field);};
  const name=record.full_name||record.username||'Unnamed user';
  const role=record.role||record.profile_role||'unknown';
  const projection=getUsersProjection(record);
  const orgName=record.organization_name||organizations.find(o=>o.id===record.organization_id)?.name;
  const row=(field,detail)=>{const [fieldLabel,Icon]=fields[field];return <WorkflowRow key={field} icon={Icon} label={fieldLabel} detail={detail??record[field]??'Not set'} valueOnRight {...(editable(field)?{onClick:()=>edit(field)}:{})}/>;};
  const roleChange=editing==='role';
  const needProvider=roleChange&&draft==='provider';
  const needOrg=roleChange&&['provider','org_admin'].includes(draft)&&!record.organization_id;
  const clearingAddress = editing === 'address' && Boolean(record.address) && draft?.clear === true;
  const incompleteAddress = editing === 'address' && !clearingAddress && !addressReady(draft);
  const save=async event=>{
    event.preventDefault();if(saving||!editing||!editable(editing))return;
    if(incompleteAddress)return;
    const value = editing === 'address'
      ? (clearingAddress ? '' : formatAddress(draft))
      : typeof draft === 'string' ? draft.trim() : draft;
    if(editing==='full_name'&&!value){toast.error('Full name is required');return;}
    if(roleChange&&(!(admin?allRoles:orgRoles).includes(value)||needProvider&&!types.includes(nextType)||needOrg&&(!admin||!organizations.some(o=>o.id===nextOrg))))return;
    if(editing==='provider_type'&&!types.includes(value))return;
    if(editing==='organization_id'&&!organizations.some(o=>o.id===value))return;
    let payload={[editing]:editing==='bvn_verified'?value==='true':value};
    if(roleChange){payload.provider_type=value==='provider'?nextType:'';if(needOrg)payload.organization_id=nextOrg;}
    setSaving(true);
    try{await onSave(payload);setRecord(prev=>({...prev,...payload,...(payload.organization_id?{organization_name:organizations.find(o=>o.id===payload.organization_id)?.name}:{} )}));setEditing(null);toast.success('User updated successfully');}catch(error){handleApiError(error,'update');}finally{setSaving(false);}
  };
  const canDepart=canReviewStaffDeparture({actorId:auth.user?.id,actorRole:admin?'admin':orgAdmin?'org_admin':null,organizationId:auth.orgId,record});
  const confirmDeparture=async()=>{
    if(saving||!canDepart)return;
    setSaving(true);setDepartureError('');
    try{
      const receipt=await departStaffForReview(record,auth.user?.id);
      setRecord(prev=>departedRecord(prev,receipt));
      setDeparture('done');onDeparted?.();
    }catch(error){setDepartureError(departureErrorMessage(error));}
    finally{setSaving(false);}
  };
  const select=(id,value,change,options)=> <select id={id} autoFocus={id==='user-field'} className={`${workflowFieldControlClass} w-full text-base`} value={value} onChange={e=>change(e.target.value)} required disabled={saving}><option value="" disabled>Select an option</option>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  const status={label:record.bvn_verified?'Verified':'Unverified',className:record.bvn_verified?'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200':'bg-muted text-muted-foreground'};
  const heading=departure==='done'?'Access removed':departure==='confirm'?'Remove staff access':editing?`Edit ${fields[editing][0].toLowerCase()}`:group==='contact'?'Contact and identity':group==='access'?'Role and access':group==='activity'?'Activity':group==='details'?'View details':'User details';
  const workflow=<form onSubmit={save} className="min-w-0 space-y-3" data-user-workflow-stage={departure|| (editing?'edit':group||'summary')}>
    <WorkflowHeading title={heading} onBack={departure==='done'?undefined:departure?()=>{setDeparture(null);setDepartureError('');}:editing?()=>setEditing(null):group?()=>setGroup(group==='details'?null:'details'):undefined} backDisabled={saving}/>
    {departure==='done'?<>
      <ProfileIdentityHero centered name={name} initials={getUserInitials(name)} identityArtwork={<UserIdentityFallback initials={getUserInitials(name)} size={80}/>} eyebrow="Former staff" statusPill={{label:'Access removed',className:'bg-muted text-muted-foreground'}}/>
      <p className="text-center text-sm text-muted-foreground">{demoPreviewEnabled?'Demo only. ':''}Account and history retained.</p>
      <WorkflowPrimary onClick={()=>{setDeparture(null);setGroup(null);onClose?.(false);}}>Done</WorkflowPrimary>
    </>:departure==='confirm'?<>
      <ProfileIdentityHero centered name={name} avatar={record.avatar_url||record.image_uri||undefined} initials={getUserInitials(name)} identityArtwork={<UserIdentityFallback user={record} initials={getUserInitials(name)} size={80}/>} eyebrow={getRoleMeta(role).label}/>
      <WorkflowGroup iconRows><WorkflowRow icon={Building2} label="Organization" detail={orgName||'Organization'} valueOnRight/><WorkflowRow icon={Shield} label="Staff access" detail="Removed" valueOnRight/><WorkflowRow icon={Clock} label="Patient and staffing history" detail="Retained" valueOnRight/></WorkflowGroup>
      <p className="text-center text-xs text-muted-foreground">{demoPreviewEnabled?'Demo only. ':''}Active assignments must be resolved first.</p>
      {departureError&&<p role="alert" className="text-sm text-destructive">{departureError}</p>}
      <WorkflowPrimary disabled={saving||!canDepart} onClick={confirmDeparture}>{saving?'Removing access…':'Remove access'}</WorkflowPrimary>
    </>:mode==='create'?<p className="text-sm text-muted-foreground">Use Invite user to create authorized account access.</p>:editing?<>
      {editing==='address' ? <>
        {clearingAddress
          ? <p role="status" className="break-words text-sm">Saving will remove the current address · {record.address}</p>
          : <ProgressiveAddress prefix="user" focus original={record.address} disabled={saving}
              value={draft} onChange={setDraft}/>}
        {record.address && <button type="button" disabled={saving} className="min-h-11 text-sm underline"
          onClick={()=>setDraft(current=>({...current, clear: !clearingAddress}))}>
          {clearingAddress ? 'Undo removal' : 'Remove address'}
        </button>}
      </> :
      <WorkflowField label={fields[editing][0]} htmlFor="user-field">
      {editing==='role'?select('user-field',draft,setDraft,(admin?allRoles:orgRoles).map(v=>({value:v,label:getRoleMeta(v).label}))):editing==='provider_type'?select('user-field',draft,setDraft,types.map(v=>({value:v,label:label(v)}))):editing==='organization_id'?select('user-field',draft,setDraft,organizations.map(o=>({value:o.id,label:o.name}))):editing==='bvn_verified'?select('user-field',draft,setDraft,[{value:'true',label:'Verified'},{value:'false',label:'Unverified'}]):<Input id="user-field" autoFocus type={editing==='date_of_birth'?'date':editing==='phone'?'tel':'text'} value={draft} onChange={e=>setDraft(e.target.value)} className={workflowFieldControlClass} disabled={saving}/>}
      </WorkflowField>}
      {needProvider&&<WorkflowField label="Provider type" htmlFor="user-provider">{select('user-provider',nextType,setNextType,types.map(v=>({value:v,label:label(v)})))}</WorkflowField>}
      {needOrg&&admin&&<WorkflowField label="Organization" htmlFor="user-organization">{select('user-organization',nextOrg,setNextOrg,organizations.map(o=>({value:o.id,label:o.name})))}</WorkflowField>}
      {orgError&&(editing==='organization_id'||needOrg)&&<p role="alert" className="text-sm text-destructive">Organizations are unavailable. Close and try again.</p>}
      <WorkflowPrimary type="submit" disabled={saving||incompleteAddress||needOrg&&!nextOrg||needProvider&&!nextType}>{saving?'Saving…':<><Check className="h-4 w-4"/> Save changes</>}</WorkflowPrimary>
    </>:!group?<>
      <ProfileIdentityHero centered name={name} avatar={(record.avatar_url||record.image_uri||undefined)} initials={getUserInitials(name)} identityArtwork={<UserIdentityFallback user={record} initials={getUserInitials(name)} size={80}/>} eyebrow={getRoleMeta(role).label} statusPill={status}/>
      {projection.onboardingMeta&&<div className="text-center text-xs font-normal text-muted-foreground">{projection.onboardingMeta.label}</div>}
      {projection.fleetAssignment&&<div className="text-center text-xs font-normal text-muted-foreground">{projection.fleetAssignment.label}</div>}
      <WorkflowGroup iconRows family="navigation"><WorkflowRow icon={Mail} label="View details" onClick={()=>setGroup('details')}/></WorkflowGroup>
      <CopilotActionButton label="Explain user access" request={createUsersRecordRequest({role,verified:record.bvn_verified,onboarding:record.onboarding_status,canEdit:editable('full_name')})} onBeforeOpen={()=>onClose?.(false)}/>
    </>:group==='details'?<>      <WorkflowGroup iconRows>{row('full_name',name)}{row('role',getRoleMeta(role).label)}{role==='provider'&&row('provider_type',label(record.provider_type)||'Not set')}{(record.organization_id||role==='provider'||role==='org_admin')&&row('organization_id',orgName||'Organization name unavailable')}</WorkflowGroup>
      <WorkflowGroup iconRows family="action"><WorkflowRow icon={Mail} label="Contact and identity" onClick={()=>setGroup('contact')}/><WorkflowRow icon={Shield} label="Role and access" onClick={()=>setGroup('access')}/><WorkflowRow icon={Clock} label="Activity" onClick={()=>setGroup('activity')}/></WorkflowGroup>
</>:group==='contact'?<WorkflowGroup iconRows>{row('username',record.username||record.profile_username||'Not set')}<WorkflowRow icon={Mail} label="Email" detail={record.email||'Not set'} valueOnRight/>{row('phone',record.phone||'Not set')}{!privateOmitted('date_of_birth')&&row('date_of_birth',record.date_of_birth||'Not set')}{!privateOmitted('address')&&row('address',record.address||'Not set')}{!privateOmitted('gender')&&row('gender',record.gender||'Not set')}<WorkflowRow icon={Hash} label="Account ID" detail={record.display_id||record.id} copyValue={record.id} valueOnRight/></WorkflowGroup>:group==='access'?<WorkflowGroup iconRows>{row('bvn_verified',status.label)}{row('role',getRoleMeta(role).label)}{role==='provider'&&row('provider_type',label(record.provider_type)||'Not set')}{(record.organization_id||role==='provider'||role==='org_admin')&&row('organization_id',orgName||'Organization name unavailable')}{projection.payoutMethod&&<WorkflowRow icon={CreditCard} label="Payout method" detail={projection.payoutMethod} valueOnRight/>}{projection.fleetAssignment&&<WorkflowRow icon={Ambulance} label="Fleet assignment" detail={projection.fleetAssignment.label} valueOnRight/>}{canDepart&&<WorkflowRow icon={UserRoundMinus} label="Remove staff access" onClick={()=>{setDeparture('confirm');setDepartureError('');}}/>}</WorkflowGroup>:<WorkflowGroup iconRows><WorkflowRow icon={Calendar} label="Joined" detail={record.created_at?formatJoinedDate(record.created_at):'Not set'} valueOnRight metaValue/>{projection.lastSignIn&&<WorkflowRow icon={Clock} label="Last sign-in" detail={projection.lastSignIn} valueOnRight metaValue/>}{projection.onboardingMeta&&<WorkflowRow icon={Check} label="Onboarding" detail={projection.onboardingMeta.label} valueOnRight/>}</WorkflowGroup>}
  </form>;
  if(embedded)return <WorkflowSheetNavigationProvider>{workflow}</WorkflowSheetNavigationProvider>;
  return <MobileDetailSheet isOpen={isOpen} onClose={()=>onClose(false)} title="User details" workflowActive workflowCloseDisabled={saving} onWorkflowClose={()=>onClose(false)} workflow={workflow}/>;
};

export const UserModal = props => <UserRecordWorkflow {...props}/>;
