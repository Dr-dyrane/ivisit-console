import {useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {resolveFleetRun} from './fleetCurrentRun';
export function useFleetCurrentRun(unit,stationId,blocked=false){
  const navigate=useNavigate();
  const [loading,setLoading]=useState(false),[error,setError]=useState('');
  const sequence=useRef(0),pending=useRef(false);
  useEffect(()=>{sequence.current++;pending.current=false;setError('');setLoading(false);return()=>{sequence.current++;};},[unit.actorKey,unit.record?.id,unit.record?.current_call]);
  const open=async()=>{
    if(blocked||pending.current||!unit.record?.current_call)return;
    const seq=++sequence.current;pending.current=true;setLoading(true);setError('');
    try{
      const id=await resolveFleetRun(unit.record,stationId,unit.actor);
      if(seq!==sequence.current)return;
      if(id)navigate('/emergencies?id='+encodeURIComponent(id));
      else setError('The current request could not be verified. Refresh the fleet before opening it.');
    }catch{if(seq===sequence.current)setError('The current request could not be checked. Try again.');}
    finally{if(seq===sequence.current){pending.current=false;setLoading(false);}}
  };
  return {loading,error,open};
}
