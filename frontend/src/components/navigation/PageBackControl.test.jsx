import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route,useNavigate} from 'react-router-dom';
import {RouteBackHistoryProvider} from '../../app/RouteBackHistory';
import {PageBackControl} from './PageBackControl';

function Requests(){
 const navigate=useNavigate();
 return <><h1>Requests</h1><button onClick={()=>navigate('/map')}>Open map</button></>;
}
function Map(){return <><h1>Live Map</h1><PageBackControl className="app-map-back"/></>;}
const App=({path})=><MemoryRouter initialEntries={[path]}><RouteBackHistoryProvider><Routes>
 <Route path="/" element={<h1>Home</h1>}/><Route path="/emergencies" element={<Requests/>}/><Route path="/map" element={<Map/>}/>
</Routes></RouteBackHistoryProvider></MemoryRouter>;
let container,root;
beforeAll(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;});
beforeEach(()=>{container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);});
afterEach(()=>{act(()=>root.unmount());container.remove();});
const render=element=>act(()=>root.render(element));
const click=element=>act(()=>element.click());
const backButton=()=>container.querySelector('button[aria-label="Go back"]');
test('map back uses actual history and shared icon-only return affordance',()=>{
 render(<App path="/emergencies"/>);
 click(container.querySelector('button'));
 const back=backButton();
 expect(back.textContent).toBe('');expect(back.title).toBe('Back');expect(back.querySelector('svg')).not.toBeNull();
 expect(back.className).not.toContain('chrome-glass');
 click(back);
 expect(container.querySelector('h1').textContent).toBe('Requests');
});
test('direct map entry returns safely home',()=>{
 render(<App path="/map"/>);
 const back=backButton();
 expect(back.textContent).toBe('');expect(back.title).toBe('Back');
 click(back);
 expect(container.querySelector('h1').textContent).toBe('Home');
});
