import {bedIdentity,bedFactIdentity,rateIdentity,bedRequestIdentity,facilityIdentity,fleetIdentity} from './hospitalIdentity';
test('known room categories and measures have unique glyphs; pricing retains category identity',()=>{
 const categories=['all','standard','icu','private','maternity','pediatric','isolation','observation'];
 const glyphs=[...categories.map(k=>bedIdentity(k).icon),...Object.values(bedFactIdentity).map(v=>v.icon)];
 expect(new Set(glyphs).size).toBe(glyphs.length);
 expect(rateIdentity({family:'room',type:'icu'})).toBe(bedIdentity('icu'));
 expect(bedIdentity('suite')).toBe(bedIdentity('private'));
});

test('bed request identity shares the selected room, never infers a category for uncertain history',()=>{
 expect(bedRequestIdentity({bed_type:'icu',specialty:'General medicine'})).toMatchObject({...bedIdentity('icu'),label:'ICU bed request'});
 expect(bedRequestIdentity({bed_type:'private',specialty:'ICU'})).toMatchObject({...bedIdentity('private'),label:'Private room request'});
 expect(bedRequestIdentity({specialty:'General medicine'})).toMatchObject({...bedIdentity('all'),label:'Bed request',category:null});
 expect(bedRequestIdentity({bed_type:'observation'})).toMatchObject({...bedIdentity('observation'),label:'Observation bed request'});
});

test('every facility record and fleet field has an explicit identity',()=>{
 expect(Object.values(facilityIdentity).every(v=>v.icon&&v.tone)).toBe(true);
 expect(Object.values(fleetIdentity).every(v=>v.icon&&v.tone)).toBe(true);
 expect(new Set(Object.values(facilityIdentity).map(v=>v.icon)).size).toBe(Object.keys(facilityIdentity).length);
 expect(fleetIdentity.facility).toBe(facilityIdentity.name);
 expect(fleetIdentity.license_plate.icon).toBe(facilityIdentity.id.icon);
});
