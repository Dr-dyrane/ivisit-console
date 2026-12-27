import {getProviderMarkerHtml} from './providerMarker';
test('glass facility badge uses exact/partial counts, escapes names and hides zero',()=>{
  expect(getProviderMarkerHtml('hospital',{name:'<img onerror=bad>',networkAttention:2,networkExact:false})).toContain('2+');
  expect(getProviderMarkerHtml('hospital',{name:'<img onerror=bad>'})).toContain('&lt;img onerror=bad&gt;');
  expect(getProviderMarkerHtml('hospital',{networkAttention:0})).not.toContain('provider-marker-count');
});
test('patient identity does not expose a record name and vehicle heading is never fabricated',()=>{
  expect(getProviderMarkerHtml('emergency',{name:'Patient Name',service_type:'bed'})).not.toContain('Patient Name');
  expect(getProviderMarkerHtml('ambulance',{})).not.toContain('provider-marker-vector');
  expect(getProviderMarkerHtml('ambulance',{heading:90})).toContain('rotate(90deg)');
  expect(getProviderMarkerHtml('user')).toBeNull();
});
