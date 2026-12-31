import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {TabletSupport} from './TabletSupport';
import {TabletHealthNews} from './TabletHealthNews';

const mockRecords=jest.fn();
jest.mock('./TabletCollectionPage',()=>({TabletCollectionPage:({records})=>{mockRecords(records);return null;}}));

test('tablet compact Support and News omit missing dates and preserve known dates',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const old=new Date(2020,0,15,12).toISOString();
  try{
    act(()=>root.render(<TabletSupport tickets={[{id:'s1',subject:'Unknown date',status:'open'},{id:'s2',subject:'Known date',status:'open',updated_at:'invalid',created_at:old}]} stats={{}}/>));
    expect(mockRecords.mock.calls.at(-1)[0].map(record=>record.trailing)).toEqual([null,'Jan 15']);
    act(()=>root.render(<TabletHealthNews articles={[{id:'n1',title:'Unknown date',created_at:'invalid'},{id:'n2',title:'Known date',created_at:old}]} stats={{}}/>));
    expect(mockRecords.mock.calls.at(-1)[0].map(record=>record.trailing)).toEqual([null,'Jan 15']);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
