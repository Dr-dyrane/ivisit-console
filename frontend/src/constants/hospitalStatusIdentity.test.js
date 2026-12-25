import { hospitalStatusIdentity } from './hospitalStatusIdentity';
import { getMobileHospitalKpis, getMobileHospitalRowModel, getMobileHospitalDetailModel } from '../components/mobile/hospitals/mobileHospitalsModel';
import { hospitalStateOptions, hospitalStatusPillClass } from '../components/pages/hospitals/hospitalPresentation';

test.each([
  ['available', 'emerald', 'hsl(160 84% 39%)'],
  ['busy', 'amber', 'hsl(38 92% 50%)'],
  ['full', 'destructive', 'hsl(var(--destructive))'],
])('hospital %s has a consistent hue across list, filter, detail and desktop pill', (status, hue, accent) => {
  const identity = hospitalStatusIdentity(status);
  expect(identity.accent).toBe(accent);
  expect(identity.orb).toContain(hue);
  expect(identity.pill).toContain(hue);
  expect(getMobileHospitalRowModel({status}).orbClass).toBe(identity.orb);
  expect(getMobileHospitalDetailModel({status}).statusColor).toBe(accent);
  expect(getMobileHospitalKpis({}).find(kpi => kpi.id === status).color).toBe(accent);
  expect(hospitalStatusPillClass[status]).toContain(hue);
  expect(hospitalStateOptions.find(option => option.id === status).activeClass).toContain(hue);
});
