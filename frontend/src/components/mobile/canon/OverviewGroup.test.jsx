import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {OverviewGroup} from './GroupedList';
jest.mock('./Tap',()=>({TapCard:({children,...props})=><button {...props}>{children}</button>,TapButton:require('react').forwardRef(({children,...props},ref)=><button ref={ref} {...props}>{children}</button>)}));
jest.mock('../../../utils/revealDisclosure',()=>({revealDisclosure:jest.fn()}));
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

test('shows five records initially, expands only its own group and folds without losing other groups',()=>{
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
    expect(rows(group)).toHaveLength(5);
    expect(rows(trending)).toHaveLength(5);
    act(()=>group.querySelector('[aria-expanded]').click());
    expect(rows(group)).toHaveLength(8);
    expect(rows(trending)).toHaveLength(5);
    expect(group.querySelector('[aria-expanded]').getAttribute('aria-expanded')).toBe('true');
    act(()=>group.querySelector('[aria-expanded]').click());
    expect(rows(group)).toHaveLength(5);
    expect(group.querySelector('[aria-expanded]').getAttribute('aria-expanded')).toBe('false');
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
