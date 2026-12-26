import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useSearchDraft, SEARCH_DEBOUNCE_MS} from './useSearchDraft';

test('a pending search commits once with current callback despite continuous parent rerenders',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  jest.useFakeTimers();
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const commit=jest.fn();let edit;
  function Harness({revision,search=''}){const [draft,setDraft]=useSearchDraft(search,value=>commit(value,revision)); edit=setDraft;return <span>{draft}</span>}
  try{
    await act(async()=>root.render(<Harness revision={0}/>));
    await act(async()=>edit('REQ-1'));
    for(let i=1;i<=3;i++) {await act(async()=>{jest.advanceTimersByTime(90);root.render(<Harness revision={i}/>)});expect(commit).not.toHaveBeenCalled()}
    await act(async()=>jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS-270));expect(commit).toHaveBeenCalledTimes(1);expect(commit).toHaveBeenCalledWith('REQ-1',3);
    await act(async()=>root.render(<Harness revision={4} search="REQ-1"/>));await act(async()=>jest.advanceTimersByTime(500));expect(commit).toHaveBeenCalledTimes(1);
  }finally{await act(async()=>root.unmount());host.remove();jest.useRealTimers();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
