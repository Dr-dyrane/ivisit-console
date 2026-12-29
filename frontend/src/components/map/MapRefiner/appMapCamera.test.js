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
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},getBoundingClientRect:()=>box,querySelectorAll:()=>[node]})};
 expect(getMapFramePadding(element).bottom).toBe(392);
});

test('edge-to-edge sheet uses host bottom while the provider credits sit above the safe area',()=>{
 const node=document.createElement('section');
 node.style.bottom='0px';
 Object.defineProperty(node,'offsetHeight',{value:360});
 node.getBoundingClientRect=()=>({top:484,bottom:844,left:0,right:390,width:390,height:360});
 const box={top:0,bottom:810,left:0,right:390,width:390,height:810};
 const host={...box,bottom:844,height:844};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},getBoundingClientRect:()=>host,querySelectorAll:()=>[node]})};
 expect(getMapFramePadding(element).bottom).toBe(346);
});

test('top sheet reserves the resting lower edge while preserving native map footer',()=>{
 const node=document.createElement('section');
 node.style.top='0px';
 Object.defineProperty(node,'offsetHeight',{value:330});
 node.getBoundingClientRect=()=>({top:-150,bottom:180,left:0,right:390,width:390,height:330});
 const box={top:0,bottom:844,left:0,right:390,width:390,height:844};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},closest:()=>({}),getBoundingClientRect:()=>box,querySelectorAll:()=>[node]})};
 expect(getMapFramePadding(element)).toEqual({top:350,bottom:78,left:24,right:24});
});

test('top record sheet and bottom tracking island reserve separate camera edges',()=>{
 const box={top:0,bottom:844,left:0,right:390,width:390,height:844};
 const top={getBoundingClientRect:()=>({top:0,bottom:210,left:0,right:390,width:390,height:210})};
 const ride={hasAttribute:k=>k==='data-map-ride-island',getBoundingClientRect:()=>({top:700,bottom:814,left:12,right:378,width:366,height:114})};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},closest:()=>({}),getBoundingClientRect:()=>box,querySelectorAll:()=>[top,ride]})};
 expect(getMapFramePadding(element)).toEqual({top:230,bottom:164,left:24,right:24});
});

test('bottom record sheet and top tracking summary leave a visible camera corridor',()=>{
 const box={top:0,bottom:844,left:0,right:390,width:390,height:844};
 const detail={getBoundingClientRect:()=>({top:520,bottom:825,left:2,right:388,width:386,height:305})};
 const ride={hasAttribute:k=>k==='data-map-ride-island',getBoundingClientRect:()=>({top:66,bottom:172,left:12,right:378,width:366,height:106})};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>true},querySelectorAll:()=>[detail,ride]})};
 expect(getMapFramePadding(element)).toEqual({top:192,bottom:344,left:24,right:24});
});

test('wide tracker reserves map space to its right, not below it',()=>{
 const box={top:0,bottom:900,left:0,right:834,width:834,height:900};
 const tracker={hasAttribute:key=>key==='data-map-ride-island',getBoundingClientRect:()=>({top:66,bottom:225,left:14,right:398,width:384,height:159})};
 const element={getBoundingClientRect:()=>box,closest:()=>({classList:{contains:()=>false},querySelectorAll:()=>[tracker]})};
 expect(getMapFramePadding(element)).toEqual({top:24,bottom:24,left:418,right:24});
});
