import {getCameraBounds,getMapFramePadding,cameraSelectionKey} from './appMapCamera';
test('camera fits recorded operational points, minimum App region and selected route',()=>{
 const center={lat:6.5,lng:3.4};
 const overview=getCameraBounds({center,radiusKm:5,points:[center,{lat:6.52,lng:3.41}]});
 expect(overview.north).toBeGreaterThan(6.52);expect(overview.south).toBeLessThan(6.5);
 const selection={type:'hospital',data:{id:'1',lat:6.5,lng:3.4}};
 const focus=getCameraBounds({center,selection,radiusKm:5,points:[{lat:10,lng:10}]});
 expect(focus.north-focus.south).toBeCloseTo(.02);
 const route=getCameraBounds({center,selection,routes:[{id:'r',positions:[[6.51,3.41],[6.55,3.45]]}]});
 expect(route.north).toBeGreaterThan(6.55);
 expect(cameraSelectionKey(selection)).toBe('hospital:1');
});
test('sheet camera padding accounts for overlay without resizing canvas',()=>{
 const box={top:0,bottom:748,left:0,right:390,width:390,height:748};
 const island={getBoundingClientRect:()=>({top:340,bottom:726,left:8,right:382,width:374,height:386})};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},querySelectorAll:()=>[island]})};
 const frame=getMapFramePadding(element);
 expect(frame.bottom).toBe(428);expect(frame.top).toBe(66);expect(frame.left).toBe(24);
});

test('camera reserves the frontmost sheet edge, not the first DOM island',()=>{
 const box={top:0,bottom:844,left:0,right:390,width:390,height:844};
 const sheet=top=>({getBoundingClientRect:()=>({top,bottom:822,left:8,right:382,width:374,height:822-top})});
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},querySelectorAll:()=>[sheet(600),sheet(360)]})};
 expect(getMapFramePadding(element).bottom).toBe(504);
});

test('camera anticipates the resting sheet rather than the sliding entrance',()=>{
 const node=document.createElement('section');
 node.style.bottom='22px';
 Object.defineProperty(node,'offsetHeight',{value:350});
 node.getBoundingClientRect=()=>({top:750,bottom:1100,left:8,right:382,width:374,height:350});
 const box={top:0,bottom:844,left:0,right:390,width:390,height:844};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},querySelectorAll:()=>[node]})};
 expect(getMapFramePadding(element).bottom).toBe(392);
});
