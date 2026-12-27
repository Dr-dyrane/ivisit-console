import {getVisibleMarkerLabels} from './providerLabelLayout';
const rect=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height});
const frame=rect(0,0,400,800);
const point=(order,x,y,opts={})=>({order,ball:rect(x,y,42,42),label:rect(x-25,y+45,92,20),...opts});
test('separate marker labels remain visible; proximity never removes the marker itself',()=>{
  expect([...getVisibleMarkerLabels([point(0,100,100),point(1,200,240)],frame)]).toEqual([0,1]);
});
test('selected and attention label win collisions with ordinary labels',()=>{
  const a=point(0,100,100),b=point(1,160,100,{attention:true});
  expect([...getVisibleMarkerLabels([a,b],frame)]).toEqual([1]);
  expect([...getVisibleMarkerLabels([{...a,selected:true},b],frame)]).toEqual([0]);
});
test('labels never cover another service identity or extend outside the canvas',()=>{
  expect([...getVisibleMarkerLabels([point(0,80,30),point(1,120,75),point(2,5,400)],frame)]).toEqual([1]);
});
