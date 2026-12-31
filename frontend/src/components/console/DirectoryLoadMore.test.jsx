import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {DirectoryLoadMore} from './DirectoryLoadMore';
jest.mock('@/lib/utils',()=>({cn:(...parts)=>parts.filter(Boolean).join(' ')}),{virtual:true});

test('shows a single append action, never page replacement controls',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const element=document.createElement('div');
  document.body.appendChild(element);
  const root=createRoot(element);
  const load=jest.fn();
  const render=props=>act(()=>root.render(<DirectoryLoadMore {...props} onLoadMore={load}/>));
  const button=()=>element.querySelector('button');
  try{
    render({hasMore:true});
    expect(button().textContent).toBe('Load more');
    act(()=>button().click());
    expect(load).toHaveBeenCalledTimes(1);
    expect(element.textContent).not.toMatch(/next|previous|page \d/i);
    render({hasMore:true,loading:true});
    expect(button().textContent).toBe('Loading more…');
    expect(button().disabled).toBe(true);
    act(()=>button().click());
    expect(load).toHaveBeenCalledTimes(1);
    render({hasMore:true,retry:true});
    expect(button().textContent).toBe('Try again');
    act(()=>button().click());
    expect(load).toHaveBeenCalledTimes(2);
    render({hasMore:false});
    expect(button()).toBeNull();
  }finally{
    act(()=>root.unmount());
    element.remove();
  }
});
