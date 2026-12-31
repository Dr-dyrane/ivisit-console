import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CanonicalDirectoryLayout } from './CanonicalDirectoryLayout';
import { useWorkflowSheetNavigation } from '../mobile/canon/WorkflowSheetNavigation';
const mockViewport = { width: 834, usesCompactNavigation:true };
jest.mock('../../contexts/NavigationContext',()=>({useNavigation:()=>({...mockViewport})}));
jest.mock('../../contexts/LayoutContext',()=>({useLayout:()=>({sidebarWidth:72})}));
jest.mock('../../hooks/useScrollEdgeFade',()=>({useScrollEdgeFade:()=>{}}));

const one={id:'one'}, two={id:'two'};
const Detail=({record})=>{
  const {onClose,onCollapse}=useWorkflowSheetNavigation();
  return <><span data-record>{record?.id}</span><button data-dismiss onClick={onClose||onCollapse}>Dismiss</button></>;
};
describe('canonical Pricing/Fleet tablet directory',()=>{
  let root,node;
  beforeAll(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;});
  beforeEach(()=>{node=document.createElement('div');document.body.appendChild(node);root=createRoot(node);mockViewport.width=834;mockViewport.usesCompactNavigation=true;});
  afterEach(()=>{act(()=>root.unmount());node.remove();});
  const render=(records=[one,two],focused=one,onFocus=jest.fn(),lock={})=>{
    act(()=>root.render(<CanonicalDirectoryLayout name="Test" records={records} focused={focused} onFocus={onFocus} {...lock}
      renderDirectory={(select,active)=><div>{records.map(record=><button key={record.id} data-interactive-row data-mobile-pricing-row={record.id} aria-current={active===record.id||undefined} onClick={()=>select(record)}>{record.id}</button>)}</div>}
      renderDetail={record=><Detail record={record}/>}/>));
  };
  const click=selector=>act(()=>node.querySelector(selector).click());
  const pane=()=>node.querySelector('[data-tablet-detail-pane]');
  const active=()=>node.querySelector('[aria-current="true"]')?.textContent;
  const record=()=>node.querySelector('[data-record]').textContent;
  it('never auto-pushes portrait focus; exact selection closes and returns to unchanged directory',()=>{
    const onFocus=jest.fn();render([one,two],one,onFocus);
    expect(pane().hidden).toBe(true);
    click('[data-mobile-pricing-row="two"]');
    expect(record()).toBe('two');expect(pane().hidden).toBe(false);expect(onFocus).toHaveBeenCalledWith('two');
    click('[data-dismiss]');expect(pane().hidden).toBe(true);
    expect(node.querySelector('[data-tablet-primary-pane]').hidden).toBe(false);
  });
  it('retains an explicit record across the paired width boundary without changing generic lists',()=>{
    render();
    expect(pane().hidden).toBe(true);
    const paired={pairedDirectory:true};
    render([one,two],one,jest.fn(),paired);
    expect(active()).toBe('one');
    click('[data-mobile-pricing-row="two"]');
    mockViewport.usesCompactNavigation=false;
    render([one,two],one,jest.fn(),paired);
    expect(record()).toBe('two');
    expect(node.querySelector('[data-tablet-primary-pane]').hidden).toBe(true);
    mockViewport.usesCompactNavigation=true;
    render([one,two],one,jest.fn(),paired);
    expect(active()).toBe('two');
  });
  it('uses an explicit compact record on mount and clears the handoff on collapse',()=>{
    const onRecordChange=jest.fn();
    render([one,two],one,jest.fn(),{pairedDirectory:true,initialRecordId:'two',onRecordChange});
    expect(record()).toBe('two');
    click('[data-dismiss]');
    expect(onRecordChange).toHaveBeenCalledWith(null);
    click('[data-mobile-pricing-row="one"]');
    expect(onRecordChange).toHaveBeenLastCalledWith('one');
  });
  it('pins a locked record even when directory results change and blocks another selection',()=>{
    mockViewport.width=1194;
    const onFocus=jest.fn();
    render([one,two],one,onFocus,{detailLocked:true,lockedRecord:one});
    expect(node.querySelector('[data-tablet-primary-pane]').hasAttribute('inert')).toBe(true);
    click('[data-mobile-pricing-row="two"]');expect(record()).toBe('one');expect(onFocus).not.toHaveBeenCalled();
    render([two],two,onFocus,{detailLocked:true,lockedRecord:one});expect(record()).toBe('one');
    click('[data-dismiss]');expect(pane().hidden).toBe(false);
    render([two],two,onFocus);expect(record()).toBe('two');
  });
  it('split collapse, same-record reopen and changed filter keep exact context',()=>{
    mockViewport.width=1194;mockViewport.usesCompactNavigation=false;
    render();expect(node.querySelector('[data-tablet-canonical-layout]').dataset.tabletCanonicalLayout).toBe('split');expect(active()).toBe('one');
    click('[data-mobile-pricing-row="two"]');expect(record()).toBe('two');
    click('[data-dismiss]');expect(pane().hidden).toBe(true);expect(active()).toBeUndefined();
    click('[data-mobile-pricing-row="two"]');expect(pane().hidden).toBe(false);expect(active()).toBe('two');
    render([one]);expect(record()).toBe('one');expect(active()).toBe('one');
  });
});
