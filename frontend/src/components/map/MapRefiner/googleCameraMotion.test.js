import {cameraEase,createGoogleCameraMotion,projectedFit,MAP_CAMERA_DURATION_MS} from './googleCameraMotion';

test('projected fitting puts the whole region in the available map rectangle',()=>{
  const size={width:390,height:844},padding={left:24,right:24,top:66,bottom:460};
  const nw={x:130,y:120},se={x:130.03,y:120.02};
  const camera=projectedFit(nw,se,size,padding);
  const screen=point=>({x:size.width/2+(point.x-camera.x)*2**camera.zoom,y:size.height/2+(point.y-camera.y)*2**camera.zoom});
  expect(screen(nw).x).toBeGreaterThanOrEqual(padding.left);
  expect(screen(nw).y).toBeGreaterThanOrEqual(padding.top);
  expect(screen(se).x).toBeLessThanOrEqual(size.width-padding.right);
  expect(screen(se).y).toBeLessThanOrEqual(size.height-padding.bottom);
  expect(cameraEase(0)).toBe(0);expect(cameraEase(1)).toBe(1);
});
const mockCamera=(reduced=false)=>{
  let time=0,id=0,center={lat:120,lng:130},zoom=10;
  const frames=new Map();
  const maps={LatLng:class{constructor(lat,lng){Object.assign(this,{lat,lng});}},Point:class{constructor(x,y){Object.assign(this,{x,y});}}};
  const projection={fromLatLngToPoint:p=>({x:p.lng,y:p.lat}),fromPointToLatLng:p=>({lat:p.y,lng:p.x})};
  const map={getProjection:()=>projection,getCenter:()=>center,getZoom:()=>zoom,get:()=>undefined,getDiv:()=>({getBoundingClientRect:()=>({width:390,height:844})}),moveCamera:jest.fn(v=>{center=v.center;zoom=v.zoom;})};
  const camera=createGoogleCameraMotion(map,maps,{now:()=>time,raf:fn=>{frames.set(++id,fn);return id;},caf:i=>frames.delete(i),reduced:()=>reduced});
  const step=value=>{time=value;const tasks=[...frames.values()];frames.clear();tasks.forEach(fn=>fn(time));};
  return {camera,map,step,frames};
};
const box={north:120,south:120.02,west:130,east:130.03},padding={left:24,right:24,top:66,bottom:460};
test('pan and zoom interpolate together, retarget once, and cancel instantly on manual movement',()=>{
  const {camera,map,step,frames}=mockCamera();
  expect(camera.fit(box,padding)).toBe(true);
  expect(map.moveCamera).not.toHaveBeenCalled();
  step(140);const first=map.moveCamera.mock.calls.at(-1)[0];
  expect(first.zoom).toBeGreaterThan(10);expect(first.zoom).toBeLessThan(14);
  camera.fit(box,padding);expect(frames.size).toBe(1);
  camera.fit({...box,east:130.06},padding);expect(frames.size).toBe(1);
  step(280);expect(map.moveCamera.mock.calls.at(-1)[0].center).not.toEqual(first.center);
  camera.cancel();step(1000);expect(frames.size).toBe(0);
});
test('reduced motion fits once without animation frames',()=>{
  const {camera,map,frames}=mockCamera(true);
  camera.fit(box,padding);expect(map.moveCamera).toHaveBeenCalledTimes(1);expect(frames.size).toBe(0);
});
