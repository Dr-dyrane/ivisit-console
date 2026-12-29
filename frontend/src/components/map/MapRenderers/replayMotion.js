// Geometry is sampled by distance on the original road, never through chords.
const radians=value=>value*Math.PI/180;
const metric=(a,b)=>111195*Math.hypot(b[0]-a[0],(b[1]-a[1])*Math.cos(radians((a[0]+b[0])/2)));
export function createRoadSampler(points){
  const path=points.filter((p,i)=>!i||metric(points[i-1],p)>0);
  const ends=[0];
  for(let i=1;i<path.length;i++)ends.push(ends[i-1]+metric(path[i-1],path[i]));
  const total=ends.at(-1);
  const at=m=>{
    const d=Math.min(total,Math.max(0,m));
    let a=0,b=ends.length-1;
    while(b-a>1){const k=(a+b)>>1;if(ends[k]<d)a=k;else b=k;}
    const f=(d-ends[a])/(ends[b]-ends[a]||1);
    return {point:[path[a][0]+(path[b][0]-path[a][0])*f,path[a][1]+(path[b][1]-path[a][1])*f],segment:a};
  };
  return fraction=>{
    if(path.length<2)return null;
    const m=Math.max(0,Math.min(1,fraction))*total;
    const {point,segment}=at(m);
    const behind=at(m-9).point,ahead=at(m+18).point;
    const heading=Math.atan2((ahead[1]-behind[1])*Math.cos(radians(point[0])),ahead[0]-behind[0])*180/Math.PI;
    return {point,heading,trail:[...path.slice(0,segment+1),point],ahead:[point,...path.slice(segment+1)]};
  };
}
// Interpolate a continuous replay clock between coarse status ticks.
export function createReplayClock(){
  let previousSecond=-1,phase=0,last=null,wasPlaying=false;
  return (second,playing,now)=>{
    if(second<previousSecond||last===null)phase=second;
    else if(playing&&wasPlaying)phase+=Math.min(.1,Math.max(0,(now-last)/1000));
    if(second>previousSecond)phase=Math.max(phase,second-.12);
    phase=Math.min(phase,second+1.12);
    previousSecond=second;last=now;wasPlaying=playing;
    return phase;
  };
}
export function blendHeading(from,to,seconds){
  const turn=((to-from)%360+540)%360-180;
  return from+turn*(1-Math.exp(-Math.max(0,seconds)/.10));
}
export function roadProgress(second,subsecond,reduceMotion=false){
  if(second>=7&&second<12)return 7/24; // Keep the last verified position.
  if(reduceMotion)return Math.min(24,second)/24;
  const f=Math.min(1,Math.max(0,subsecond));
  const time=second+f;
  // Restart gently and rejoin the normal pace at 15 seconds, without jumping.
  if(time>=12&&time<15){
    const t=(time-12)/3;
    return (7+21*t*t-13*t*t*t)/24;
  }
  if(second===0)return f*f*(2-f)/24;
  if(second===23)return (23+f+f*f-f*f*f)/24;
  return Math.min(24,time)/24;
}
