import {useCallback,useState} from 'react';
// The camera consumes provider geometry, not an imagined route or a new writer.
export function useRoutedCameraGeometry(activeRoutes){
  const [geometry,setGeometry]=useState({});
  const reportGeometry=useCallback((id,value)=>setGeometry(previous=>previous[id]===value?previous:{...previous,[id]:value}),[]);
  const cameraRoutes=activeRoutes.map(route=>{
    const road=geometry[route.id];
    return road?.destination?.join(',')===route.positions[1]?.join(',')&&road.positions?.length
      ? {...route,positions:[...road.positions,...route.positions]}:route;
  });
  return {cameraRoutes,reportGeometry};
}
