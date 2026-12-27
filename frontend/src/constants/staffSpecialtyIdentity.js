// Clinical staff identity is distinct from patient-facing facility capabilities.
// The app's constants/hospitals.js and SpecialtySelector.jsx define specialty
// vocabulary/glyph concepts for bed discovery. The shared DB stores a TEXT field,
// not an enum; dispatch explicitly matches Emergency Medicine and Internal
// Medicine. Preserve those literal values and any existing legacy record.
import { Ambulance, Baby, Bone, Brain, Eye, HeartPulse, Ribbon, Stethoscope, Shield, Activity, Ear, Flower2, Wind, FlaskConical, HandHeart, Accessibility } from 'lucide-react';
const definitions=[
  ['General Practice',Stethoscope,'primary'],['Emergency Medicine',Ambulance,'danger'],['Internal Medicine',Stethoscope,'primary'],
  ['Cardiology',HeartPulse,'primary'],['Neurology',Brain,'invitation'],['Oncology',Ribbon,'invitation'],['Pediatrics',Baby,'primary'],['Orthopedics',Bone,'primary'],
  ['Psychiatry',Brain,'invitation'],['Obstetrics',Baby,'primary'],['Gynecology',Flower2,'primary'],['Pulmonology',Wind,'active'],['Gastroenterology',Stethoscope,'primary'],
  ['Dermatology',Shield,'primary'],['Ophthalmology',Eye,'primary'],['ENT',Ear,'primary'],['Urology',Stethoscope,'primary'],['Nephrology',Stethoscope,'primary'],
  ['Rheumatology',Bone,'primary'],['Endocrinology',Activity,'primary'],['Infectious Disease',FlaskConical,'primary'],['Palliative Care',HandHeart,'primary'],['Rehabilitation',Accessibility,'primary'],
  ['Sports Medicine',Activity,'primary'],['Geriatrics',HandHeart,'primary'],['Neonatology',Baby,'primary'],
];
export const STAFF_SPECIALTIES=Object.freeze(definitions.map(([value,icon,tone])=>Object.freeze({value,label:value,icon,tone})));
const lookup=new Map(STAFF_SPECIALTIES.map(item=>[item.value.toLowerCase(),item]));
// Display-only recognition of known historical labels. Never rewrite a stored
// value or confuse a facility's Emergency service with a doctor credential.
export const staffSpecialtyIdentity=value=>lookup.get(String(value||'').trim().toLowerCase())||({icon:Stethoscope,tone:'muted'});
export const staffSpecialtyChoices=(current,rows=[])=>{
 const value=String(current||'').trim();
 const choices=[...STAFF_SPECIALTIES];
 const seen=new Set(choices.map(item=>item.value.toLowerCase()));
 // Preserve the exact current value, including an unclassified legacy label.
 if(value&&!choices.some(item=>item.value===value))choices.unshift({...staffSpecialtyIdentity(value),value,label:value,existing:true});
 for(const row of rows)if(typeof row.specialization==='string'&&row.specialization.trim()&&!seen.has(row.specialization.trim().toLowerCase())){
   const reported=row.specialization.trim();seen.add(reported.toLowerCase());
   if(reported!==value)choices.push({...staffSpecialtyIdentity(reported),value:reported,label:reported,existing:true});
 }
 return choices;
};
export const staffSpecialtyFilterOptions=rows=>{
 const choices=staffSpecialtyChoices(null,rows);
 if(!choices.some(item=>item.value.toLowerCase()==='general'))choices.push({...staffSpecialtyIdentity('general'),value:'general',label:'General (existing)' });
 return choices;
};
// Exact backend equality values, including the prior lower-case filter
// vocabulary. A read filter must not mutate or reclassify a stored specialty.
export const staffSpecialtyFilterValues=values=>Array.isArray(values)?[...new Set(values.flatMap(value=>STAFF_SPECIALTIES.some(item=>item.value===value)?[value,value.toLowerCase()]:[value]))]:values;
