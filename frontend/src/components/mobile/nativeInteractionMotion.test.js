import {nativeEntryVariants,nativeSceneArrival,shouldDismissNativeSheet} from './nativeInteractionMotion';
import {resolvePhoneScrollOffset} from '../../app/usePhoneStackScroll';

test('one native question transition, short exit and matching reverse',()=>{
 const v=nativeEntryVariants(false);
 expect(v.enter(1).x).toBe(18);
 expect(v.enter(-1).x).toBe(-18);
 expect(v.exit(1).x).toBe(-9);
 expect(v.exit(-1).x).toBe(9);
 expect(v.exit(1).transition.duration).toBeLessThan(v.center.transition.duration);
 expect(nativeEntryVariants(true).enter(1)).toEqual({x:0,opacity:1});
 expect(nativeEntryVariants(true).center.transition.duration).toBe(0);
 expect(nativeSceneArrival(18).frames[1].transform).toBe('none');
});
test('sheet dismiss requires downward travel, not a short flick',()=>{
 expect(shouldDismissNativeSheet(-150,-900)).toBe(false);
 expect(shouldDismissNativeSheet(15,1000)).toBe(false);
 expect(shouldDismissNativeSheet(60,200)).toBe(false);
 expect(shouldDismissNativeSheet(121,0)).toBe(true);
 expect(shouldDismissNativeSheet(36,701)).toBe(true);
});
test('native root tabs remember scroll, Back restores exact route entry, new deep destination starts at top',()=>{
 const root={pathname:'/',key:'new'},history=new Map([['new',80]]),roots=new Map([['/',120]]);
 expect(resolvePhoneScrollOffset('POP',root,history,roots,true)).toBe(80);
 expect(resolvePhoneScrollOffset('PUSH',root,history,roots,true)).toBe(120);
 expect(resolvePhoneScrollOffset('PUSH',root,history,roots,false)).toBe(0);
 expect(resolvePhoneScrollOffset('POP',{pathname:'/',key:'unknown'},history,roots,true)).toBe(0);
});
