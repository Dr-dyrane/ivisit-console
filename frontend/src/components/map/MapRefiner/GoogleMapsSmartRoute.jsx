import {useEffect, useMemo, useRef} from 'react';
import {useMap as useGoogleMap} from '@vis.gl/react-google-maps';
import {getRouteStrokeOptions} from '../MapRenderers/google-maps/presentation';
import {nearRoad, shouldSolve, validPoint} from './routeCadence';

const samePoint = (a,b) => a && b && a.lat === b.lat && a.lng === b.lng;
const number = value => Number.isFinite(value) && value >= 0 ? value : null;
const readPoint = point => ({
  lat: typeof point?.lat === 'function' ? point.lat() : point?.lat,
  lng: typeof point?.lng === 'function' ? point.lng() : point?.lng,
});

// Google may finish a request after its leg has gone away. Only the current
// owner may publish geometry or metrics. A timeout cannot cancel a billed call.
export function GoogleMapsSmartRoute(props) {
  const map = useGoogleMap();
  const {start, end, routable=true, trafficAware=true} = props;
  const endpoints = useMemo(() => {
    const a = {lat:start?.lat,lng:start?.lng};
    const b = {lat:end?.lat,lng:end?.lng};
    return validPoint(a) && validPoint(b) ? {start:a,end:b} : null;
  }, [start?.lat,start?.lng,end?.lat,end?.lng]);
  const current = useRef(props);
  const controller = useRef(null);
  useEffect(() => { current.current=props; });

  useEffect(() => {
    if (!map || !window.google?.maps) return undefined;
    const line = new window.google.maps.Polyline({path:[]});
    line.setMap(map);
    let next=null, last=null, road=null, pending=null, library=null;
    let failures=0, misses=0, hidden=document.hidden;
    const style = () => {
      const {options, previewOptions} = current.current;
      const direct = previewOptions || getRouteStrokeOptions({color:options.strokeColor,dashed:true});
      line.setOptions({icons:[], ...(road ? options : direct)});
    };
    const clear = () => {
      road=null;
      misses=0;
      style();
      line.setOptions({path: next ? [next.start,next.end] : []});
      current.current.onRouteState?.('preview');
      current.current.onGeometry?.(null);
      current.current.onMetrics?.(null);
    };
    const invalidate = () => {
      if (pending) clearTimeout(pending.timer);
      pending=null;
    };
    const fail = request => {
      if (pending !== request) return;
      invalidate();
      failures++;
      last.at=Date.now();
      if (road) {
        current.current.onRouteState?.('stale-road');
        current.current.onMetrics?.(null);
      } else clear();
    };
    const solve = async () => {
      invalidate();
      last={...next,at:Date.now()};
      const request=last;
      pending=request;
      request.timer=setTimeout(() => {
        library=null;
        fail(request);
      },12000);
      try {
        if (!library) library=window.google.maps.importLibrary('routes');
        const lib=await library;
        if (pending !== request) return;
        if (document.hidden) {
          invalidate();
          last=null;
          return;
        }
        if (!samePoint(next?.end,request.end)) {
          invalidate();
          last.needsRoad=true;
          return;
        }
        const result=await lib.Route.computeRoutes({
          origin:request.start, destination:request.end,
          travelMode:lib.TravelMode?.DRIVING ?? 'DRIVING',
          // Only the active ride consumes traffic metrics. Previews need a road shape.
          routingPreference:trafficAware
            ? lib.RoutingPreference?.TRAFFIC_AWARE_OPTIMAL ?? lib.RoutingPreference?.TRAFFIC_AWARE ?? 'TRAFFIC_AWARE'
            : lib.RoutingPreference?.TRAFFIC_UNAWARE ?? 'TRAFFIC_UNAWARE',
          polylineQuality:lib.PolylineQuality?.HIGH_QUALITY ?? 'HIGH_QUALITY',
          fields:trafficAware ? ['path','durationMillis','distanceMeters'] : ['path'],
        });
        if (pending !== request) return;
        if (!samePoint(next?.end,request.end)) {
          invalidate();
          last.needsRoad=true;
          return;
        }
        const route=result?.routes?.[0];
        const path=route?.path?.map(readPoint);
        if (!(path?.length>1 && path.every(validPoint))) return fail(request);
        invalidate();
        failures=0;
        misses=0;
        road={path,end:request.end};
        style();
        line.setOptions({path});
        const destination=[request.end.lat,request.end.lng];
        current.current.onRouteState?.('road');
        current.current.onGeometry?.({destination,positions:path.map(p=>[p.lat,p.lng])});
        current.current.onMetrics?.(trafficAware ? {
          durationMillis:number(route.durationMillis), distanceMeters:number(route.distanceMeters),
          path, calculatedAt:request.at, origin:[request.start.lat,request.start.lng], destination,
        } : null);
      } catch {
        if (pending !== request) return;
        library=null;
        fail(request);
      }
    };
    const check = () => {
      if (!routable || !next || hidden || document.hidden) return;
      if (shouldSolve({last,next,now:Date.now(),busy:!!pending,failures,
        deviated:misses>=2,liveUntil:current.current.liveUntil})) void solve();
    };
    const update = value => {
      const previous=next;
      next=value;
      if (!next || !routable) {
        invalidate();
        last=null;
        failures=0;
        clear();
        return;
      }
      if (!samePoint(road?.end,next.end)) {
        // If a small correction reverted after the original road was removed,
        // ensure we rebuild that exact leg instead of staying in preview.
        if (!pending && !failures && samePoint(last?.end,next.end)) last.needsRoad=true;
        clear();
      }
      else if (!samePoint(previous?.start,next.start)) {
        // Count distinct position samples, never repeated timer ticks.
        const accuracy=current.current.accuracy;
        const uncertain=Number.isFinite(accuracy) && accuracy>50;
        misses=uncertain || nearRoad(next.start,road.path,75) ? 0 : misses+1;
      }
      check();
    };
    const visibility = () => {
      hidden=document.hidden;
      if (!hidden) check();
    };
    controller.current={update,style,check};
    const timer=routable ? setInterval(check,1000) : null;
    document.addEventListener('visibilitychange',visibility);
    return () => {
      controller.current=null;
      invalidate();
      clearInterval(timer);
      document.removeEventListener('visibilitychange',visibility);
      line.setMap(null);
      current.current.onMetrics?.(null);
      current.current.onGeometry?.(null);
    };
  }, [map,routable,trafficAware]);

  useEffect(() => { controller.current?.update(endpoints); }, [endpoints,map,routable,trafficAware]);
  // A resumed fix can renew its lease without changing coordinates.
  useEffect(() => { controller.current?.check(); }, [props.liveUntil]);
  useEffect(() => { controller.current?.style(); }, [props.options,props.previewOptions]);
  return null;
}
