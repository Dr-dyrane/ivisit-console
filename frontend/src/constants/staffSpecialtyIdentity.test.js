import { STAFF_SPECIALTIES, staffSpecialtyChoices, staffSpecialtyFilterOptions, staffSpecialtyFilterValues, staffSpecialtyIdentity } from './staffSpecialtyIdentity';

test('dispatch vocabulary remains exact and no facility capability is mistaken for a clinician specialty',()=>{
  const values=STAFF_SPECIALTIES.map(x=>x.value);
  expect(values).toEqual(expect.arrayContaining(['General Practice','Emergency Medicine','Internal Medicine','Cardiology','Pediatrics']));
  expect(values).not.toEqual(expect.arrayContaining(['General Care','Emergency','ICU','Trauma']));
  expect(staffSpecialtyIdentity('Cardiology').icon).not.toBe(staffSpecialtyIdentity('Neurology').icon);
});
test('keeps real scoped legacy values, exact DB equality and no arbitrary creation field',()=>{
  const choices=staffSpecialtyChoices('Legacy specialty',[{specialization:'Inherited specialty'},{specialization:'cardiology'}]);
  expect(choices.map(o=>o.value)).toEqual(expect.arrayContaining(['Legacy specialty','Inherited specialty','Cardiology']));
  expect(choices.map(o=>o.value)).not.toContain('cardiology');
  expect(staffSpecialtyFilterOptions([{specialization:'Inherited specialty'}]).some(o=>o.value==='Inherited specialty')).toBe(true);
  expect(staffSpecialtyFilterValues(['Cardiology','Emergency Medicine','general'])).toEqual(['Cardiology','cardiology','Emergency Medicine','emergency medicine','general']);
});
