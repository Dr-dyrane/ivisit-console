import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {WorkflowSheetNavigationProvider,WorkflowStepNavigationProvider,WorkflowHeaderScope} from '../../mobile/canon/WorkflowSheetNavigation';
import {WorkFlowPanel,WorkflowHeading,WorkflowRow,WorkflowGroup,WorkflowInput,HospitalWorkflowLayout} from './HospitalWorkflowLayout';

describe('focused hospital navigation',()=>{
 let host,root;
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 test('single self-surfacing workflow row has no redundant group wrapper',async()=>{
  const row=<WorkflowRow label="Review request" icon={undefined} suggested onClick={jest.fn()}/>;
  await act(async()=>root.render(<WorkflowGroup>{row}</WorkflowGroup>));
  expect(host.querySelector('[data-workflow-group]')).toBeNull();
  expect(host.querySelector('[data-suggested-action]').className).toContain('surface-card');
  await act(async()=>root.render(<WorkflowGroup>{row}<WorkflowRow label="Details" onClick={jest.fn()}/></WorkflowGroup>));
  expect(host.querySelectorAll('[data-workflow-group]')).toHaveLength(1);
  expect(host.querySelectorAll('[data-canon-hairline]')).toHaveLength(1);
  await act(async()=>root.render(<WorkflowGroup/>));
  expect(host.querySelector('[data-workflow-group]')).toBeNull();
 });
 test('workflow group semantics retain field separation but never decorate action or metric rows',async()=>{
  for(const family of ['navigation','metric','field']){
   await act(async()=>root.render(<WorkflowGroup family={family}><WorkflowRow label="First" detail="1"/><WorkflowRow label="Second" detail="2"/></WorkflowGroup>));
   expect(host.querySelector('[data-row-family]').dataset.rowFamily).toBe(family);
   expect(host.querySelectorAll('[data-canon-hairline]')).toHaveLength(family==='field'?1:0);
  }
 });
 test('compact workflow keeps top-left Back accessible and disables it while recording a change',async()=>{
  const onBack=jest.fn();
  await act(async()=>root.render(<WorkFlowPanel wide={false} onBack={onBack}><WorkflowHeading title="Review changes"/></WorkFlowPanel>));
  const top=document.body.querySelector('[data-visual-role="workflow-top-back"]');
  expect(top).toBeTruthy();expect(top.closest('[data-workflow-navbar]')).toBeTruthy();expect(top.closest('[data-hospital-workflow-panel]')).toBeNull();expect(top.getAttribute('aria-label')).toBe('Back to previous step');
  await act(async()=>top.click());expect(onBack).toHaveBeenCalledTimes(1);
  await act(async()=>root.render(<WorkFlowPanel wide={false} onBack={onBack} backDisabled><WorkflowHeading title="Saving"/></WorkFlowPanel>));
  expect(document.body.querySelector('[data-visual-role="workflow-top-back"]').disabled).toBe(true);
  await act(async()=>document.body.querySelector('[data-visual-role="workflow-top-back"]').click());expect(onBack).toHaveBeenCalledTimes(1);
 });
 test('patient-style header separates previous step from dismissing the sheet',async()=>{
  const previous=jest.fn(),close=jest.fn();
  await act(async()=>root.render(<WorkflowSheetNavigationProvider onClose={close}><WorkflowStepNavigationProvider onBack={previous}><WorkflowHeading title="Beds" subtitle="Northside"/></WorkflowStepNavigationProvider></WorkflowSheetNavigationProvider>));
  const header=host.querySelector('[data-workflow-sheet-header]');
  expect(header.querySelector('h2').textContent).toBe('Beds');
  // Both controls inherit the shared neutral outline state, never ghost's accent text.
  for(const control of header.querySelectorAll('button')){
   expect(control.className).toContain('hover:bg-foreground/[0.085]');
   expect(control.className).toContain('dark:hover:bg-white/[0.10]');
   expect(control.className).not.toContain('hover:text-accent-foreground');
  }
  await act(async()=>header.querySelector('[data-sheet-back]').click());expect(previous).toHaveBeenCalledTimes(1);expect(close).not.toHaveBeenCalled();
  await act(async()=>header.querySelector('[data-sheet-close]').click());expect(close).toHaveBeenCalledTimes(1);
  await act(async()=>root.render(<WorkflowSheetNavigationProvider onClose={close} closeDisabled><WorkflowHeading title="Saving" onBack={null}/></WorkflowSheetNavigationProvider>));
  expect(host.querySelector('[data-sheet-back]')).toBeNull();expect(host.querySelector('[data-sheet-close]').disabled).toBe(true);
 });
 test('artwork follows the natural heading height without covering a wrapped facility name',async()=>{
  await act(async()=>root.render(<WorkflowSheetNavigationProvider onClose={jest.fn()}><WorkflowHeading title="Benevolent Hospital and Regional Specialist Rehabilitation Centre" subtitle="Standard" background={<div data-photo-placeholder/>}/></WorkflowSheetNavigationProvider>));
  const header=host.querySelector('[data-workflow-sheet-header]');
  const artwork=header.querySelector('[data-workflow-artwork-layer]');
  expect(artwork).toBe(header.lastElementChild);
  expect(artwork.className).toContain('-mt-[52px]');
  expect(artwork.className).not.toContain('absolute');
  expect(header.firstElementChild.className).toContain('items-start');
  expect(artwork.querySelector('[data-photo-placeholder]')).toBeTruthy();
 });
 test('fixed sheet header is portaled outside scrolling content without a separate material',async()=>{
  const fixedHost=document.createElement('div');document.body.appendChild(fixedHost);
  try {
   const previous=jest.fn(),close=jest.fn();
   await act(async()=>root.render(<WorkflowSheetNavigationProvider onClose={close} headerHost={fixedHost}><WorkflowStepNavigationProvider onBack={previous}><WorkflowHeading title="Select category" subtitle="Northside"/></WorkflowStepNavigationProvider></WorkflowSheetNavigationProvider>));
   expect(host.querySelector('[data-workflow-sheet-header]')).toBeNull();
   const header=fixedHost.querySelector('[data-workflow-sheet-header]');
   expect(header.querySelector('h2').textContent).toBe('Select category');
   expect(header.className).not.toMatch(/bg-|backdrop-blur|sticky/);
   await act(async()=>header.querySelector('[data-sheet-back]').click());expect(previous).toHaveBeenCalledTimes(1);
   await act(async()=>header.querySelector('[data-sheet-close]').click());expect(close).toHaveBeenCalledTimes(1);
  } finally {fixedHost.remove();}
 });
 test('retained hidden parent never leaks its header into a child step and Back restores it',async()=>{
  const fixedHost=document.createElement('div');document.body.appendChild(fixedHost);
  try {
   const close=jest.fn(),previous=jest.fn();
   function Stack(){const [editing,setEditing]=React.useState(false);return <WorkflowSheetNavigationProvider onClose={close} headerHost={fixedHost}><div hidden={editing}><WorkflowHeaderScope hidden={editing}><WorkflowStepNavigationProvider onBack={previous}><WorkflowHeading title="Location and contacts"/><button onClick={()=>setEditing(true)}>Edit phone</button></WorkflowStepNavigationProvider></WorkflowHeaderScope></div>{editing&&<WorkflowStepNavigationProvider onBack={()=>setEditing(false)}><WorkflowHeading title="Change phone"/></WorkflowStepNavigationProvider>}</WorkflowSheetNavigationProvider>}
   await act(async()=>root.render(<Stack/>));
   expect(fixedHost.querySelectorAll('[data-workflow-sheet-header]')).toHaveLength(1);
   await act(async()=>host.querySelector('button').click());
   expect(fixedHost.querySelectorAll('[data-workflow-sheet-header]')).toHaveLength(1);
   expect(fixedHost.querySelector('h2').textContent).toBe('Change phone');
   expect(fixedHost.querySelectorAll('[data-sheet-back]')).toHaveLength(1);
   expect(fixedHost.querySelectorAll('[data-sheet-close]')).toHaveLength(1);
   await act(async()=>fixedHost.querySelector('[data-sheet-back]').click());
   expect(fixedHost.querySelectorAll('[data-workflow-sheet-header]')).toHaveLength(1);
   expect(fixedHost.querySelector('h2').textContent).toBe('Location and contacts');
  } finally {fixedHost.remove();}
 });
 test('wide workflow preserves the side pane without redundant top navigation',async()=>{
  await act(async()=>root.render(<WorkFlowPanel wide onBack={jest.fn()}><WorkflowHeading title="Read details"/></WorkFlowPanel>));
  expect(host.querySelector('[data-hospital-workflow-panel]').dataset.presentation).toBe('side-pane');
  expect(document.body.querySelector('[data-visual-role="workflow-top-back"]')).toBeNull();
 });
 test('only actionable rows have a visible affordance, and focus moves from overview to the side pane',async()=>{
  const click=jest.fn();
  const row=<WorkflowRow label="Standard beds" detail="3 available" onClick={click}/>;
  await act(async()=>root.render(<HospitalWorkflowLayout wide overview={row}/>));
  expect(host.querySelector('[data-focus-surface="active"]')).toBeTruthy();
  const action=host.querySelector('[data-workflow-row-kind="actionable"]');
  expect(action.querySelector('[data-row-chevron]')).toBeTruthy();
  await act(async()=>action.click());expect(click).toHaveBeenCalledTimes(1);
  await act(async()=>root.render(<HospitalWorkflowLayout wide overview={<WorkflowRow label="Standard beds" detail="3 available"/>} panel={<WorkFlowPanel wide/>}/>));
  const context=host.querySelector('[data-focus-surface="context"]');
  expect(context.querySelector('[data-workflow-row-kind="read-only"]').className).toContain('surface-card');
  expect(context.querySelector('button, [data-row-chevron]')).toBeNull();
  // Active detail pane must not flatten safe, meaningful disclosure actions.
  await act(async()=>root.render(<HospitalWorkflowLayout wide overview={row} panel={<WorkFlowPanel wide/>}/>));
  const disclosure=host.querySelector('[data-focus-surface="context"] [data-workflow-row-kind="actionable"]');
  expect(disclosure.querySelector('[data-row-chevron]')).toBeTruthy();
  await act(async()=>disclosure.click());expect(click).toHaveBeenCalledTimes(2);
 });
 test('grouped rows share one surface and preserve real navigation versus read-only facts',async()=>{
  const click=jest.fn();
  await act(async()=>root.render(<WorkflowGroup><WorkflowRow label="A" detail="1" onClick={click}/><WorkflowRow label="B" detail="2"/></WorkflowGroup>));
  const group=host.querySelector('[data-workflow-group]');
  expect(group.className).toContain('surface-card');
  expect(group.querySelectorAll('.surface-card')).toHaveLength(0);
  expect(group.querySelectorAll('[data-row-chevron]')).toHaveLength(1);
  await act(async()=>group.querySelector('button').click());expect(click).toHaveBeenCalledTimes(1);
 });
 test('record and navigation groups never add forward carets, including single rows; inline expansion keeps a down control',async()=>{
  const click=jest.fn();
  for(const family of ['record','navigation']){
    await act(async()=>root.render(<WorkflowGroup family={family}><WorkflowRow label="A" onClick={click}/></WorkflowGroup>));
    expect(host.querySelector('[data-row-chevron]')).toBeNull();
    expect(host.querySelector('button').className).toContain('surface-card');
    await act(async()=>host.querySelector('button').click());
    await act(async()=>root.render(<WorkflowGroup family={family}><WorkflowRow label="A" onClick={click}/><WorkflowRow label="B" onClick={click} disclosure={{description:'Details'}}/></WorkflowGroup>));
    expect(host.querySelector('[data-row-chevron]')).toBeNull();
    const down=host.querySelector('[data-row-disclosure-chevron]');
    expect(down).toBeTruthy();
    await act(async()=>down.closest('button').click());
    expect(down.closest('button').getAttribute('aria-expanded')).toBe('true');
  }
  expect(click).toHaveBeenCalledTimes(2);
 });
 test('group disclosure reads first, exposes intentional edit, and rotates one row at a time',async()=>{
  const edit=jest.fn();
  await act(async()=>root.render(<WorkflowGroup><WorkflowRow label="Features" detail="Not reported" disclosure={{description:'Update listed features',actionLabel:'Edit features'}} onClick={edit}/><WorkflowRow label="Specialties" detail="General care" disclosure={{description:'Update the list'}} onClick={edit}/></WorkflowGroup>));
  const rows=host.querySelectorAll('[data-workflow-row-disclosure]');
  await act(async()=>rows[0].querySelector('button').click());
  expect(edit).not.toHaveBeenCalled();expect(rows[0].querySelector('button').getAttribute('aria-expanded')).toBe('true');
  expect(rows[0].querySelector('[data-row-chevron]').classList.contains('rotate-90')).toBe(true);
  await act(async()=>rows[1].querySelector('button').click());
  expect(rows[0].querySelector('button').getAttribute('aria-expanded')).toBe('false');
  expect(rows[1].querySelector('button').getAttribute('aria-expanded')).toBe('true');
  await act(async()=>rows[1].querySelectorAll('button')[1].click());expect(edit).toHaveBeenCalledTimes(1);
 });
 test('immutable ID uses the shared copy utility without navigation caret',async()=>{
  const original=Object.getOwnPropertyDescriptor(navigator,'clipboard');
  const writeText=jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
  try {
   await act(async()=>root.render(<WorkflowGroup><WorkflowRow label="Facility ID" detail="HSP-FIX1" copyValue="HSP-FIX1" copyLabel="Copy facility ID"/></WorkflowGroup>));
   const row=host.querySelector('[data-workflow-row-kind="utility"]');
   expect(row.querySelector('[data-row-chevron]')).toBeNull();
   const copy=row.querySelector('button');expect(copy.getAttribute('aria-label')).toBe('Copy facility ID');expect(copy.className).toContain('h-11 w-11');
   await act(async()=>copy.click());expect(writeText).toHaveBeenCalledWith('HSP-FIX1');
  } finally {if(original)Object.defineProperty(navigator,'clipboard',original);else delete navigator.clipboard;}
 });
 test('focused summary uses a differentiated surface without implying it is actionable',async()=>{
  await act(async()=>root.render(<WorkflowRow summary label="Available" detail="3"/>));
  const row=host.querySelector('[data-workflow-row-kind="summary"]');
  expect(row.className).toContain('surface-card');
  expect(row.querySelector('[data-row-chevron]')).toBeNull();expect(row.tagName).toBe('DIV');
 });
 test('a workflow field uses one iVisit surface, with a transparent labelled input',async()=>{
  await act(async()=>root.render(<WorkflowInput id="registration" label="Registration" value="DEMO-101" onChange={jest.fn()}/>));
  const field=host.querySelector('[data-workflow-field]');
  const input=field.querySelector('input');
  expect(field.className).toContain('surface-card');
  expect(field.querySelector('label').htmlFor).toBe(input.id);
  expect(input.value).toBe('DEMO-101');
  expect(input.className).toContain('bg-transparent');
  expect(input.className).toContain('rounded-none');
  expect(input.className).not.toContain('border-');
  expect(field.className).not.toContain('bg-card');
 });
 test('workflow fields generate unique stable label associations when the caller omits an ID',async()=>{
  await act(async()=>root.render(<><WorkflowInput label="Price" value="20" onChange={()=>{}}/><WorkflowInput label="Note" value="Example" onChange={()=>{}}/></>));
  const inputs=[...host.querySelectorAll('input')],labels=[...host.querySelectorAll('label')];
  expect(inputs.every(input=>Boolean(input.id))).toBe(true);
  expect(new Set(inputs.map(input=>input.id)).size).toBe(2);
  expect(labels.map(label=>label.htmlFor)).toEqual(inputs.map(input=>input.id));
  const originalIds=inputs.map(input=>input.id);
  await act(async()=>root.render(<><WorkflowInput label="Price" value="25" onChange={()=>{}}/><WorkflowInput label="Note" value="Updated" onChange={()=>{}}/></>));
  expect([...host.querySelectorAll('input')].map(input=>input.id)).toEqual(originalIds);
 });
 test('input focus is intentional once per entry, not on rerender or review',async()=>{
  const render=(active,value)=>root.render(<WorkflowSheetNavigationProvider><WorkflowHeading compact={active} title={active?'Edit':'Review'}/><WorkflowInput id="first" label="First" focusOnEntry={active} value={value} onChange={()=>{}}/><WorkflowInput id="second" label="Second" value="" onChange={()=>{}}/></WorkflowSheetNavigationProvider>);
  await act(async()=>render(true,'a'));
  const first=host.querySelector('#first'),second=host.querySelector('#second');
  expect(document.activeElement).toBe(first);
  expect(host.querySelector('[data-workflow-sheet-header]').getAttribute('data-sheet-compact')).toBe('true');
  second.focus();
  await act(async()=>render(true,'ab'));
  expect(document.activeElement).toBe(second);
  first.focus();
  await act(async()=>render(false,'ab'));
  expect(document.activeElement).not.toBe(first);
  expect(host.querySelector('[data-workflow-sheet-header]').hasAttribute('data-sheet-compact')).toBe(false);
  await act(async()=>render(true,'ab'));
  expect(document.activeElement).toBe(first);
 });
 test('compact step changes reset scroll without resetting on an ordinary rerender',async()=>{
  const main=document.createElement('main');main.id='main-content';main.scrollTo=jest.fn();document.body.appendChild(main);
  try{
   await act(async()=>root.render(<WorkFlowPanel wide={false} stepKey="edit"><div>Draft</div></WorkFlowPanel>));
   expect(main.scrollTo).toHaveBeenCalledTimes(1);
   await act(async()=>root.render(<WorkFlowPanel wide={false} stepKey="edit"><div>Edited draft</div></WorkFlowPanel>));
   expect(main.scrollTo).toHaveBeenCalledTimes(1);
   await act(async()=>root.render(<WorkFlowPanel wide={false} stepKey="review"><div>Review</div></WorkFlowPanel>));
   expect(main.scrollTo).toHaveBeenCalledTimes(2);
  }finally{main.remove();}
 });
});
