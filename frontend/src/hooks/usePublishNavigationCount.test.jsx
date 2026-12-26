import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {NavigationMetricsContext} from '../contexts/NavigationMetricsContext';
import {usePublishNavigationCount} from './usePublishNavigationCount';
test('principal switch never republishes the prior projection; fresh loading cycle permits exact zero',async()=>{
 const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const publishA=jest.fn(),publishB=jest.fn();
 const Probe=({value,ready})=>{usePublishNavigationCount('/hospitals',value,ready);return null;};
 const render=(scope,publish,value,ready)=>act(async()=>root.render(
   <NavigationMetricsContext.Provider value={{adaptiveScope:scope,publishNavigationCount:publish}}>
     <Probe value={value} ready={ready}/>
   </NavigationMetricsContext.Provider>));
 await render('demo-a',publishA,7,true);
 expect(publishA).toHaveBeenCalledWith('/hospitals',7);
 await render('live-b',publishB,7,true);
 expect(publishB).not.toHaveBeenCalled();
 await render('live-b',publishB,7,false);
 await render('live-b',publishB,0,true);
 expect(publishB).toHaveBeenCalledWith('/hospitals',0);
 await render('live-b',publishB,null,true);
 expect(publishB).toHaveBeenCalledWith('/hospitals',null);
 await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
