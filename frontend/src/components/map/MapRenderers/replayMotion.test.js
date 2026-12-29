import {createRoadSampler,roadProgress,createReplayClock,blendHeading} from './replayMotion';
const geometry=[[6.5,3.4],[6.51,3.4],[6.51,3.41]];
const sample=createRoadSampler(geometry);
test('the vehicle follows each road leg instead of cutting the corner',()=>{
  expect(sample(.25).point[1]).toBeCloseTo(3.4,10);
  expect(sample(.75).point[0]).toBeCloseTo(6.51,10);
  expect(sample(.25).heading).toBeCloseTo(0);
  expect(sample(.75).heading).toBeCloseTo(90);
  const at=sample(.6);
  expect(at.trail.at(-1)).toEqual(at.point);
  expect(at.ahead[0]).toEqual(at.point);
});
test('freeze is exact, recovery stays on the path, arrival and reduced motion are bounded',()=>{
  expect(roadProgress(8,.99)).toBe(7/24);
  expect(roadProgress(11,.5)).toBe(7/24);
  expect(roadProgress(12,0)).toBe(7/24);
  expect(roadProgress(12,.5)).toBeGreaterThan(7/24);
  expect(roadProgress(14,1)).toBe(15/24);
  expect(roadProgress(23,1)).toBe(1);
  expect(roadProgress(24,.9)).toBe(1);
  expect(roadProgress(12,.5,true)).toBe(12/24);
});

test('the clock glides across status ticks, holds on pause, and resets on replay',()=>{
  const update=createReplayClock();
  for(let ms=0;ms<=1000;ms+=20)update(0,true,ms);
  expect(update(1,true,1016)).toBeCloseTo(1.016,3);
  const held=update(1,false,1050);
  expect(update(1,false,1800)).toBe(held);
  expect(update(1,true,1816)).toBe(held);
  expect(update(1,true,1832)).toBeGreaterThan(held);
  expect(update(0,true,2000)).toBe(0);
});
test('heading eases through north instead of spinning through the long arc',()=>{
  expect(blendHeading(179,-179,.07)).toBeGreaterThan(179);
  expect(blendHeading(179,-179,.07)).toBeLessThan(181);
});
