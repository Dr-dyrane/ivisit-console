import { projectBedCategories, describeBedCategory, reservationBedCategory } from './hospitalBedWorkspaceModel';

describe('bed workspace projection',()=>{
  test('never labels overall totals as standard inventory or guesses category total',()=>{
    const [all,standard,icu]=projectBedCategories({total:12,available:4,unavailable:8,inconsistent:false},1);
    expect(all).toMatchObject({name:'All beds',total:12,available:4,unavailable:8});
    expect(standard).toMatchObject({total:null,available:3,unavailable:null});
    expect(icu).toMatchObject({total:null,available:1,unavailable:null});
    expect(describeBedCategory(standard)).toBe('3 available');
  });
  test('unknown, inconsistent and invalid counts are not rendered as zero or occupancy',()=>{
    expect(projectBedCategories({total:null,available:null,unavailable:null},null)[1].available).toBeNull();
    expect(projectBedCategories({total:2,available:4,unavailable:null,inconsistent:true},5)[1].available).toBeNull();
    expect(describeBedCategory({total:null,available:null})).toBe('Not reported');
    expect(describeBedCategory({total:0,available:0})).toBe('0 total · 0 available');
  });
});

test('never presents an ICU count exceeding aggregate availability as usable',()=>{
  const [,standard,icu]=projectBedCategories({total:12,available:4,unavailable:8,inconsistent:false},5);
  expect(standard.available).toBeNull();
  expect(icu.available).toBeNull();
});

test('configured categories match patient-visible free units and do not inflate standard',()=>{
 const categories=projectBedCategories({total:10,available:5,unavailable:5},2,{icu:{available:2,price:250},standard:1,private:1,observation:1,available:5,total:10});
 expect(Object.fromEntries(categories.map(r=>[r.id,r.available]))).toEqual({all:5,standard:1,icu:2,private:1,observation:1});
 expect(categories.find(r=>r.id==='observation').total).toBeNull();
});
test('legacy aliases, explicit zero and custom room count follow the same bucket rules',()=>{
 const categories=projectBedCategories({total:10,available:4,unavailable:6},1,{icu:1,general:0,vip:{count:1},pediatric:1,custom:1});
 expect(Object.fromEntries(categories.map(r=>[r.id,r.available]))).toEqual({all:4,standard:0,icu:1,private:1,pediatric:1,custom:1});
});

test('category filtering honors explicit selection and never guesses legacy standard',()=>{
 expect(reservationBedCategory({bed_type:'private',specialty:'ICU'})).toBe('private');
 expect(reservationBedCategory({bed_type:'peds'})).toBe('pediatric');
 expect(reservationBedCategory({specialty:'ICU'})).toBe('icu');
 expect(reservationBedCategory({specialty:'general medicine'})).toBeNull();
});
