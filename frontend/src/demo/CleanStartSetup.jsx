import React, {useState} from 'react';

export function CleanStartSetup({setup, role, switchRole, openHospitals}) {
  const [name,setName] = useState('');
  const [failed,setFailed] = useState(false);
  const org = setup.organization;
  const submit = event => {
    event.preventDefault();
    if (setup.create(name)) switchRole('org_admin');
    else setFailed(true);
  };
  if (!org && role === 'org_admin') return (
    <form className="grid gap-2" onSubmit={submit}>
      <label className="grid gap-1 px-1">Organization name
        <input className="surface-control text-sm rounded-input px-3 min-h-[44px]"
          autoComplete="off" placeholder="Fictional name" value={name} maxLength={80}
          onChange={e=>{setName(e.target.value);setFailed(false);}}/>
      </label>
      <button className="console-demo-action console-demo-next disabled:opacity-50" disabled={name.trim().length<2}>
        Create demo organization
      </button>
      {failed && <p role="alert">Reopen Demo and try again.</p>}
    </form>
  );
  if (!org) return <p className="px-1">No organization linked to this role.</p>;
  const pending = org.status === 'pending';
  return <>
    <p className="px-1 break-words" role="status">{org.name} · {pending ? 'Pending demo review' : 'Approved in Demo'}</p>
    {pending && role === 'admin' ?
      <button className="console-demo-action" onClick={()=>{
        if (setup.approve(org.id)) switchRole('org_admin');
        else setFailed(true);
      }}>Approve demo organization</button>
      : pending ? <button className="console-demo-action" onClick={()=>switchRole('admin')}>Review as platform admin</button>
      : role === 'org_admin' && <button className="console-demo-action" onClick={openHospitals}>Open hospitals</button>}
    {failed && <p role="alert">Reopen Demo and try again.</p>}
  </>;
}
