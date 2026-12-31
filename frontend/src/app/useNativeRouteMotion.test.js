import {nativeRouteArrival} from './useNativeRouteMotion';

const root={enabled:true, pathname:'/', stack:false, scope:'a'};
const directory={...root,pathname:'/hospitals'};
const deep={...root,pathname:'/settings',stack:true};

test('initial load, same destination, Map, role change and reduced motion never animate',()=>{
  expect(nativeRouteArrival(null,root,'PUSH')).toBeNull();
  expect(nativeRouteArrival(root,root,'PUSH')).toBeNull();
  expect(nativeRouteArrival(root,{...deep,enabled:false},'PUSH')).toBeNull();
  expect(nativeRouteArrival({...root,enabled:false},deep,'PUSH')).toBeNull();
  expect(nativeRouteArrival(root,{...deep,scope:'b'},'PUSH')).toBeNull();
  expect(nativeRouteArrival(root,deep,'PUSH',true)).toBeNull();
});
test('root destinations crossfade without pretending they are a stack',()=>{
  const spec=nativeRouteArrival(root,directory,'PUSH');
  expect(spec.frames[0].transform).toBe('none');
  expect(spec.frames[1]).toEqual({transform:'none',opacity:1});
  expect(spec.options.duration).toBeLessThanOrEqual(220);
});
test('drill down moves forward; browser Back reverses travel; tab jump crossfades',()=>{
  expect(nativeRouteArrival(directory,deep,'PUSH').frames[0].transform).toBe('translate3d(24px, 0, 0)');
  expect(nativeRouteArrival(deep,directory,'POP').frames[0].transform).toBe('translate3d(-20px, 0, 0)');
  expect(nativeRouteArrival(deep,root,'PUSH').frames[0].transform).toBe('none');
  expect(nativeRouteArrival(root,deep,'REPLACE').frames[0].transform).toBe('none');
});
