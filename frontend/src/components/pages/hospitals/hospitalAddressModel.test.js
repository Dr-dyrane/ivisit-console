import {hospitalAddressDraft,composeHospitalAddress,loadedHospitalSuggestions,preserveAddressUnit} from './hospitalAddressModel';
test('prefills trusted locality without duplicating it or discarding address detail',()=>{
  expect(hospitalAddressDraft({address:'Sample Avenue, Main Entrance, Lagos, Nigeria',city:'Lagos',country:'NG'})).toEqual({street:'Sample Avenue, Main Entrance',unit:'',city:'Lagos',region:'',postal:'',country:'Nigeria'});
  expect(hospitalAddressDraft({address:'Sample Avenue, Unknown neighborhood',city:'Lagos'}).street).toBe('Sample Avenue, Unknown neighborhood');
});
test('whole address remains the only value passed to the location resolver',()=>{
 expect(composeHospitalAddress({street:'  Main Road ',unit:'Building B',city:'Lagos',region:'Lagos',postal:'100001',country:'Nigeria'})).toBe('Main Road, Building B, Lagos, 100001, Nigeria');
 expect(preserveAddressUnit('Main Road, Lagos','Building B')).toBe('Main Road, Lagos, Building B');
 expect(preserveAddressUnit('Main Road, Building B, Lagos','Building B')).toBe('Main Road, Building B, Lagos');
});
test('suggestions use only currently loaded authorized hospital rows, matching name or address',()=>{
 const rows=[{id:'a',name:'Northside Hospital',address:'Sample Avenue',city:'Lagos'},{id:'b',name:'Benevolent Hospital',address:'Demo Medical Road',city:'Lagos'},{id:'c',name:'Northside Other'}];
 expect(loadedHospitalSuggestions(rows,'north').map(x=>x.id)).toEqual(['a']);
 expect(loadedHospitalSuggestions(rows,'medical lagos').map(x=>x.id)).toEqual(['b']);
 expect(loadedHospitalSuggestions(rows,'n')).toEqual([]);
 expect(loadedHospitalSuggestions(rows,'unknown')).toEqual([]);
});
