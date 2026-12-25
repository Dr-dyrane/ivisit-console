// One clinical fact or category, one stable glyph/tone across steps.
// Source principle: Dr-dyrane/planned lib/finance/identity/finance-identity.ts
// (facts have distinct glyphs; record identity outranks the question). Reuse iVisit
// existing row tones, never use identity colors to communicate operational status.
import {Bed,BedDouble,BedSingle,HeartPulse,DoorClosed,Baby,Stethoscope,Shield,Shapes,CircleCheck,Layers,CircleMinus,History,Clock,ClipboardList,Ambulance,CircleDollarSign,Hospital,MapPin,Phone,PhoneCall,BadgeCheck,IdCard,Activity,ListChecks,Star,ShieldCheck,ExternalLink,Users,UserCheck,Route,CarFront,Radio,Hash,ClipboardCheck,Gauge,Landmark,Globe,Building2,Mail,Calendar,CalendarClock,Timer,UserRound,Send,CheckCheck,Flag,MessageSquare,Receipt,Wallet,Coins,Navigation,MapPinned,Car,CheckCircle,TriangleAlert,XCircle,Eye,Trash2,CreditCard,Image,Info,AlertCircle,Ban,Check,Clock3,Minus,CircleHelp,Wifi,FileCheck} from 'lucide-react';
import { CashStackGlyph, PaymentCardGlyph } from '../components/icons/PaymentMethodGlyph';
import {normalizeBedCategory,reservationBedCategory,bedCategoryLabel} from '../components/modals/hospital/hospitalBedWorkspaceModel';
const categoryIdentities=Object.freeze({
  all:{icon:BedDouble,tone:'primary'},
  standard:{icon:BedSingle,tone:'muted'},
  icu:{icon:HeartPulse,tone:'warning'},
  private:{icon:DoorClosed,tone:'primary'},
  maternity:{icon:Baby,tone:'success'},
  pediatric:{icon:Stethoscope,tone:'primary'},
  isolation:{icon:Shield,tone:'warning'},
});
const custom={icon:Shapes,tone:'muted'};
export const bedIdentity = key => { const id=normalizeBedCategory(key); return Object.prototype.hasOwnProperty.call(categoryIdentities,id) ? categoryIdentities[id] : custom; };
export const bedFactIdentity=Object.freeze({
  available:{icon:CircleCheck,tone:'success'}, total:{icon:Layers,tone:'primary'},
  unavailable:{icon:CircleMinus,tone:'muted'}, reported:{icon:History,tone:'muted'},
  wait:{icon:Clock,tone:'warning'}, reservations:{icon:ClipboardList,tone:'primary'},
});
export const rateIdentity = row => row.family==='room' ? bedIdentity(row.type) : row.type==='ambulance'?{icon:Ambulance,tone:'primary'}:{icon:CircleDollarSign,tone:'success'};

// A request uses the identity of its selected room, never a guessed category.
const requestNames=Object.freeze({standard:'Standard bed',icu:'ICU bed',private:'Private room',maternity:'Maternity bed',pediatric:'Pediatric bed',isolation:'Isolation bed'});
export const bedRequestIdentity = row => {
  const category=reservationBedCategory(row);
  const name=category ? (Object.prototype.hasOwnProperty.call(requestNames,category)?requestNames[category]:bedCategoryLabel(category)+' bed') : 'Bed';
  return {...bedIdentity(category || 'all'),category,label:name+' request'};
};

// Stable semantic record facts. Same identity wherever this fact is presented.
export const facilityIdentity=Object.freeze({
  name:{icon:Hospital,tone:'primary'},type:{icon:Layers,tone:'muted'},
  emergency_level:{icon:Activity,tone:'warning'},price_range:{icon:CircleDollarSign,tone:'success'},
  specialties:{icon:Stethoscope,tone:'primary'},features:{icon:ListChecks,tone:'primary'},
  service_types:{icon:ClipboardList,tone:'muted'},rating:{icon:Star,tone:'warning'},
  availabilityUpdated:{icon:History,tone:'muted'},eligibility:{icon:ShieldCheck,tone:'success'},
  address:{icon:MapPin,tone:'primary'},phone:{icon:Phone,tone:'primary'},
  status:{icon:Gauge,tone:'muted'},maps:{icon:ExternalLink,tone:'primary'},
  call:{icon:PhoneCall,tone:'success'},verified:{icon:BadgeCheck,tone:'success'},
  id:{icon:IdCard,tone:'primary'},
  organization:{icon:Landmark,tone:'primary'},kind:{icon:Building2,tone:'muted'},
  source:{icon:Globe,tone:'muted'},recordUpdated:{icon:Clock,tone:'muted'},
});
export const fleetIdentity=Object.freeze({
  unit:{icon:Ambulance,tone:'primary'},status:{icon:Gauge,tone:'muted'},
  license_plate:{icon:IdCard,tone:'primary'},call_sign:{icon:Radio,tone:'primary'},
  vehicle_number:{icon:Hash,tone:'muted'},type:{icon:Stethoscope,tone:'primary'},
  crew:{icon:Users,tone:'primary'},responder:{icon:UserCheck,tone:'success'},
  readiness:{icon:ClipboardCheck,tone:'warning'},run:{icon:Route,tone:'primary'},
  vehicle:{icon:CarFront,tone:'primary'},facility:facilityIdentity.name,
  eligibility:facilityIdentity.eligibility,
});


// Shared Request fact identities; retain the exact donor glyph and tone for
// facts already used by Hospital, fleet, onboarding, Search and Copilot.
export const requestIdentity=Object.freeze({
  patient:{icon:UserRound,tone:'primary'}, phone:facilityIdentity.phone,
  email:{icon:Mail,tone:'primary'}, facility:facilityIdentity.name,
  pickup:facilityIdentity.address, destination:{icon:Navigation,tone:'primary'},
  reference:facilityIdentity.id, service:facilityIdentity.service_types,
  created:{icon:Calendar,tone:'primary'}, time:{icon:Clock,tone:'muted'},
  reported:bedFactIdentity.reported, bedNumber:{icon:Hash,tone:'muted'},
  specialty:facilityIdentity.specialties, ambulance:fleetIdentity.unit,
  ambulanceType:fleetIdentity.type, eta:bedFactIdentity.wait, status:fleetIdentity.status,
  doctor:{icon:Stethoscope,tone:'primary'}, responder:fleetIdentity.responder,
  contact:facilityIdentity.phone, plate:fleetIdentity.license_plate,
  vehicle:fleetIdentity.vehicle, locationUpdated:facilityIdentity.address,
  assignmentStatus:fleetIdentity.status, offered:{icon:Send,tone:'primary'},
  offerWindow:{icon:Timer,tone:'warning'}, accepted:{icon:CheckCheck,tone:'primary'},
  arrived:{icon:MapPinned,tone:'primary'}, completed:{icon:CircleCheck,tone:'success'},
  declined:{icon:XCircle,tone:'danger'}, declineReason:{icon:MessageSquare,tone:'muted'},
  fee:{icon:CircleDollarSign,tone:'success'}, payment:{icon:Wallet,tone:'primary'},
  cashMethod:{icon:CashStackGlyph,tone:'success'}, cardMethod:{icon:PaymentCardGlyph,tone:'muted'}, walletMethod:{icon:PaymentCardGlyph,tone:'muted'},
  cashReview:{icon:ClipboardCheck,tone:'warning'}, baseCost:{icon:Coins,tone:'success'},
  distanceCost:{icon:Route,tone:'primary'}, urgencyCost:{icon:Activity,tone:'warning'},
  platformFee:{icon:Receipt,tone:'muted'}, clinicalRecord:{icon:ClipboardList,tone:'primary'},
  review:{icon:ClipboardCheck,tone:'primary'}, dispatch:{icon:Send,tone:'primary'},
  details:{icon:Eye,tone:'primary'}, cancel:{icon:Trash2,tone:'danger'},
  incident:{icon:Activity,tone:'warning'}, priority:{icon:Flag,tone:'warning'},
  needsAttention:{icon:AlertCircle,tone:'danger'}, active:{icon:Clock,tone:'warning'},
  cancelled:{icon:Ban,tone:'muted'}, booking:{icon:ClipboardCheck,tone:'success'},
  confirmationWarning:{icon:TriangleAlert,tone:'danger'}, confirmation:{icon:CheckCheck,tone:'primary'},
});
export const copilotEvidenceIdentity=Object.freeze({
  'Matching hospitals':facilityIdentity.name, Available:bedFactIdentity.available,
  Busy:bedFactIdentity.wait, Full:requestIdentity.needsAttention, 'Other status':facilityIdentity.status,
  'Available beds · current page':bedIdentity('all'), 'Reported ambulances · current page':fleetIdentity.unit,
  Verified:facilityIdentity.verified, 'Not verified':facilityIdentity.eligibility,
  'Dashboard status':facilityIdentity.status, 'Data connection':{icon:Wifi,tone:'muted'},
  'Lifecycle status':requestIdentity.status, 'Next available action':requestIdentity.review,
  'Next milestone':requestIdentity.active, 'Patient arrival':requestIdentity.arrived,
  Payment:requestIdentity.payment, Responder:requestIdentity.responder, Destination:requestIdentity.destination,
  Requests:requestIdentity.clinicalRecord, Approvals:{icon:FileCheck,tone:'primary'}, Staff:fleetIdentity.crew,
});
export const requestFactIdentity=Object.freeze({
  Phone:requestIdentity.phone, Email:requestIdentity.email, Hospital:requestIdentity.facility,
  'Service Type':requestIdentity.service, 'Request ID':requestIdentity.reference,
  'Bed Number':requestIdentity.bedNumber, 'Bed Type':bedIdentity('all'), Specialty:requestIdentity.specialty,
  Type:requestIdentity.ambulanceType, ETA:requestIdentity.eta, Status:requestIdentity.status,
  Doctor:requestIdentity.doctor, 'Doctor Specialty':requestIdentity.specialty,
  'Driver / Responder':requestIdentity.responder, 'Driver / Responder Contact':requestIdentity.contact,
  'Vehicle Plate':requestIdentity.plate, 'Vehicle Type':requestIdentity.vehicle,
  'Location Updated':requestIdentity.locationUpdated, 'Assignment Status':requestIdentity.assignmentStatus,
  Offered:requestIdentity.offered, 'Offer Window':requestIdentity.offerWindow, Accepted:requestIdentity.accepted,
  Arrived:requestIdentity.arrived, Completed:requestIdentity.completed, 'Decline Reason':requestIdentity.declineReason,
});
export const requestCostIdentity=Object.freeze({
  base_cost:requestIdentity.baseCost, distance_surcharge:requestIdentity.distanceCost,
  urgency_surcharge:requestIdentity.urgencyCost, ivisit_fee_amount:requestIdentity.platformFee,
});


// Default presentation for older consumers; named fact identity always wins.
const identityByIcon = new Map([
  [Bed,'warning'],[Clock,'warning'],[Ambulance,'primary'],[Hospital,'primary'],
  [MapPin,'primary'],[Phone,'primary'],[ExternalLink,'primary'],[Stethoscope,'primary'],
  [BadgeCheck,'success'],[UserCheck,'success'],[ShieldCheck,'success'],[CircleDollarSign,'success'],
  [Users,'primary'],[Activity,'primary'],[Route,'primary'],[ClipboardList,'muted'],
  [CreditCard,'muted'],[Hash,'muted'],[Layers,'muted'],[Star,'warning'],[Image,'muted'],
  [Info,'muted'],[ListChecks,'primary'],
]);
export const defaultRowIdentityTone = icon => identityByIcon.get(icon) || 'muted';
export const requestServiceIdentity = row => {
  const type=String(row?.service_type || '').toLowerCase();
  if(type==='bed') return bedRequestIdentity(row);
  if(type==='ambulance') return requestIdentity.ambulance;
  if(type==='booking') return requestIdentity.booking;
  return requestIdentity.facility;
};

const requestMarkers = Object.freeze({pending_approval:AlertCircle,payment_declined:AlertCircle,accepted:Check,arrived:Check,completed:Check,in_progress:Clock3,cancelled:Minus});
export const requestStatusMarker = status => requestMarkers[status] || CircleHelp;

// Filter identity stays stable; the primary request orb communicates lifecycle at a glance.
export const requestScanIdentity=Object.freeze({
  all:{color:'hsl(var(--muted-foreground))'},
  pending:{color:'hsl(var(--destructive))',text:'text-destructive'},
  active:{color:'#f59e0b',text:'text-amber-700 dark:text-amber-200'},
  mine:{color:'#8b5cf6'},
  bed:{color:'#06b6d4',orb:'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200'},
  ambulance:{color:'#0ea5e9',orb:'bg-sky-500/10 text-sky-700 dark:text-sky-200'},
  booking:{color:'#059669',orb:'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',text:'text-emerald-700 dark:text-emerald-200'},
  muted:{orb:'bg-muted/34 text-muted-foreground',text:'text-muted-foreground'},
});
export const requestScanMarkerTone = status => (
  ['pending_approval','payment_declined'].includes(status) ? requestScanIdentity.pending.text :
  ['accepted','arrived','in_progress'].includes(status) ? requestScanIdentity.active.text :
  status === 'completed' ? requestScanIdentity.booking.text : requestScanIdentity.muted.text
);

// Preserve the approved request status palette. Service is identified by its glyph;
// do not paint every bed/ambulance blue regardless of urgency or progress.
export const requestStatusOrb = Object.freeze({
  pending_approval:'bg-destructive/14 text-destructive',
  payment_declined:'bg-destructive/14 text-destructive',
  completed:'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
  cancelled:'bg-muted/34 text-muted-foreground',
  in_progress:'bg-amber-500/10 text-amber-700 dark:text-amber-200',
  accepted:'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
  arrived:'bg-sky-500/10 text-sky-700 dark:text-sky-200',
});
