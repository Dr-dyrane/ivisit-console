// Synthetic-only counterpart of retire_ambulance. Preserves history and ends
// active assignments; production writes remain owned by the canonical RPC.
const idle=new Set(['available','offline','maintenance','pending_approval']);
const denied=(message,code='42501')=>{throw Object.assign(new Error(message),{code});};
export function retireDemoAmbulance(args,actor,world,now=new Date().toISOString()){
 const id=args.p_ambulance_id,expected=args.p_expected_updated_at;
 if(!actor?.id||!['admin','org_admin'].includes(actor.role)||!id||!expected)denied('Unauthorized');
 const a=world.ambulances.find(row=>row.id===id);
 if(!a)denied('Ambulance not found','P0002');
 const station=world.hospitals.find(row=>row.id===a.hospital_id),org=a.organization_id||station?.organization_id;
 if(!org||a.hospital_id&&(!station||a.organization_id&&a.organization_id!==station.organization_id)||actor.role==='org_admin'&&actor.organization_id!==org)denied('AMBULANCE_OWNERSHIP_CONFLICT');
 const organization=world.organizations.find(row=>row.id===org);
 if(organization?.is_active!==true||organization.verification_status!=='verified')denied('AMBULANCE_ORGANIZATION_UNAVAILABLE');
 const result=already_retired=>({success:true,already_retired,ambulance_id:id,retired_at:a.retired_at,status:a.status,updated_at:a.updated_at});
 if(a.retired_at)return result(true);
 if(a.updated_at!==expected)denied('AMBULANCE_CHANGED_REVIEW_AGAIN','40001');
 if(!idle.has(a.status)||a.current_call||world.emergency_requests.some(r=>r.ambulance_id===id&&!['completed','cancelled'].includes(r.status))||world.emergency_responder_assignments.some(r=>r.ambulance_id===id&&['offered','accepted','arrived'].includes(r.status)))denied('AMBULANCE_RETIREMENT_BLOCKED','23514');
 const staff=world.ambulance_staff_assignments.filter(s=>s.ambulance_id===id&&s.status==='active');
 const cache=world.profiles.filter(p=>p.assigned_ambulance_id===id||a.display_id&&p.assigned_ambulance_id===a.display_id);
 const drivers=new Set([a.profile_id,...staff.map(s=>s.responder_id),...cache.map(p=>p.id)].filter(Boolean));
 if(staff.some(s=>s.organization_id!==org)||[...drivers].some(driver=>world.profiles.find(p=>p.id===driver)?.organization_id!==org))denied('AMBULANCE_STAFFING_SCOPE_CONFLICT');
 for(const s of staff)Object.assign(s,{status:Date.parse(s.starts_at)>=Date.parse(now)?'cancelled':'ended',ends_at:Date.parse(s.starts_at)>=Date.parse(now)?s.ends_at:now,ended_by:actor.id,end_reason:'ambulance_retired',updated_at:now});
 for(const p of cache)p.assigned_ambulance_id=null;
 Object.assign(a,{retired_at:now,status:'offline',profile_id:null,current_call:null,eta:null,telemetry_lease_expires_at:null,updated_at:now});
 (world.admin_audit_log??=[]).push({admin_id:actor.id,action:'ambulance_retired',details:{ambulance_id:id,organization_id:org,retired_at:now,released_driver_ids:[...drivers],ended_staffing_count:staff.length}});
 return {...result(false),released_staffing_count:staff.length};
}
