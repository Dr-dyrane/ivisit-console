import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {OverviewGroup,GroupedList} from './GroupedList';
jest.mock('./Tap',()=>({TapCard:({children,...props})=><button {...props}>{children}</button>,TapButton:require('react').forwardRef(({children,...props},ref)=><button ref={ref} {...props}>{children}</button>)}));
jest.mock('../../../utils/revealDisclosure',()=>({revealDisclosure:jest.fn()}));
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

test('shows four records plus disclosure initially, expands only its own group and folds without losing other groups',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'),root=createRoot(host);
  document.body.append(host);
  const items=Array.from({length:8},(_,i)=>({id:i+1,title:'Record '+(i+1)}));
  const render=item=><button>{item.title}</button>;
  try {
    act(()=>root.render(<><OverviewGroup label="Recent searches" items={items} render={render}/><OverviewGroup label="Trending" items={items} render={render}/></>));
    const group=host.querySelector('[data-overview-group="Recent searches"]');
    const trending=host.querySelector('[data-overview-group="Trending"]');
    const rows=node=>node.querySelectorAll('[data-overview-row]');
    expect(rows(group)).toHaveLength(4);
    expect(rows(trending)).toHaveLength(4);
    const toggle=group.querySelector('[aria-expanded]');
    expect(toggle.textContent).toBe('Show 4 more');
    expect(toggle.previousElementSibling.hasAttribute('data-overview-row')).toBe(true);
    act(()=>group.querySelector('[aria-expanded]').click());
    expect(rows(group)).toHaveLength(8);
    expect(rows(trending)).toHaveLength(4);
    expect(group.querySelector('[aria-expanded]').getAttribute('aria-expanded')).toBe('true');
    act(()=>group.querySelector('[aria-expanded]').click());
    expect(rows(group)).toHaveLength(4);
    expect(group.querySelector('[aria-expanded]').getAttribute('aria-expanded')).toBe('false');
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});


test('five records need no disclosure; six cap to four plus Show 2 more',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
  const items=Array.from({length:6},(_,i)=>({id:i,title:'Record '+i}));
  const render=item=><button>{item.title}</button>;
  const show=records=>act(()=>root.render(<OverviewGroup label="Directory" items={records} render={render}/>));
  try{
    show(items.slice(0,5));expect(host.querySelectorAll('[data-overview-row]')).toHaveLength(5);expect(host.querySelector('[aria-expanded]')).toBeNull();
    show(items);expect(host.querySelectorAll('[data-overview-row]')).toHaveLength(4);expect(host.querySelector('[aria-expanded]').textContent).toBe('Show 2 more');
    act(()=>host.querySelector('[aria-expanded]').click());expect(host.querySelectorAll('[data-overview-row]')).toHaveLength(6);expect(host.querySelector('[aria-expanded]').textContent).toBe('Show less');
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('selected record follows changes into overflow and bulk selections cannot be hidden',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
  const items=Array.from({length:8},(_,i)=>({id:i,title:'Record '+i}));
  const render=item=><button>{item.title}</button>;
  const show=ids=>act(()=>root.render(<OverviewGroup label="Directory" items={items} render={render} isPinned={item=>ids.includes(item.id)}/>));
  const displayed=()=>[...host.querySelectorAll('[data-overview-row] button')].map(node=>node.textContent);
  try{
    show([7]);expect(displayed()).toEqual(['Record 0','Record 1','Record 2','Record 7']);
    act(()=>host.querySelector('[aria-expanded]').click());expect(displayed()).toHaveLength(8);
    act(()=>host.querySelector('[aria-expanded]').click());expect(displayed()).toEqual(['Record 0','Record 1','Record 2','Record 7']);
    show([3,4,5,6,7]);expect(displayed()).toHaveLength(8);expect(host.querySelector('[aria-expanded]')).toBeNull();
    show([6]);expect(displayed()).toEqual(['Record 0','Record 1','Record 2','Record 6']);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});


test('mobile appointment disclosure keeps the nearest four upcoming records visible; generic order stays unchanged',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
  const items=[6,1,4,2,5,3].map(offset=>({id:offset,date:new Date(Date.now()+offset*86400000),status:'scheduled'}));
  const show=upcomingFirst=>act(()=>root.render(<GroupedList items={items} getDate={item=>item.date} getStatus={item=>item.status} upcomingFirst={upcomingFirst} renderRow={item=><button>Slot {item.id}</button>}/>));
  const visible=()=>[...host.querySelectorAll('[data-overview-group="Upcoming"] [data-overview-row] button')].map(node=>node.textContent);
  try {
    show(false);expect(visible()).toEqual(['Slot 6','Slot 5','Slot 4','Slot 3']);
    show(true);expect(visible()).toEqual(['Slot 1','Slot 2','Slot 3','Slot 4']);
    const toggle=host.querySelector('[aria-expanded]');expect(toggle.textContent).toBe('Show 2 more');
    act(()=>toggle.click());expect(visible()).toEqual(['Slot 1','Slot 2','Slot 3','Slot 4','Slot 5','Slot 6']);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
