import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {FilterSheet} from './FilterSheet';
import {Check} from 'lucide-react';
jest.mock('../../hooks/useBreakpoint',()=>({useBreakpoint:()=>({isTablet:false,usesCompactNavigation:true})}));
jest.mock('../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({workflow})=><div role="dialog">{workflow}</div>}));
jest.mock('../mobile/canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:({title})=><h2>{title}</h2>}));
jest.mock('../mobile/canon/WorkflowTapButton',()=>({WorkflowTapButton:({children,...props})=><button {...props}>{children}</button>}));
jest.mock('../mobile/canon/Tap',()=>({TapCard:({children,...props})=><button {...props}>{children}</button>,TapButton:({children,...props})=><button {...props}>{children}</button>}));
jest.mock('../console/WorkspaceStage',()=>({DetailRailActions:({children})=><div>{children}</div>}));
const schema=[{key:'status',type:'select',label:'Status',options:[{value:'all',label:'All'},{value:'pending',label:'Pending',icon:Check}]}];
describe('filter selection behavior',()=>{
 let host,root;
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host)});
 afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT});
 const render=(props)=>act(()=>root.render(<FilterSheet isOpen isMobile initialValues={{status:'all'}} filterSchema={schema} onOpenChange={()=>{}} {...props}/>));
 it('opens the legacy select without crashing when options have optional icons',()=>{
   render({onApply:jest.fn()});expect(host.querySelector('input[value=all]').checked).toBe(true);expect(host.querySelector('input[value=pending]')).not.toBeNull();
 });
 it('renders a canonical select even without icons and applies the selected value',()=>{
   const onApply=jest.fn();render({workflowPresentation:true,onApply,filterSchema:[{...schema[0],options:schema[0].options.map(({icon,...option})=>option)}]});
   const pending=host.querySelector('[aria-label=Pending]');expect(pending.getAttribute('aria-checked')).toBe('false');act(()=>pending.click());expect(pending.getAttribute('aria-checked')).toBe('true');act(()=>[...host.querySelectorAll('button')].find(el=>el.textContent==='Apply').click());expect(onApply).toHaveBeenCalledWith({status:'pending'});
 });
 it('normalizes a legacy scalar status into a multi-select without losing the value',()=>{
   const onApply=jest.fn();render({workflowPresentation:true,onApply,filterSchema:[{...schema[0],type:'multiselect'}]});expect(host.querySelector('[aria-label=All]').getAttribute('aria-checked')).toBe('true');act(()=>host.querySelector('[aria-label=Pending]').click());act(()=>[...host.querySelectorAll('button')].find(el=>el.textContent==='Apply').click());expect(onApply).toHaveBeenCalledWith({status:['all','pending']});
 });
 it('retains domain-specific text filters in canonical workflow but omits duplicate page Search',()=>{
   const onApply=jest.fn();
   render({workflowPresentation:true,onApply,initialValues:{search:'existing',type:'Basic'},filterSchema:[
      {key:'search',type:'text',label:'Search',placeholder:'Search policies...'},
      {key:'type',type:'text',label:'Plan type',placeholder:'Basic, Gold, PPO...'}
   ]});
   expect(host.querySelector('[placeholder="Search policies..."]')).toBeNull();
   const input=host.querySelector('input[aria-label="Plan type"]');
   expect(input.value).toBe('Basic');
   act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Gold');input.dispatchEvent(new Event('input',{bubbles:true}));});
   act(()=>[...host.querySelectorAll('button')].find(el=>el.textContent==='Apply').click());
   expect(onApply).toHaveBeenCalledWith({search:'existing',type:'Gold'});
 });

});
