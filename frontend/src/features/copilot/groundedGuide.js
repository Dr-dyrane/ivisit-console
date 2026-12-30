import {isDoctorCreateQuestion} from './iviDoctorCreateIntent';
import {isBedCapacityQuestion} from './iviBedIntent';
import {isIviBedRecommendationQuestion,getIviBedRecommendationReply} from './iviBedRecommendation';
import {guideAliases,guideStepDirection} from './conversationLanguage';
import {lookupIviWorkflowKnowledge} from './iviWorkflowKnowledge';
import { COPILOT_COMMAND_IDS as C } from './model/copilotContracts';
import {scheduledCareRelease} from '../../config/scheduledCareRelease';
import {getHospitalOperatorScope} from './hospitalIntent';
import { getCopilotCommand } from './registry/copilotCommandRegistry';

const topic = (id,title,roles,keywords,commandId,actionId,steps) => Object.freeze({
  id,title,roles:Object.freeze(roles),keywords:Object.freeze(keywords),commandId,actionId,steps:Object.freeze(steps.map(Object.freeze)),
});

const SETUP_TOPICS = ['invite-staff', 'invite-driver', 'register-unit'];
const hasSetupScope = profile => profile.role === 'admin' ||
  (profile.role === 'org_admin' && Boolean(profile.organization_id) &&
   profile.organization_scope?.state === 'ready' && profile.organization_scope.organizationId === profile.organization_id);

const GUIDE_TOPICS = Object.freeze([
  topic('invite-driver','Invite an ambulance driver',['admin','org_admin'],['add driver','add a driver','add an ambulance driver','create driver','create a driver','create a driver account','invite driver','invite a driver','invite an ambulance driver','onboard a driver','set up a driver'],C.OPEN_DRIVER_INVITE,'setup.invite_driver',[
    {title:'Check for an existing account',body:'If the driver already belongs to your organization, review their Users record instead of inviting them again.'},
    {title:'Prepare the driver invitation',body:'The invitation sheet starts with Provider → Driver selected. Enter their email and review the role and organization before sending.'},
    {title:'Wait until they qualify',body:'An invitation does not mean the driver has joined, been verified, or can be assigned. Select them on the unit only when they appear as eligible.'},
  ]),
  topic('invite-staff','Invite a staff member',['admin','org_admin'],['add staff','add a staff member','add a team member','create user','create a user','create staff','create a staff account','invite staff','invite facility staff','invite user','invite a user','invite a teammate','invite a staff member'],C.OPEN_STAFF_INVITE,'setup.invite_staff',[
    {title:'Check Users first',body:'Review an existing account before inviting the person again. Use the invitation when the person should accept their own access.'},
    {title:'Review the invitation',body:'Enter their email and choose the appropriate access role. Review the role and organization in the invitation sheet before sending.'},
  ]),
  topic('register-unit','Register an ambulance',['admin','org_admin'],['add ambulance','add an ambulance','create ambulance','create an ambulance','register ambulance','register an ambulance','add a new ambulance','register a unit','add a unit','first ambulance'],C.OPEN_FLEET_REGISTRATION,'setup.register_unit',[
    {title:'Check the prerequisites',body:'Use an authorized base. Choose a joined, eligible, unassigned driver or select Assign later.'},
    {title:'Review the unit',body:'Review before saving. To add a driver later, open the unit and choose Responder. Registration and dispatch readiness are separate.'},
  ]),
  topic('add-hospital','Add a hospital',['org_admin'],['add hospital','register hospital','new hospital','claim hospital','add a hospital','register a hospital','claim a hospital','add new hospital'],C.OPEN_FACILITIES,'organization.facilities',[
    {title:'Open Hospitals',body:'Select Add hospital to begin.'},
    {title:'Identify the hospital',body:'Search the existing directory first. Follow the existing listing or new hospital path, then confirm its location.'},
    {title:'Review and submit',body:'Add the required evidence when prompted and review your submission. Verification is a separate approval, not automatic.'},
  ]),
  topic('beds','Manage bed capacity',['org_admin'],['bed capacity','available beds','update beds','manage beds','bed availability','set up initial beds','set up the first beds','initialize bed inventory','first bed setup','first bed inventory'],C.OPEN_HOSPITAL_BEDS,'manage.beds',[
    {title:'Find the facility',body:'Choose the hospital within your assigned scope.'},
    {title:'Find the right capacity action',body:'In Beds, choose Add bed → Set up capacity first if shown. If Add bed is not shown, open Total capacity and check whether Console offers first-time setup. A missing report is not zero.'},
    {title:'Confirm and check the saved counts',body:'Increasing an existing total leaves reported availability unchanged. First-time inventory setup separately records the total, free beds and ICU beds included in that free count. Review before choosing Confirm capacity; then check the confirmation and reopen Beds to verify. Ivi does not save changes.'},
  ]),
  topic('pricing','Review service pricing',['org_admin'],['service pricing','hospital pricing','update a price','room prices'],C.OPEN_HOSPITAL_PRICING,'manage.hospital_pricing',[
    {title:'Choose a hospital',body:'Open the assigned hospital pricing workflow.'},
    {title:'Find the service',body:'Review the existing service or room category and current rate. A listed rate is not a patient payment.'},
    {title:'Review the permitted controls',body:'Use the pricing sheet if change controls are available. Review the actual currency and rate before saving.'},
  ]),
  topic('fleet','Review hospital ambulances',['org_admin'],['manage ambulances','hospital fleet','fleet availability'],C.OPEN_HOSPITAL_FLEET,'manage.hospital_fleet',[
    {title:'Choose a hospital',body:'Open its fleet within your assigned facility scope.'},
    {title:'Inspect a vehicle',body:'Review its availability, assignment and operational details. If Add ambulance is available, use the existing facility registration workflow.'},
    {title:'Keep active work visible',body:'Follow the available actions in its record. An active assignment is not the same as readiness for a new dispatch.'},
  ]),
  topic('add-doctor','Add doctor',['admin','org_admin'],['add doctor','add a doctor','create doctor','create a doctor'],C.OPEN_DOCTOR_CREATE,'roster.create_doctor',[
    {title:'Open the doctor form',body:'Choose a facility you can manage and enter the doctor details. This creates a clinical directory record, not a login account.'},
    {title:'Review and confirm',body:'Review the details in Roster and choose Add doctor to save. Nothing is saved by Ivi.'},
  ]),
  topic('schedules','Review staff schedules',['admin','org_admin'],['staff schedule','add shift','staff roster','schedule shift'],C.OPEN_SCHEDULES,'prepare.schedules',[
    {title:'Open Staff',body:'Choose the scheduling view in Staff.'},
    {title:'Review the roster',body:'Choose the appropriate staff member and date. Check existing shifts before making any change.'},
    {title:'Use the permitted schedule action',body:'The scheduling workflow manages staff availability. It does not book an appointment for a patient.'},
  ]),
  topic('approvals','Review verification',['admin','org_admin'],['verification status','review approval','verification documents','hospital verification'],C.OPEN_APPROVALS,'review.approvals',[
    {title:'Open Approvals',body:'Review the verification requests visible in your scope.'},
    {title:'Inspect evidence',body:'Open the relevant record to see the available status and evidence. A document review is distinct from facility activation.'},
    {title:'Follow the record controls',body:'Only authorized reviewers can make the review decision. Organization users can track the response and follow the permitted correction path.'},
  ]),
  topic('visits','Find a visit or appointment',['admin','org_admin','provider'],['find visit','appointment status','scheduled visit','visit history'],C.OPEN_VISITS,'guide.visits',[
    {title:'Open Visits',body:'Use the directory to find an accessible recent or scheduled visit.'},
    {title:'Open its details',body:'Review the visit status and schedule information available to your role.'},
    {title:'Follow the permitted next step',body:'The owning visit workflow validates the current lifecycle. This guide does not create a patient appointment.'},
  ]),
  topic('support','Create a support request',['admin','org_admin','provider'],['support request','support ticket','report a problem','contact support'],C.OPEN_SUPPORT,'guide.support',[
    {title:'Open Support',body:'Select the new request action.'},
    {title:'Describe the issue',body:'Enter a concise subject and message, then choose the relevant category and priority.'},
    {title:'Review the request',body:'Submit from the support workflow. You can return to Support to track your request status.'},
  ]),
  topic('payments','Review payments',['admin','org_admin'],['payment history','review payments','wallet balance','transaction history'],C.OPEN_FINANCE,'emergency.finance',[
    {title:'Open Payments',body:'Review the payments and ledger views available to your role.'},
    {title:'Read the record',body:'Choose a transaction to inspect its amount, currency, status and reference.'},
    {title:'Check what was settled',body:'A recorded payment is not necessarily an available balance or a completed payout. Follow the record status and the permitted finance controls.'},
  ]),
  topic('settings','Find account settings',['admin','org_admin','provider','dispatcher','sponsor','viewer'],['account settings','edit profile','change password','workspace settings'],C.OPEN_SETTINGS,'guide.settings',[
    {title:'Open Settings',body:'Choose the section that matches your account or workspace task.'},
    {title:'Review the current value',body:'Open the relevant record or preference, then use the edit control if available.'},
    {title:'Confirm the change there',body:'Any change is saved in the owning settings workflow. Authentication or verification may be required.'},
  ]),
  topic('requests','Review emergency requests',['admin','org_admin','provider','dispatcher'],['emergency request','review request','patient request','emergency requests','review requests'],C.OPEN_REQUESTS,'review.requests',[
    {title:'Open Requests',body:'Use the request directory to find the relevant request.'},
    {title:'Open the record',body:'Review the current status, patient and assigned service details shown in your scope.'},
    {title:'Follow the available action',body:'The request sheet shows the next action allowed for your role and the current status.'},
  ]),
  topic('dispatch','Dispatch an ambulance',['admin','org_admin','dispatcher'],['dispatch an ambulance','dispatch ambulance','assign an ambulance','assign a responder','send a responder','dispatch a unit','dispatching','dispatch request'],C.OPEN_REQUESTS,'review.requests',[
    {title:'Choose the request',body:'Open Requests and select the exact ambulance request in your authorized workspace.'},
    {title:'Check readiness',body:'Review the request status and payment confirmation. The dispatch service checks eligible staffed units, fresh location and organization scope.'},
    {title:'Confirm the dispatch',body:'Use the request’s available dispatch action. An offer is not an accepted ride; track the responder’s response in Requests or Live Map.'},
  ]),
  topic('map','Track a live ride',['admin','org_admin','provider','dispatcher'],['live map','track ride','tracking','track ambulance','track a ride','track a live ride'],C.OPEN_LIVE_MAP,'track.live',[
    {title:'Open Live Map',body:'The map shows operational locations you are permitted to see.'},
    {title:'Select a ride',body:'Choose the request or assigned ambulance to focus the map.'},
    {title:'Read the tracking state',body:'Use the visible route and tracking details. When location or telemetry is unavailable, do not treat an estimate as a live position.'},
  ]),
]);

export const getGuideTopics = (profile, canReach, canCreateHospital) => !profile?.id || profile.is_active === false || typeof canReach !== 'function' ? [] :
  GUIDE_TOPICS.filter(entry => entry.roles.includes(profile.role) &&
    canReach(profile,getCopilotCommand(entry.commandId)?.destination) &&
    (!SETUP_TOPICS.includes(entry.id) || hasSetupScope(profile)) &&
    (entry.id !== 'add-hospital' || canCreateHospital === true) &&
    (!['beds','pricing','fleet'].includes(entry.id) || Boolean(getHospitalOperatorScope(profile))) &&
    (entry.id !== 'add-doctor' || profile.role === 'admin' || Boolean(profile.organization_id)) &&
    (entry.id !== 'schedules' || scheduledCareRelease.scheduleReads) &&
    (entry.id !== 'dispatch' || profile.role === 'admin' || Boolean(profile.organization_id)));

const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export const findGuideTopics = (question, topics) => {
  const query = ' ' + normalize(question) + ' ';
  if (!normalize(question) || isIviBedRecommendationQuestion(question)) return [];
  if (isDoctorCreateQuestion(question)) return topics.filter(entry=>entry.id==='add-doctor');
  if (isBedCapacityQuestion(question)) return topics.filter(entry=>entry.id==='beds');
  const exact=GUIDE_TOPICS.filter(entry => entry.id!=='add-doctor' && [entry.title,...entry.keywords].some(keyword=>query.includes(' '+normalize(keyword)+' ')));
  if(exact.length)return topics.filter(entry=>exact.some(match=>match.id===entry.id));
  const aliases=guideAliases(question);
  if(!aliases.length||lookupIviWorkflowKnowledge(question))return [];
  return topics.filter(entry=>aliases.includes(entry.id));
};

export const getGuideCommand = (topicId,topics) => {
  const entry = topics.find(candidate=>candidate.id===topicId);
  if (!entry) return null;
  const registered = getCopilotCommand(entry.commandId);
  if (!registered || !registered.actionIds.includes(entry.actionId)) return null;
  return {command:{id:entry.commandId},actionId:entry.actionId};
};


// The public workflow catalogue describes capabilities, not access to records.
// A recognized but unauthorized intent gets truthful guidance, never a route
// or mutation command. Only getGuideTopics/getGuideCommand grant navigation.
const roleNames={admin:'platform administrators',org_admin:'organization administrators',provider:'providers',dispatcher:'dispatchers',sponsor:'sponsors',viewer:'viewers'};
const listedRoles=roles=>roles.map(role=>roleNames[role]||role).join(', ');
export const getGuideAccessAdvice=(question,profile,allowedTopics=[])=>{
  const available=new Set(allowedTopics.map(topic=>topic.id));
  const specific=lookupIviWorkflowKnowledge(question,{allowedTopics:GUIDE_TOPICS})?.navigationTopic;
  const matched=findGuideTopics(question,GUIDE_TOPICS);
  // Specific public how-to answers also need a role explanation if their canonical destination is unavailable.
  if(specific&&!matched.some(topic=>topic.id===specific)){const candidate=GUIDE_TOPICS.find(topic=>topic.id===specific);if(candidate)matched.push(candidate);}
  return matched.filter(topic=>!available.has(topic.id)).map(topic=>{
    let detail;
    if(!profile?.id||profile.is_active===false)detail='This workflow requires an active, authorized account.';
    else if(topic.id==='add-hospital'){
      if(profile.role!=='org_admin')detail='A verified organization administrator must register the hospital for their organization. Your current role cannot submit on their behalf. Direct the organization administrator to Hospitals > Add hospital.';
      else if(!profile.organization_id||profile.organization_scope?.state!=='ready'||profile.organization_scope?.organizationId!==profile.organization_id)detail='Hospital registration requires an authorized organization workspace. Your current organization scope is unavailable; complete or resolve workspace setup before trying again.';
      else if(profile.organization_scope?.verificationStatus!=='verified'||!['complete','completed'].includes(profile.onboarding_status))detail='Hospital registration requires completed onboarding and a verified organization. Finish the available verification steps before registration.';
      else detail='Hospital registration is not currently available in this workspace.';
    }else if(!topic.roles.includes(profile.role))detail=topic.id==='support'?'Only platform administrators, organization administrators and providers can create support requests here. Your current role cannot submit one.':'This workflow is available to '+listedRoles(topic.roles)+'. Your current role does not have access.';
    else if(SETUP_TOPICS.includes(topic.id)&&!hasSetupScope(profile))detail='This action requires an authorized organization workspace. Your current scope is unavailable.';
    else if(topic.id==='dispatch'&&profile.role!=='admin'&&!profile.organization_id)detail='Dispatch requires an authorized organization workspace. Your current dispatch scope is unavailable.';
    else if(['beds','pricing','fleet'].includes(topic.id)&&!getHospitalOperatorScope(profile))detail='This workflow requires a hospital assigned to an authorized organization workspace. Your current facility scope is unavailable.';
    else detail='Your role may use this workflow, but it is not currently available within your authorized workspace.';
    return {id:topic.id,title:topic.title,detail};
  });
};

// Session memory contains verified intent labels, not arbitrary user input.
// Preserve exact known how-to phrases for recognizable history; everything
// else reduces to static topic labels or a generic unmatched question.
const safePhrases=new Set(GUIDE_TOPICS.flatMap(topic=>[topic.title,...topic.keywords]).flatMap(phrase=>[
  phrase,'How do I '+phrase,'I want to '+phrase,'I need to '+phrase,'Please '+phrase,
]).map(normalize));
['How do I find account settings?','How do I view requests?','I want to create a support ticket','I want to add a hospital','Dispatch queue','Completed rides','Request review','Approval review','What can I do?','What can I do instead?','What else can I do?','What are my options?','Why not?','Why?','What should I do next?','What next?','Go back a step','Can you do it for me?'].forEach(phrase=>safePhrases.add(normalize(phrase)));
// Social turns are local and intentionally never produce tool or write intents.
export const getIviSocialReply=question=>{
  const q=normalize(question);
  const reply=(title,body)=>({kind:'social',title,body,topicIds:[]});
  if(/^(?:(?:hi|hey|hello|good morning|good afternoon|good evening)(?: ivi)?|ivi (?:hi|hey|hello))$/.test(q))
    return reply('Hi there!','What can I help you with today?');
  if(/^(?:(?:hi |hey |hello )?ivi )?how (?:are you|are you doing|s it going)(?: ivi)?$/.test(q))
    return reply('I’m here.','Ready when you are. What are we working on?');
  if(/^(?:thank you|thanks|thank you so much|thanks a lot)(?: ivi)?$/.test(q))
    return reply('You’re welcome.','I’m here if you need anything else.');
  if(/^(?:who are you|what are you|who is ivi|what is ivi|what s your name)(?: ivi)?$/.test(q))
    return reply('I’m Ivi.','I can guide you around your workspace, check available information and help prepare authorized actions for your review.');
  return null;
};
export const safeArchiveQuestion=(question)=>{
  const value=String(question||'').trim();
  if(getIviSocialReply(value)&&/^[a-zA-Z ,.!?'-]{1,100}$/.test(value))return value;
  if(/^[a-zA-Z .?!'-]{1,100}$/.test(value)&&safePhrases.has(normalize(value)))return value;
  const matches=findGuideTopics(value,GUIDE_TOPICS);
  return matches.length===1?matches[0].title:'Unrecognized question';
};

export const getGuideTopicTitle = id => GUIDE_TOPICS.find(entry=>entry.id===id)?.title || "";

// Capability questions are answered from the current authorized catalogue, not
// guessed by the interpreter. The prior topic is a public identifier only.
export const getGuideContextTopic = question => {
  const found=findGuideTopics(question,GUIDE_TOPICS);
  return found.length===1?found[0].id:null;
};
const relatedTopics={
  'register-unit':['dispatch','map','requests','fleet','invite-driver'],
  fleet:['dispatch','map','requests'],dispatch:['requests','map','fleet'],map:['dispatch','requests','fleet'],
  'add-hospital':['approvals','beds','pricing','fleet'],beds:['requests','visits','pricing'],pricing:['payments','beds'],
  schedules:['visits','requests'],approvals:['add-hospital','settings'],visits:['schedules','requests'],
  support:['settings'],payments:['approvals','pricing'],requests:['dispatch','map','visits'],settings:['support'],
};
export const getGuideCapabilityReply=(question,activeTopic,profile,topics=[])=>{
  const social=getIviSocialReply(question);if(social)return social;
  const bedRecommendation=getIviBedRecommendationReply(question,topics);if(bedRecommendation)return bedRecommendation;
  if(!/^(?:what (?:else )?(?:can|may|am i allowed to) i? ?(?:do|access)|what (?:are my|other) (?:options|permissions)|what can i do instead|how can i help|what do i have access to|what can my role do|what can i do with ambulances|what can i do here|what am i able to do|what can you help me with|what are my available actions)[?.!]?$/i.test(String(question||'').trim()))return null;
  if(/with ambulances/i.test(question))activeTopic='fleet';
  const related=[activeTopic,...(relatedTopics[activeTopic]||[])];
  const relevant=topics.filter(entry=>related.includes(entry.id)).sort((a,b)=>related.indexOf(a.id)-related.indexOf(b.id));
  const candidates=relevant.length?relevant:topics;
  const role={admin:'platform administrator',org_admin:'organization administrator',provider:'provider',dispatcher:'dispatcher',sponsor:'sponsor',viewer:'viewer'}[profile?.role];
  const subject=activeTopic==='register-unit'||activeTopic==='fleet'||activeTopic==='dispatch'||activeTopic==='map'?'ambulance operations':getGuideTopicTitle(activeTopic);
  const body=!candidates.length?'There are no verified workflows available within your current access.':relevant.length?
    `As a ${role||'user'}, you can use these verified workflows for ${subject||'this task'}.`:
    `As a ${role||'user'}, you do not have an available workflow for ${subject||'that task'}. Here are the verified workflows you can use instead.`;
  return {title:'What you can do',body:activeTopic?body:candidates.length?`As a ${role||'user'}, these are your available workflows.`:body,topicIds:candidates.map(entry=>entry.id)};
};

// Resolve short conversational turns against the last verified topic. A draft
// intent never executes: the existing confirmation workflow owns submission.
export const getGuideFollowup = (question,activeTopic) => {
  if(!activeTopic || !getGuideTopicTitle(activeTopic))return null;
  const q=normalize(question);
  if(/^(?:why|why not|why can t i|why am i not allowed|why can t i do that|why is that unavailable|why don t i have access|why can t i access it|why can t i add it)$/.test(q))return 'explain';
  const direction=guideStepDirection(q);
  if(direction)return direction;
  if(/^(?:do it here|can you do it here|can you do it for me|help me do it|let s do it|start here|create it here|start the draft)$/.test(q))return 'draft';
  return null;
};

/** Conditional guidance only: this never reads or claims current dispatch state. */
export const getDispatchBlockerFollowup = question => {
  const q=normalize(question);
  const condition=q.replace(/^(?:what (?:if|about)|and(?: what if)?|but(?: what if)?|suppose) /,'');
  if(/^(?:(?:there s|there is|we have|i see) )?no (?:eligible |available |assigned )?drivers?(?: (?:is |are )?(?:assigned|available|listed))?$/.test(condition))
    return 'Use a dispatch-ready unit with an eligible driver. If none is available, ask your organization’s fleet administrator to check staffing before you offer the ride.';
  if(/^(?:(?:there s|there is|we have|i see) )?no (?:eligible |available )?(?:ambulances?|vehicles?|units?)(?: (?:is |are )?(?:available|listed))?$/.test(condition))
    return 'If the request shows no eligible unit, check availability and staffing with your organization before offering the ride. A unit being listed does not make it dispatch-ready.';
  return null;
};
