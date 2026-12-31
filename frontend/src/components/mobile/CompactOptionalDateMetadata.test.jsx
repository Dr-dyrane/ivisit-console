import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileSupportTicketRow} from './support/MobileSupportTicketsView';
import {MobileHealthNewsRow} from './health-news/MobileHealthNewsList';
jest.mock('../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

describe('optional dates on compact Support and News records',()=>{
  let host,root;
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
  afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  const old=new Date(2020,0,15,12).toISOString();
  test.each([null,'malformed'])('missing or malformed optional date %s leaves no placeholder',date=>{
    act(()=>root.render(<><MobileSupportTicketRow ticket={{id:'s',subject:'Demo ticket',status:'open',updated_at:date}} onOpen={()=>{}}/><MobileHealthNewsRow article={{id:'n',title:'Demo article',created_at:date}} onOpen={()=>{}}/></>));
    expect(host.querySelectorAll('[data-row-trailing-value]')).toHaveLength(0);
    expect(host.textContent).not.toMatch(/Unknown time|Invalid Date/);
  });
  test('valid creation fallback and published date retain readable trailing values and exact accessible timestamps',()=>{
    act(()=>root.render(<><MobileSupportTicketRow ticket={{id:'s',subject:'Demo ticket',status:'open',updated_at:'malformed',created_at:old}} onOpen={()=>{}}/><MobileHealthNewsRow article={{id:'n',title:'Demo article',created_at:old}} onOpen={()=>{}}/></>));
    expect([...host.querySelectorAll('[data-row-trailing-value]')].map(el=>el.textContent)).toEqual(['Jan 15','Jan 15']);
    expect(host.querySelector('[data-mobile-support-row]').getAttribute('aria-label')).toContain(new Date(old).toLocaleString());
    expect(host.querySelector('[data-mobile-health-news-row]').getAttribute('aria-label')).toContain(new Date(old).toLocaleString());
  });
});
