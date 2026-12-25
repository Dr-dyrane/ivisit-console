import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,useLocation} from 'react-router-dom';
import {TapLink} from './TapLink';
const mockAcknowledge=jest.fn();
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:mockAcknowledge})}));
function Route(){return <span>{useLocation().pathname}</span>}
test('preserves a real destination and acknowledges ordinary activation once',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  try {
    mockAcknowledge.mockClear();
    act(()=>root.render(<MemoryRouter><TapLink to="/hospitals">Hospitals</TapLink><Route/></MemoryRouter>));
    const link=host.querySelector('a');
    expect(link.getAttribute('href')).toBe('/hospitals');
    expect(link.dataset.canonTap).toBe('control');
    act(()=>link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0,detail:1})));
    expect(host.querySelector('span').textContent).toBe('/hospitals');
    expect(mockAcknowledge).toHaveBeenCalledTimes(1);
    act(()=>link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0,detail:1,metaKey:true})));
    expect(mockAcknowledge).toHaveBeenCalledTimes(1);
    act(()=>link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:0})));
    expect(mockAcknowledge).toHaveBeenCalledTimes(2);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
