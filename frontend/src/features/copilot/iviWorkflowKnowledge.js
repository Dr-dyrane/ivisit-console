import {cardPaymentGuidance} from './cardPaymentGuidance';
// Source-backed, bounded how-to knowledge. This catalog is NOT an action registry.
// The ledger grades describe evidence at its dated checkpoint, not production
// readiness. A route owner still controls access, reads, writes and confirmation.
import { DOCUMENT_RULES, evidenceGuidance } from '../../components/onboarding/onboardingEvidence';

const entry = (id,title,grade,topic,aliases,body) => Object.freeze({
  id,title,ledgerGrade:grade,topic,aliases:Object.freeze(aliases),body,
});
const e=entry;
export const IVI_WORKFLOW_KNOWLEDGE=Object.freeze([
 e('01A','Add bed inventory','S','beds',['add bed inventory','add beds','increase bed capacity'],'Open the facility’s bed capacity controls. Review the category and total, then use the authorized capacity action. Increasing an existing total does not increase reported available beds. First-time setup separately records the total, currently available beds and included ICU beds when supported.'),
 e('01B','View bed inventory','S','beds',['view bed inventory','view bed capacity'],'Open the assigned facility’s bed capacity view. Read the category and availability separately; missing or stale capacity is not zero.'),
 e('01C','Reconcile bed availability','G','beds',['reconcile bed availability','reconcile bed count'],'Review the capacity and existing reservations. Do not overwrite counters: reconciliation needs an authorized reason and a safe concurrency contract.'),
 e('01D','Edit bed inventory details','G','beds',['edit bed inventory details','rename bed group'],'Review the existing inventory categories; a generic label change is not a verified operation.'),
 e('01E','Reduce or retire bed capacity','G','beds',['reduce bed capacity','retire beds','remove bed inventory'],'Check occupied and reserved dependencies before any reduction. Do not remove capacity directly without an authoritative transaction.'),
 e('01F','Review automated admission change','S','beds',['review automated admission','automatic bed capacity change'],'Compare the request, reservation and capacity record. Completion alone does not establish admission, discharge, or cleaning readiness.'),
 e('02A','Add a bed service','S','pricing',['add bed service','create bed service'],'Open the facility’s pricing workflow and select the bed category. A service offer sets a rate; it does not create inventory.'),
 e('02B','Edit a service price','S','pricing',['edit service price','change a service price','update a price'],'Review the facility, service, unit and currency before using the permitted pricing editor. Existing accepted quotes must remain intact.'),
 e('02C','Disable a service offer','L','pricing',['disable service offer','retire service offer','remove service price'],'Review the exact offer and use its retirement control when authorized. Do not delete a historical accepted quote.'),
 e('02D','Add an ambulance service','S','pricing',['add ambulance service','ambulance service pricing'],'Set the ambulance service rate in the pricing workflow. Fleet registration and service pricing are separate.'),
 e('03A','Add ambulance','S','register-unit',['register ambulance','add an ambulance','register an ambulance'],'Choose a facility and its fleet registration control. Verify the saved unit and identifier; registration does not imply dispatch eligibility.'),
 e('03B','View ambulance details','S','fleet',['view ambulance details','inspect ambulance'],'Open the assigned fleet and select the unit. Review its identity, assigned crew and availability; stale tracking is not a current position.'),
 e('03C','Edit ambulance details','S','fleet',['edit ambulance details','update ambulance information'],'Use the fleet record editor for an authorized unit. Preserve its identity and prior rides when changing details.'),
 e('03D','Assign ambulance crew','L','fleet',['assign ambulance crew','staff an ambulance','assign driver to ambulance'],'Open the eligible ambulance’s staffing controls. Confirm the proposed staff identity and check qualifications and existing assignments.'),
 e('03E','Update ambulance readiness','S','fleet',['update ambulance readiness','ambulance ready','vehicle readiness'],'Readiness reflects actual staffing, qualification and active assignment. Review the unit’s blockers; do not mark an unavailable or unqualified unit ready by hand.'),
 e('03F','Retire ambulance','L','fleet',['retire ambulance','deactivate ambulance'],'Use retirement only for the selected authorized unit. Active obligations must be resolved; the existing retirement flow preserves operational history.'),
 e('04A','Inspect incoming bed request','S','requests',['inspect bed request','review incoming bed request'],'Open the exact request and review its status and permitted reservation/payment details. Do not assume a bed has been reserved.'),
 e('04B','Accept and reserve bed','L','requests',['accept bed request','reserve a bed request'],'Review payment and the available category in the owning request flow. Verify the reservation outcome; an accepted request is not a confirmed admission.'),
 e('04C','Decline or route bed request','S','requests',['decline bed request','route bed request'],'Use the permitted decision on the exact request. Verify the outcome and do not assume the patient has been notified or handed off.'),
 e('04D','Confirm patient admission','M',null,['confirm patient admission','admit patient'],'There is no independently verified admission-specific workflow in the ledger. Generic request completion is not an admission receipt.'),
 e('04E','Record discharge and release bed','M','requests',['record discharge','release bed after discharge'],'After actual discharge or the end of the bed reservation, open the authorized bed request and use Complete when available. The canonical bed completion returns the reserved capacity automatically; verify the completed request and updated inventory. Do not manually add the beds back. Separate cleaning readiness is not established.'),
 e('04F','Mark released bed ready','G',null,['mark bed ready','mark released bed ready'],'A released bed is not automatically cleaned and ready. The separate readiness command is not established in this ledger.'),
 e('04G','Record authorized internal transfer','G',null,['internal transfer','transfer patient internally'],'An internal bed transfer requires a verified atomic ownership and capacity change. No substitute editing of existing reservations is established.'),
 e('04H','Monitor automatic bed match','S','requests',['monitor automatic bed match','automatic bed matching'],'Review the request and actual reservation status. Matching is not proof of admission or available capacity.'),
 e('05A','Review incoming ride request','S','requests',['review ride request','incoming ride request'],'Open Requests and select the authorized ambulance request. Read current payment, dispatch state and assignment before acting.'),
 e('05B','Assign and dispatch a unit','S','dispatch',['assign and dispatch','dispatch a unit','dispatch ambulance'],'Select the exact request and use its dispatch controls with an eligible staffed unit. An offer is not an acceptance; track the responder response.'),
 e('05C','No suitable unit available','G','dispatch',['no suitable unit','no ambulance available','no eligible ambulance'],'Do not dispatch an ineligible or unavailable unit. Keep the request visible and follow the existing operator procedure; no verified automatic escalation is documented.'),
 e('05D','Reassign an active request','O',null,['reassign active request','switch assigned ambulance'],'Reassignment must verify the still-current assignment before releasing or replacing it. Do not use a stale release or dispatch action as a substitute.'),
 e('05E','Monitor automatic match and dispatch','S','map',['monitor automatic dispatch','automatic ride match'],'Inspect the request and assigned unit in Requests or Live Map. The match, offer and responder acceptance are separate states.'),
 e('06A','Review payment details','S','payments',['view payment details','review payment receipt'],'Open the authorized payment record. Compare currency, gross amount, platform fee and status; a payment is not the same as payout balance.'),
 e('06B','Reconcile payment status','S','payments',['reconcile payment status','check settlement'],'Read the canonical payment status and settlement receipt. An uncertain response is not payment success; verify before repeating a financial action.'),
 e('06C','Resolve payment discrepancy','G','payments',['resolve payment discrepancy','payment discrepancy'],'Review the receipt and actual transaction state. The ledger does not establish a generic balance adjustment or discrepancy resolution command.'),
 e('06D','Review authorized refund','G','payments',['review refund','issue refund','refund payment'],'Inspect existing authorized refund evidence if present. A refund receipt is not an instruction to initiate a refund; generic refund initiation is not established.'),
 e('07A','Register a new hospital','L','add-hospital',['register new hospital','register a new hospital'],'Search the directory before registering a new listing. A verified organization administrator can follow the facility registration flow; submission does not make the facility eligible.'),
 e('07B','Correct pending application','S','approvals',['correct pending application','registration changes requested','correct application'],'If a review requested changes, return to the correction workflow and provide the requested evidence. Do not create another organization to correct an application.'),
 e('08A','Claim an existing facility','L','add-hospital',['claim existing facility','claim a hospital','claim existing hospital'],'Search and select the correct unclaimed hospital or clinic listing. Supply evidence connecting your organization to it. Do not claim an already-owned facility through a new listing.'),
 e('09A','Review and decide facility verification','L','approvals',['decide facility verification','approve facility verification'],'Open the authorized approval record and inspect its evidence. Verification and patient-facing activation are separate decisions.'),
 e('09B','Request correction or reject claim','S','approvals',['request correction','reject claim'],'Use the authorized review decision on the exact application with the actual reason. The claimant follows the correction flow; evidence and review history must remain intact.'),
 e('10A','Invite facility staff','S','invite-staff',['invite staff','invite facility staff'],'Open Users in an authorized organization. Use the invitation flow and choose a permitted role; invitation is not active membership.'),
 e('10B','View and change staff responsibilities','L',null,['change staff responsibilities','change staff role'],'Review the staff member in the authorized organization. The existing role and continuity guards protect linked identities and elevated roles.'),
 e('10C','Revoke invitation or staff access','G',null,['revoke invitation','revoke staff access'],'Revoking an invitation, suspending access and retiring staff are distinct. Do not delete an account or its history to revoke organization access.'),
 e('11A','View and configure organization','S',null,['configure organization','view organization details'],'Use the authorized organization or setup view and only its actual edit controls. Facility verification and organization financial readiness are separate.'),
 e('11B','Grant or revoke scoped membership','G',null,['grant membership','revoke membership','change membership scope'],'Scoped membership changes require an authoritative owner-protected lifecycle. Do not substitute account deletion or a raw role edit.'),
 e('12A','Search and confirm pickup','S','requests',['confirm pickup','search pickup location'],'Review the selected pickup address and actual map position in its owning flow. A search suggestion alone is not a confirmed pickup.'),
 e('12B','Correct pickup location','M',null,['correct pickup location','change pickup address'],'A pickup correction needs an authorized coordination and notification workflow. Do not edit coordinates or imply that the assigned responder received a change.'),
 e('13A','Review and correct reported information','M',null,['correct incident information','correct reported information'],'The separate incident correction command is not established. Preserve the original report and use the authorized operator procedure rather than overwriting it.'),
 e('14A','Inspect current unit tracking','O','map',['inspect unit tracking','track unit','current unit location'],'Use Live Map to inspect the authorized assignment. If telemetry is stale or missing, the map cannot establish a current unit position or route ETA.'),
 e('15A','Create or schedule visit','G',null,['schedule patient visit','create patient appointment','book appointment for patient'],'Patient booking is not an operator appointment command. Patient identity, consent and actor attribution are required before any operator-created booking can be enabled.'),
 e('15B','Reschedule or cancel visit','S','visits',['reschedule visit','cancel appointment'],'Open the authorized visit and review the current schedule and lifecycle. Only the controls that are actually enabled may change it.'),
 e('16A','Add or adjust provider slots','S','schedules',['add provider slot','adjust provider slots','set staff availability'],'Open Staff scheduling for the relevant date and provider. Review booked visits and conflicts before making a slot change.'),
 e('17A','Accept assigned run','S','requests',['accept assigned run','accept dispatch offer'],'Open the exact assignment with the authorized responder role. An offer requires responder acceptance; another user cannot infer or impersonate that response.'),
 e('17B','Record verified progress','S','requests',['record ride progress','update ride progress'],'Use the owning assignment controls to record actual verified milestones. Do not represent a position estimate or assumed arrival as verified progress.'),
 e('17C','Report an issue mid-run','M',null,['report issue mid run','report problem during ride'],'The ledger does not establish a distinct live responder issue/escalation command. Follow the existing real-world escalation procedure; a support ticket is not emergency dispatch.'),
 e('18A','Complete request after handoff','S','requests',['complete request after handoff','complete a ride','complete ambulance request'],'Complete only through the authorized request workflow after required verified handoff or patient acknowledgement. Confirm the recorded outcome; do not equate it with clinical discharge.'),
 e('18B','Cancel or withdraw request','S','requests',['cancel emergency request','withdraw request','cancel a ride'],'Select the exact authorized request and review status, payment and assignment obligations. Use the available cancellation path; inspect the outcome before claiming it was cancelled.'),
 e('19A','Read and filter operations statistics','S',null,['operations statistics','filter analytics','view analytics'],'Open Analytics if available to your role. Review the metric, period and scope; unavailable data is not zero and estimates are not confirmed events.'),
 e('20A','Review sponsor impact','G',null,['review sponsor impact','sponsor analytics'],'Sponsor impact attribution is not verified in this ledger. Do not expose patient or financial records or attribute outcomes without an authoritative scoped projection.'),
 e('21A','Request permitted console access','G',null,['request console access','get console access'],'Access must be granted through the appropriate organization or invitation workflow. Ivi cannot grant roles or bypass an authorization gate.'),
 e('22A','Find and switch facility workspace','S',null,['switch facility workspace','switch hospital workspace'],'Use the available workspace/facility selector. A visible facility is not permission to manage it; actions must reflect the freshly authorized scope.'),
 e('23A','Edit profile or preferences','L','settings',['edit profile','change preferences'],'Open Settings and select the profile or preference. Save the exact change there; visiting Settings does not complete setup.'),
 e('23B','Change account security','O','settings',['account security','change password','set up authentication'],'Open Settings security and follow the existing password or authentication procedure. Never provide a password, recovery code or OTP to Ivi.'),
 e('24A','Sign in and recover access','S',null,['recover access','sign in','forgot password'],'Use the Console sign-in or password recovery flow. An expired invite or inaccessible account cannot be bypassed by Ivi; never share a verification code.'),
 e('25A','Start or resume first-use walkthrough','S',null,['resume walkthrough','workspace guide','continue tour','start walkthrough','onboarding tour'],'Open your Workspace guide on Today or in Settings under Get Started. Continue the saved tour if paused; completion does not grant new permissions.'),
 e('26A','Run isolated console demonstration','S',null,['run demo','try demo','demo mode'],'Use the separate Demo experience for sample workflows. Its roles and changes are isolated from actual care, payments and real account setup.'),
 e('27A','Create and reply to support ticket','O','support',['create support ticket','reply to support ticket'],'Use the support workflow to submit a request and verify its receipt. Track existing tickets there; a pending or failed submission is not accepted, and reply authority remains with the owning workflow.'),
 e('28A','Create and manage article','G',null,['create article','publish health news','edit health article'],'Published health news may be read within its allowed scope. Operator publishing, archive and clinical review authority are not established in this ledger.'),
 e('29A','Create or edit insurance plan','G',null,['create insurance plan','edit insurance policy','add insurance plan'],'Insurance details can be reviewed in the authorized view, but trusted policy terms and claim authority must come from the existing verified insurance contract. Do not create or change coverage from chat.'),
 e('30A','Review and manage subscriber consent','G',null,['manage subscriber consent','change newsletter consent'],'Review permitted subscriber records; subscriber consent is not commercial entitlement. Do not alter consent or perform bulk actions without an authoritative lifecycle.'),
 e('31A','View and edit facility details','L',null,['edit facility details','update hospital contact'],'Open the assigned facility profile and review its permitted fields. Edit through the facility controls and verify saved readback.'),
 e('31B','Deactivate facility with review','L',null,['deactivate facility','retire hospital'],'Use the facility retirement review path. Active dependencies must be denied or resolved and patient/staff history retained; do not permanently delete the facility.'),
 e('32A','Review and change service readiness','G',null,['change service readiness','facility readiness'],'Service readiness is derived from actual organization verification, eligibility, staffing, capacity and related prerequisites. A raw flag override is not a verified readiness workflow.'),
]);

const norm=value=>String(value||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const contains=(question,phrase)=>question===phrase||(' '+question+' ').includes(' '+phrase+' ');

// Public registration answers contain no private facts. Never infer evidence
// requirements from the role, location, or untrusted free text.
// Explicit cash how-to only: explanatory, never an operator command or a
// statement about the current payment. The owning request validates authority.
export function getIviCashReviewKnowledge(question,context={}){
 const q=norm(question),profile=context.profile;
 if(!/^(?:how (?:do|can|should) i|how to|why can t i) (?:approve|confirm|review|accept) (?:the |a )?cash(?: payment| approval)?(?: (?:for|on) (?:a |an |the )?(?:bed|ambulance|emergency|ride) request)?$/.test(q))return null;
 const allowed=!profile||Boolean(profile.id&&profile.is_active!==false&&!profile.staff_departed_at&&(profile.role==='admin'||(['org_admin','dispatcher'].includes(profile.role)&&profile.organization_id)));

 return {id:'request-cash-review',title:'Review cash on a request',topic:null,body:allowed?
   'Open Requests and select the correct incoming request. Open Review payment and check the linked pending cash payment, amount and scope. A positive platform fee requires sufficient organization wallet balance; ask your authorized finance contact if coverage is unavailable. If the authorized request offers Approve cash & accept bed or Approve cash & dispatch, review the reservation or eligible responder before confirming; otherwise Approve cash confirms payment separately and the request still needs its next available action. Do not assume payment, bed reservation or dispatch succeeded until the owning record confirms it. If approval is unavailable or the result uncertain, refresh Details rather than repeat a financial action. Payment history is not the approval control.':
   'Cash review belongs to the authorized request operator. Your current role or organization scope cannot approve cash. Ask the organization’s authorized operator to review payment on the exact request.'};
}

// Funding and insufficient-fee questions are policy explanations, not current
// balance lookups, top-up actions, or permission to fabricate a settlement.
export function getIviCashWalletKnowledge(question,context={}){
 const q=norm(question),profile=context.profile;
 const wallet='(?:my |our |the )?organi[sz]ation(?: s)? wallet';
 const funding=new RegExp('^(?:(?:how (?:do|can|should) (?:i|we)|how to) (?:fund|top up|add funds to|deposit funds into) '+wallet+'|can (?:i|we) (?:fund|top up) '+wallet+')$');
 const insufficient=new RegExp('^(?:what happens if|what (?:do|should) (?:i|we) do if|what if) '+wallet+' (?:cannot|can not|can t|does not|doesn t) (?:cover|pay|afford) (?:the |a )?(?:cash (?:service |platform )?fee|platform fee|service fee)(?: for (?:a |the )?cash (?:payment|request))?$');
 if(!funding.test(q)&&!insufficient.test(q))return null;
 const canReview=Boolean(profile?.id&&profile.is_active!==false&&!profile.staff_departed_at&&(profile.role==='admin'||(profile.role==='org_admin'&&profile.organization_id)));
 return {id:'cash-wallet-coverage',title:'Cash fees and organization wallet',topic:null,body:
   'Cash approval requires sufficient organization wallet balance to cover a positive platform fee. If the balance is insufficient, approval cannot complete; do not retry blindly or assume payment or fulfillment succeeded. Eligible completed noncash service payments linked to the organization credit its wallet with net proceeds and credit the platform with its fee. Cash itself does not credit the organization wallet. Direct top-up is not available in this workflow. '+(canReview?'Review the authorized wallet and ledger in Payments, or contact your organization’s finance contact if coverage cannot be verified.':'Ask your organization’s authorized finance contact to review wallet coverage; this answer does not grant finance access.')+' This explains the settlement rule, not your current balance.'};
}

// Conditional policy explanation only: do not read, infer or change a count.
// In the existing-capacity flow a revised total leaves availability untouched;
// initial setup is a different receiver contract.
export function getIviBedAvailabilityKnowledge(question){
 const q=norm(question);
 const existingIncrease='(?:increase|raise|add to) (?:the |my |our )?(?:total beds|total bed capacity|bed capacity|bed total)(?: (?:to|by) \\d{1,10})?';
 const outcome='(?:will|would|does|do) (?:those |these |the |my |our |new |extra |additional )?(?:beds|bed availability|availability|available beds)(?: (?:become|be|increase|go up|change|automatically become|automatically be))?(?: (?:available|automatically))?';
 const conditional=new RegExp('^(?:if (?:i|we) '+existingIncrease+' '+outcome+'|'+outcome+' (?:if|when) (?:i|we) '+existingIncrease+'|(?:does|will|would) (?:increasing|raising) (?:the |my |our )?(?:total beds|total bed capacity|bed capacity|bed total)(?: (?:to|by) \\d{1,10})? (?:automatically )?(?:increase (?:bed )?availability|increase (?:the )?available beds|make (?:new |extra |those |additional )?beds available))$');
 if(!conditional.test(q))return null;
 return {id:'bed-capacity-availability',title:'Total capacity and available beds',topic:null,
   body:'No. Increasing an existing total bed count leaves reported available beds unchanged. Review actual availability separately using the authorized capacity controls. First-time inventory setup is different: when available, it records total beds, currently free beds and ICU beds included in that free count. Check the saved counts after confirmation. This explains the rule, not your hospital’s current count or a saved change.'};
}

export function getIviOnboardingKnowledge(question,context={}){
 const q=norm(question);
 if(!q)return null;
 if(/\b(stripe connect|accept card payments|enable card payments|set up card payments|card payments unavailable)\b/.test(q)){
   const actor=context.profile;
   const canAsk=actor?.role==='org_admin'&&actor.organization_id&&actor.is_active!==false&&!actor.staff_departed_at;
   return {id:'card-recipient-readiness',title:'Accept card payments',topic:null,body:canAsk?'Card payments require an active Stripe Connect account. '+cardPaymentGuidance:
    'Card payments require Stripe Connect. Ask the organization administrator to check setup with iVisit support.'};
 }
 const cashWallet=getIviCashWalletKnowledge(question,context);
 if(cashWallet)return cashWallet;
 const cash=getIviCashReviewKnowledge(question,context);
 if(cash)return cash;
 const bedAvailability=getIviBedAvailabilityKnowledge(question);
 if(bedAvailability)return bedAvailability;
 const {profile,organizationType,organizationMode,correctionMode=false}=context;
 const correction=Boolean(correctionMode && profile?.is_active!==false && profile?.role==='org_admin' && profile?.organization_id &&
  profile?.organization_scope?.verificationStatus==='changes_requested');
 if(/\b(upload later|save and finish later|finish later|resume registration|continue registration|resume onboarding|continue onboarding|registration progress|saved registration|finish registration|finish onboarding)\b/.test(q)){
   return {id:'onboarding-resume',title:'Continue registration',body:correction?
    'Return to the requested correction and provide the review team’s evidence. Correction submission must use the existing review workflow.':
    ['complete','completed'].includes(profile?.onboarding_status)?'Your registration is marked complete. Open Get Started for the remaining workspace setup or review your verification status in the owning workspace.':
    'If Save and finish later is available, choose it to pause. Sign in on this device to resume from your last saved step. Passwords, consent and evidence files are not restored. Reattach your documents when prompted.',topic:null};
 }
 if(/\b(what documents|which documents|what verification documents|which verification documents|what registration documents|which registration documents|documents needed|required documents|registration documents|proof of ownership|how many documents)\b/.test(q)||/^(?:what evidence|file size|document types|file types)$/.test(q)||/\b(?:what|which) (?:verification )?evidence (?:do i need|is needed|should i submit|should i upload)\b/.test(q)||((context.pathname==='/onboarding'||organizationType)&&/\b(verification evidence|verification files|file size|document types|file types)\b/.test(q))){
   const guidance=evidenceGuidance({organizationType,organizationMode},correction);
   const rule=DOCUMENT_RULES;
   return {id:'onboarding-evidence',title:guidance.title,body:guidance.detail+' Add 1–'+rule.maxDocuments+' PDF, JPG or PNG files, each '+rule.maxDocumentSize/(1024*1024)+' MB or smaller. Examples include '+[guidance.examples.registration,guidance.examples.license,guidance.examples.identity,guidance.examples.other].map(v=>v.replace(/\.$/,'')).join('; ')+'. These are examples, not a requirement to provide every category.',topic:null};
 }
 if(/\b(register organization|register my organization|organization registration|start onboarding|how do i onboard|new organization setup|what do i need to register)\b/.test(q)){
   const canRegister=!profile||(!profile.organization_id&&['patient','viewer'].includes(profile.role)&&['pending','skipped'].includes(profile.onboarding_status));
   const body=correction?'Use the existing correction workflow for your organization; it is not a new registration.':
    profile?.is_active===false?'Registration requires an eligible account; do not try to bypass an inactive account.':
    canRegister?'Start with a work email or Google sign-in, choose hospital, clinic or ambulance service, identify the organization (new registration or an existing hospital/clinic listing), add contact and address details, then review and attach evidence before submitting.':
    'Your current account is not eligible to register a new organization through this flow. Existing members should use their assigned workspace; authorized organization administrators can register an additional facility through Hospitals.';
   return {id:'onboarding-start',title:'Register your organization',body,topic:null};
 }
 if(/\b(complete setup|workspace setup|setup checklist|finish setting up|complete my profile)\b/.test(q)){
   return {id:'onboarding-setup',title:'Continue workspace setup',body:'Open the setup checklist on Today or in Settings under Get Started. Complete only the applicable unfinished profile, contact, facility or registration items shown there. Security and the workspace tour are optional; a saved change, not visiting a page, completes a step.',topic:null};
 }
 if(/\b(why verification|why verify|why do i need verification|what happens after registration|registration pending|verification pending)\b/.test(q)){
   return {id:'onboarding-review',title:'Registration review',body:'Submitting evidence sends the organization registration to review. A pending or requested-correction state is not verification, and organization verification does not automatically make a facility eligible for matching or dispatch.',topic:null};
 }
 return null;
}

export function lookupIviWorkflowKnowledge(question,{allowedTopics=[],...context}={}){
 const onboarding=getIviOnboardingKnowledge(question,context);
 if(onboarding)return {...onboarding,kind:'knowledge',navigationTopic:null};
 const query=norm(question);
 if(!query)return null;
 const matches=IVI_WORKFLOW_KNOWLEDGE.flatMap(record=>{
   const found=[record.title,...record.aliases].map(norm).filter(phrase=>contains(query,phrase));
   return found.length?[{record,score:Math.max(...found.map(phrase=>phrase.length))}]:[];
 }).sort((a,b)=>b.score-a.score);
 if(!matches.length||matches.length>1&&matches[0].score===matches[1].score)return null;
 const {record}=matches[0];
 return {kind:'knowledge',id:record.id,title:record.title,body:record.body,
   ledgerGrade:record.ledgerGrade,
   navigationTopic:record.topic&&allowedTopics.some(topic=>(typeof topic==='string'?topic:topic.id)===record.topic)?record.topic:null};
}

// Explicit, specific how-to questions should not be swallowed by a broader
// guide keyword. Exact aliases only; direct draft and conversational actions
// continue to belong to their existing handlers.
export function lookupSpecificIviHowTo(question,context={}){
 const match=norm(question).match(/^(?:how (?:do|can|should) i|how to) (.+)$/);
 if(!match)return null;
 const records=IVI_WORKFLOW_KNOWLEDGE.filter(record=>[record.title,...record.aliases].some(phrase=>norm(phrase)===match[1]));
 if(records.length!==1)return null;
 const answer=lookupIviWorkflowKnowledge(question,context);
 // These exact how-tos now have dedicated setup guides. Let the authorized
 // guide show its steps and explicit handoff, without opening a draft on send.
 if (['register-unit', 'invite-staff'].includes(answer?.navigationTopic)) return null;
 return answer?.id===records[0].id?answer:null;
}
