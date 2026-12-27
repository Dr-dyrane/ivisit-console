import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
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
test('map back uses the actual previous route and shared caret with destination label',()=>{
 render(<App path="/emergencies"/>);
 fireEvent.click(screen.getByText('Open map'));
 const back=screen.getByRole('button',{name:'Go back'});
 expect(back.textContent).toBe('Requests');
 expect(back.className).not.toContain('chrome-glass');
 fireEvent.click(back);
 expect(screen.getByRole('heading',{name:'Requests'})).toBeTruthy();
});
test('direct map entry returns safely home',()=>{
 render(<App path="/map"/>);
 const back=screen.getByRole('button',{name:'Go back'});
 expect(back.textContent).toBe('Home');
 fireEvent.click(back);
 expect(screen.getByRole('heading',{name:'Home'})).toBeTruthy();
});
