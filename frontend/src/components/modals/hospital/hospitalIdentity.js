// One clinical fact or category, one stable glyph/tone across steps.
// Source principle: Dr-dyrane/planned lib/finance/identity/finance-identity.ts
// (facts have distinct glyphs; record identity outranks the question). Reuse iVisit
// existing row tones, never use identity colors to communicate operational status.
import {BedDouble,BedSingle,HeartPulse,DoorClosed,Baby,Stethoscope,Shield,Shapes,CircleCheck,Layers,CircleMinus,History,Clock,ClipboardList,Ambulance,CircleDollarSign,Hospital,MapPin,Phone,PhoneCall,BadgeCheck,IdCard,Activity,ListChecks,Star,ShieldCheck,ExternalLink,Users,UserCheck,Route,CarFront,Radio,Hash,ClipboardCheck,Gauge,Landmark,Globe,Building2} from 'lucide-react';
import {normalizeBedCategory,reservationBedCategory,bedCategoryLabel} from './hospitalBedWorkspaceModel';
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
