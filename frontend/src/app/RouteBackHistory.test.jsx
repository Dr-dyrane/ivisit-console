import {advanceBackHistory} from './RouteBackHistory';
test('records standalone Map between normal pages and respects POP and forward',()=>{
 let history={entries:[],index:-1};
 const today={key:'a',path:'/'}, map={key:'b',path:'/map'}, request={key:'c',path:'/emergencies'};
 history=advanceBackHistory(history,today,'POP');
 history=advanceBackHistory(history,map,'PUSH');
 history=advanceBackHistory(history,request,'PUSH');
 expect(history.entries[history.index-1]).toEqual(map);
 history=advanceBackHistory(history,map,'POP');
 expect(history.entries[history.index-1]).toEqual(today);
 history=advanceBackHistory(history,request,'POP');
 expect(history.entries[history.index-1]).toEqual(map);
});
