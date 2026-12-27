import React,{useEffect,useState} from 'react';
import {FileText,Lock} from 'lucide-react';
import {toast} from 'sonner';
import {WorkflowGroup,WorkflowRow} from '../modals/hospital/HospitalWorkflowLayout';
import {readVerificationEvidence,openVerificationEvidence} from '../../services/verificationEvidenceReader';

export function useVerificationEvidence({organizationId,facilityId}) {
  const [state,setState]=useState({key:null,rows:null,error:false});
  const key=organizationId+':'+(facilityId||'');
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    if(!organizationId)return;
    let active=true;
    readVerificationEvidence({organizationId,facilityId})
      .then(rows=>{if(active)setState({key,rows,error:false});})
      .catch(()=>{if(active)setState({key,rows:null,error:true});});
    return ()=>{active=false;};
  },[organizationId,facilityId,key,reload]);
  const current=state.key===key?state:{rows:null,error:false};
  return {...current,loading:Boolean(organizationId&&state.key!==key),retry:()=>{setState({key:null,rows:null,error:false});setReload(v=>v+1);}};
}

export function VerificationEvidenceDocuments({organizationId,facilityId,model}) {
  const [opening,setOpening]=useState(null);
  const view=async doc=>{
    if(opening||!doc.canOpen)return;
    const tab=window.open('about:blank','_blank');
    if(!tab){toast.error('Allow pop-ups to view this document.');return;}
    tab.opener=null;
    setOpening(doc.id);
    try {
      const url=await openVerificationEvidence({organizationId,facilityId},doc.id);
      if(!tab.closed)tab.location.replace(url);
    }catch{tab.close();toast.error('Document could not be opened.');}
    finally{setOpening(null);}
  };
  if(model.loading)return <p role="status" className="px-2 py-3 text-sm text-muted-foreground">Loading documents…</p>;
  if(model.error)return <WorkflowGroup family="action"><WorkflowRow icon={FileText} label="Could not load documents" detail="Retry" onClick={model.retry}/></WorkflowGroup>;
  if(!model.rows)return <p className="px-2 py-3 text-sm text-muted-foreground">Documents unavailable.</p>;
  if(!model.rows.length)return <p className="px-2 py-3 text-sm text-muted-foreground">No documents yet.</p>;
  return <WorkflowGroup family="action" iconRows>{model.rows.map(doc=><WorkflowRow key={doc.id}
    icon={doc.canOpen?FileText:Lock} label={doc.name||'Verification document'}
    detail={opening===doc.id?'Opening…':doc.status?String(doc.status).replace(/_/g,' '):'Not reviewed'}
    valueOnRight onClick={doc.canOpen?()=>view(doc):undefined} disabled={Boolean(opening)}/>)}</WorkflowGroup>;
}
