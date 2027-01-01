import React,{act,useRef,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {usePagination} from './usePagination';
import {useScrollResetOnPage} from './useListKeyboardNav';

let host,root,current,viewport,scrollTo;
function Harness({accumulates}){
  const pagination=usePagination(4,{accumulates});
  const listScrollRef=useRef(null);
  const attach=useCallback(node=>{
    listScrollRef.current=node;
    if(node){viewport=node;node.scrollTo=scrollTo;}
  },[]);
  useScrollResetOnPage(listScrollRef,pagination.accumulates ? pagination.scopeRevision : pagination.currentPage);
  current=pagination;
  return <div ref={attach}/>;
}
function mount(accumulates){
  act(()=>root.render(<Harness accumulates={accumulates}/>));
  act(()=>current.setTotalCount(10));
  scrollTo.mockClear();
}
beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');root=createRoot(host);
  scrollTo=jest.fn(({top})=>{viewport.scrollTop=top;});
});
afterEach(()=>{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
test('accumulating load more grows bounded prefix without scroll reset, ending at final page',()=>{
  mount(true);
  viewport.scrollTop=180;
  expect(current.loadLimit).toBe(4);
  act(()=>current.loadMore());
  expect(current.currentPage).toBe(2);
  expect(current.loadLimit).toBe(8);
  expect(viewport.scrollTop).toBe(180);
  expect(scrollTo).not.toHaveBeenCalled();
  act(()=>current.loadMore());
  expect(current.currentPage).toBe(3);
  expect(current.loadLimit).toBe(12);
  expect(current.hasMore).toBe(false);
  act(()=>current.loadMore());
  expect(current.currentPage).toBe(3);
  expect(scrollTo).not.toHaveBeenCalled();
});
test('scope reset on expanded prefix or page one resets exactly once and clears accumulated limit',()=>{
  mount(true);
  act(()=>current.loadMore());
  const previous=current.scopeRevision;
  viewport.scrollTop=240;
  act(()=>current.resetPagination());
  expect(current.currentPage).toBe(1);
  expect(current.loadLimit).toBe(4);
  expect(current.scopeRevision).toBe(previous+1);
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(scrollTo).toHaveBeenLastCalledWith({top:0});
  expect(viewport.scrollTop).toBe(0);
  viewport.scrollTop=90;
  act(()=>current.resetPagination());
  expect(current.scopeRevision).toBe(previous+2);
  expect(scrollTo).toHaveBeenCalledTimes(2);
  expect(viewport.scrollTop).toBe(0);
});
test('ordinary page changes retain top reset and correct query range',()=>{
  mount(false);
  viewport.scrollTop=160;
  act(()=>current.nextPage());
  expect(current.paginationRange).toEqual({start:4,end:7});
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(viewport.scrollTop).toBe(0);
  viewport.scrollTop=90;
  act(()=>current.prevPage());
  expect(current.paginationRange).toEqual({start:0,end:3});
  expect(scrollTo).toHaveBeenCalledTimes(2);
  expect(viewport.scrollTop).toBe(0);
  act(()=>current.prevPage());
  expect(scrollTo).toHaveBeenCalledTimes(2);
});
