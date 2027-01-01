import React,{act} from 'react';
jest.mock('../MapSelectedDirectoryRecord',()=>({
  MapSelectedDirectoryRecord: ({row}) => <section data-canonical-directory={row.id}>{row.name||row.call_sign}</section>,
}));
import {createRoot} from 'react-dom/client';
import { NetworkMapSheet } from './NetworkMapSheet';
import { buildNetworkMapModel, rankNetworkShortcuts, networkShortcutContext } from './networkMapModel';
jest.mock('../MapRecordOverview',()=>({MapRecordIdentity:({marker})=><span>{marker.data.name}</span>,MapRecordOverview:()=><section data-map-record-overview />}));
jest.mock('../MapRecordLink',()=>({MapRecordLink:()=>null}));
const hospitals=[{id:'h1',name:'Facility A'}];
const emergencies=[{id:'r1',name:'Request A',patient_name:'Request A',hospital_id:'h1',status:'pending_approval'}];
const state={hospitals:{ready:true,partial:false},emergencies:{ready:true,partial:false}};
const run=(network,assert)=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),select=jest.fn();
 try{
  act(()=>root.render(<NetworkMapSheet network={network} select={select}/>));
  const click=label=>act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(label)||b.getAttribute('aria-label')===label).click());
  assert(host,select,click);
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
};
test('network first paint discloses attention queue and services without exposing every record',()=>run(buildNetworkMapModel({hospitals,emergencies,sourceState:state}),(host,select,click)=>{
 expect(host.textContent).not.toContain('Request A');
 expect(host.textContent).toContain('1 facility · 1 active request');
 click('Needs attention');click('Request A');
 expect(select).toHaveBeenCalledWith({type:'emergency',data:emergencies[0]});
 click('Back to previous map sheet');click('Browse services');click('Facilities');click('Facility A');
 expect(select).toHaveBeenCalledWith({type:'hospital',data:hospitals[0]});
}));
test('incomplete source reports uncertainty rather than an empty authoritative network',()=>run(buildNetworkMapModel({hospitals,sourceState:{hospitals:state.hospitals,emergencies:{ready:false}}}),host=>{
 expect(host.textContent).toContain('Partial or unavailable live counts');
}));

test('visibility buttons do not select or zoom and row tap does not change visibility',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),select=jest.fn(),changeVisibility=jest.fn();
 const units=[{id:'u1',name:'Demo Unit',lat:6.5,lng:3.5}];
 const network=buildNetworkMapModel({hospitals,emergencies,sourceState:state});
 try {
  act(()=>root.render(<NetworkMapSheet network={network} select={select} units={units} changeVisibility={changeVisibility}/>));
  const click=label=>act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent===label||b.getAttribute('aria-label')===label).click());
  act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes('Browse services')).click());
  click('Ambulances visibility');
  expect(changeVisibility).toHaveBeenCalledWith([{type:'ambulance',data:units[0]}],true,'fleet');
  expect(select).not.toHaveBeenCalled();
  click('Ambulances');
  click('Demo Unit visibility');
  expect(changeVisibility).toHaveBeenLastCalledWith([{type:'ambulance',data:units[0]}],true,undefined);
  expect(select).not.toHaveBeenCalled();
  act(()=>host.querySelector('[data-map-stage-target="unit:u1"]').click());
  expect(select).toHaveBeenCalledWith({type:'ambulance',data:units[0]});
  expect(changeVisibility).toHaveBeenCalledTimes(2);
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('dispatcher gets direct fleet controls while clinical providers get care-only first paint',()=>{
 run(buildNetworkMapModel({hospitals,emergencies,sourceState:state,role:'dispatcher'}),host=>{
  expect(host.textContent).toContain('Ambulances');
  expect(host.textContent).toContain('Ambulance calls');
 });
 run(buildNetworkMapModel({hospitals,emergencies,sourceState:state,role:'provider'}),host=>{
  expect(host.textContent).toContain('Bed requests');
  expect(host.textContent).not.toContain('Needs attention');
  expect(host.textContent).not.toContain('Browse services');
 });
});

test('compact Map opens on its information; facility opens Middle, expands and restores prior browsing detent',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),network=buildNetworkMapModel({hospitals,emergencies,sourceState:state});
 const render=marker=>act(()=>root.render(<NetworkMapSheet compactBrowse network={network} selectedMarker={marker} select={render}/>));
 const sheet=()=>host.querySelector('[data-app-map-sheet]');
 try{
  render(null);
  expect(host.querySelectorAll('[data-map-browse-orb]')).toHaveLength(0);
  expect(host.querySelector('[aria-label="Facilities preview"]')).toBeNull();
  expect(host.querySelector('[aria-label="Active requests"]')).not.toBeNull();
  expect(host.querySelector('[data-map-orb-emphasis="attention"]').textContent).toContain('Attention');
  expect(sheet().dataset.detent).toBe('half');
  expect(host.querySelectorAll('[data-map-shortcut]').length).toBeGreaterThan(1);
  const serviceArt={need:'notification',rides:'ambulance-unknown',beds:'bed-standard',facilities:'hospital',fleet:'ambulance-unknown'};
  for(const [target,asset] of Object.entries(serviceArt)){
    expect(host.querySelector(`[data-map-shortcut][data-map-stage-target="${target}"] [data-identity-artwork]`).dataset.identityArtwork).toBe(asset);
  }
  expect(host.querySelector('[data-map-stage-target="need"] .map-orb-count').textContent).toBe('1');

  act(()=>host.querySelector('[data-map-stage-target="facilities"]').click());
  act(()=>host.querySelector('[data-map-stage-target="facility:h1"]').click());
  expect(sheet().dataset.detent).toBe('half');
  expect(host.textContent).toContain('Request A');
  expect(host.querySelector('[data-canonical-directory]')).not.toBeNull();
  expect(host.textContent).not.toContain('View facility requests');
  act(()=>host.querySelector('[aria-label="Show more details"]').click());
  expect(sheet().dataset.detent).toBe('expanded');
  expect(host.textContent).toContain('Request A');
  act(()=>host.querySelector('[aria-label="Back to previous map sheet"]').click());
  expect(sheet().dataset.detent).toBe('half');
  expect(host.textContent).toContain('Facility A');
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('urgency drives presentation without inventing issues or widening role scope',()=>{
 const data=[{...emergencies[0],service_type:'ambulance'},{id:'b1',status:'arrived',service_type:'bed'}];
 const ranked=rankNetworkShortcuts(buildNetworkMapModel({hospitals,emergencies:data,sourceState:state}));
 expect(ranked[0]).toEqual({target:'need',emphasis:'attention',count:1});
 expect(ranked[1]).toEqual({target:'rides',emphasis:'high'});
 expect(ranked.at(-1)).toEqual({target:'fleet',emphasis:'quiet'});
 const provider=rankNetworkShortcuts(buildNetworkMapModel({hospitals,emergencies:data,sourceState:state,role:'provider'}));
 expect(provider.map(x=>x.target)).toEqual(['rides','beds','facilities']);
 const unknown=rankNetworkShortcuts(buildNetworkMapModel({hospitals,emergencies:data,sourceState:{hospitals:state.hospitals}}));
 expect(unknown.some(x=>x.emphasis==='attention')).toBe(false);
 expect(unknown.at(-1)).toEqual({target:'need',emphasis:'quiet'});
});

test.each([['rides','ambulance'],['beds','bed'],['need','ambulance']])('bounds %s to honest four-record pages without adding search', (stage, type)=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);
 const rows=Array.from({length:9},(_,i)=>({id:'scoped-'+i,patient_name:'Patient '+i,service_type:type,status:'pending_approval'}));
 const network=buildNetworkMapModel({hospitals,emergencies:rows,sourceState:state});
 const rendered=()=>[...host.querySelectorAll('[data-map-request-row]')].map(e=>e.dataset.mapRequestRow);
 const action=text=>[...host.querySelectorAll('button')].find(e=> e.textContent.trim()===text);
 try{
   act(()=>root.render(<NetworkMapSheet compactBrowse network={network} select={()=>{}}/>));
   act(()=>host.querySelector('[data-map-stage-target="'+stage+'"]').click());
   expect(rendered()).toEqual(rows.slice(0,4).map(e=>e.id));
   expect(host.querySelector('[data-search-editor]')).toBeNull();
   expect(host.querySelector('[data-app-map-sheet]').dataset.detent).toBe('half');
   act(()=>action('Load more').click());
   expect(rendered()).toEqual(rows.slice(4,8).map(e=>e.id));
   act(()=>action('Load more').click());
   expect(rendered()).toEqual(['scoped-8']);
   expect(action('Load more')).toBeUndefined();
   act(()=>action('Previous').click());
   expect(rendered()).toEqual(rows.slice(4,8).map(e=>e.id));
   expect(host.querySelector('[data-app-map-sheet]').dataset.detent).toBe('half');
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test.each([['provider',false],['dispatcher',true],['org_admin',true]])('shows Active requests continuation only when scoped %s rows exist', (role, hasRequests)=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host);
 const network=buildNetworkMapModel({hospitals,emergencies:hasRequests?emergencies:[],sourceState:state,role});
 try{
   act(()=>root.render(<NetworkMapSheet compactBrowse network={network} select={()=>{}}/>));
   expect(host.querySelector('[aria-label="Active requests"]')).not.toBeNull();
   expect(Boolean(host.querySelector('[data-map-stage-target="active-view-more"]'))).toBe(hasRequests);
   if(role==='provider')expect([...host.querySelectorAll('[data-map-shortcut]')].map(node=>node.dataset.mapStageTarget).sort()).toEqual(['beds','facilities','rides']);
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test.each([[0,false,null],[1,false,'View'],[2,false,'View'],[3,false,'View'],[4,false,'View more'],[1,true,'View more']])(
 'labels scoped Active request continuation with %s loaded rows and partial=%s', (count,partial,label)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.body.appendChild(document.createElement('div')),root=createRoot(host);
  const direct=count===1&&!partial;
  const select=jest.fn(marker=>render(marker));
  const rows=Array.from({length:count},(_,i)=>({id:'scoped-off-map-'+i,patient_name:'Fixture '+i,service_type:'bed',status:'pending_approval'}));
  const network=buildNetworkMapModel({hospitals:[],emergencies:rows,sourceState:{emergencies:{ready:true,partial},hospitals:{ready:false}},role:'provider'});
  const render=marker=>act(()=>root.render(<NetworkMapSheet compactBrowse network={network} selectedMarker={marker} select={select}/>));
  try{
   render(null);
   const action=host.querySelector('[data-map-stage-target="active-view-more"]');
   expect(action?.textContent??null).toBe(label);
   if(action){
    expect(action.getAttribute('aria-label')).toBe(direct?'View active request':label+' active requests');
    act(()=>action.click());
    if(direct){
     expect(select).toHaveBeenCalledWith({type:'emergency',data:rows[0]});
     render(null);
     expect(document.activeElement).toBe(host.querySelector('[data-map-stage-target="active-view-more"]'));
    }else{
     expect(select).not.toHaveBeenCalled();
     expect(host.querySelectorAll('[data-map-request-row]').length).toBe(count);
    }
   }
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
 });


test('orb context is scoped, grammatical and honest about incomplete data',()=>{
 const sourceState={...state,ambulances:{ready:true,partial:false}};
 const model=buildNetworkMapModel({hospitals,emergencies:[{...emergencies[0],service_type:'ambulance'},{id:'b1',status:'arrived',service_type:'bed'}],sourceState});
 expect(networkShortcutContext(model,[],'rides')).toBe('1 active');
 expect(networkShortcutContext(model,[],'beds')).toBe('1 request');
 expect(networkShortcutContext(model,[],'facilities')).toBe('1 facility');
 expect(networkShortcutContext(model,[{id:'u1'}],'fleet')).toBe('1 unit');
 expect(networkShortcutContext(model,[],'need')).toBe('Review');
 const partial=buildNetworkMapModel({hospitals,sourceState:{hospitals:{ready:true,partial:true},emergencies:{ready:true,partial:true}}});
 expect(networkShortcutContext(partial,[],'facilities')).toBe('1+ facilities');
 expect(networkShortcutContext(partial,[],'rides')).toBe('Not confirmed');
 expect(networkShortcutContext(partial,[],'fleet')).toBe('Unavailable');
 expect(networkShortcutContext(partial,[],'need')).toBe('Not confirmed');
});


test('expanded attention service falls back to the original bell, never news, when its asset fails',()=>run(buildNetworkMapModel({hospitals,emergencies,sourceState:state}),(host,select,click)=>{
  const attention=host.querySelector('[data-map-stage-target="need"]');
  const artwork=attention.querySelector('[data-identity-artwork="notification"]');
  expect(artwork).not.toBeNull();
  act(()=>artwork.dispatchEvent(new Event('error')));
  expect(attention.querySelector('svg.lucide-bell-ring')).not.toBeNull();
  expect(attention.querySelector('[data-identity-artwork], [data-glyph-object="news"]')).toBeNull();
  expect(attention.textContent).toContain('Needs attention');
  click('Needs attention');click('Request A');
  expect(select).toHaveBeenCalledWith({type:'emergency',data:emergencies[0]});
}));
