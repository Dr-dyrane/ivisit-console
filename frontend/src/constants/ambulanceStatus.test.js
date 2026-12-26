import { Ambulance, CircleDot, Clock, PowerOff, Radio, Route, Undo2, Wrench, Check } from 'lucide-react';
import { getAmbulanceStatusIcon,getAmbulanceStatusLabel,getAmbulanceStatusRowTone } from './ambulanceStatus';
import { ambulanceStateOptions,resolveAmbulanceSignal } from '../components/pages/ambulances/ambulancePresentation';
import { buildAmbulanceFilterSchema,getAmbulanceSignal } from '../components/pages/ambulances/ambulancePageModel';

test.each([
  ['available',CircleDot,'success'],['busy',Radio,'active'],['dispatched',Radio,'active'],
  ['on_trip',Radio,'active'],['on_scene',Radio,'active'],['en_route',Route,'warning'],
  ['on_route',Route,'warning'],['maintenance',Wrench,'warning'],['returning',Undo2,'muted'],
  ['offline',PowerOff,'muted'],['pending_approval',Clock,'muted'],['unknown',Ambulance,'muted']
])('reported %s has the canonical non-readiness glyph and tone',(status,Icon,tone)=>{
  expect(getAmbulanceStatusIcon(status)).toBe(Icon);
  expect(getAmbulanceStatusIcon(status)).not.toBe(Check);
  expect(getAmbulanceStatusRowTone(status)).toBe(tone);
});
test.each([['available','available'],['on_route','en_route'],['busy','busy']])('KPI, heading and filter share %s identity without claiming readiness',(kpi,status)=>{
  const option=ambulanceStateOptions.find(item=>item.id===kpi);
  const filter=buildAmbulanceFilterSchema({}).find(x=>x.key==='status').options.find(x=>x.value===status);
  const signal=resolveAmbulanceSignal(getAmbulanceSignal({stats:{total:5,available:2,busy:2,onRoute:1},ambulances:[],kpiFilter:kpi}));
  expect(option.icon).toBe(getAmbulanceStatusIcon(status));
  expect(filter.icon).toBe(option.icon);
  expect(signal.icon).toBe(option.icon);
  expect(signal.label).toBe(getAmbulanceStatusLabel(status));
  expect(signal.headline).not.toMatch(/ready/i);
});
