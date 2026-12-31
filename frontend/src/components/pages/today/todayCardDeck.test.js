import { buildTodayCardDeck, appendCardObservation, buildCardTrend } from './todayCardDeck';
const base = {live:true, emergencyStats:{active:7,pending:3,mine:2},approvalCount:4,visitCount:2,doctorCount:8};
test.each(['admin','org_admin','dispatcher','driver','provider','sponsor','viewer'])('two stable slots for %s across zero/error',roleKind=>{
 const full=buildTodayCardDeck({...base,roleKind});
 expect(full).toHaveLength(2);
 expect(new Set(full.map(x=>x.label)).size).toBe(2);
 for(const patch of [{emergencyStats:{active:0,pending:0,mine:0},approvalCount:0,visitCount:0,doctorCount:0},{live:false}]){
  const cards=buildTodayCardDeck({...base,roleKind,...patch});
  expect(cards.map(x=>x.label)).toEqual(full.map(x=>x.label));
 }
});
test('scope stays honest and never invents history, provider approvals or driver-wide active counts',()=>{
 const admin=buildTodayCardDeck({...base,roleKind:'admin'});
 expect(admin[0]).toMatchObject({value:'7',requestScope:'active',composition:{value:3,total:7,label:'3 to review'}});
 expect(buildTodayCardDeck({...base,roleKind:'org_admin'}).some(c=>c.path==='/verification')).toBe(false);
 expect(buildTodayCardDeck({...base,roleKind:'driver'})[0]).toMatchObject({value:'2',label:'Assigned requests'});
 expect(buildTodayCardDeck({...base,roleKind:'provider',providerType:'pharmacy'}).some(c=>c.path==='/visits')).toBe(false);
 expect(buildTodayCardDeck({...base,roleKind:'org_admin',orgUnlinked:true}).some(c=>c.path==='/emergencies')).toBe(false);
 expect(buildTodayCardDeck({...base,roleKind:'admin',live:false})[0]).toMatchObject({value:'Unavailable',composition:null});
 expect(buildTodayCardDeck({...base,roleKind:'admin',emergencyStats:{active:0,pending:0}})[0]).toMatchObject({value:'0',composition:null});
});
test('microtrend requires three actually observed distinct values in chronological order',()=>{
 let history=[];
 for(const [v,t] of [[7,100],[7,120],[6,130],[4,180]]) history=appendCardObservation(history,v,t);
 expect(history).toHaveLength(3);
 expect(buildCardTrend(history)).toMatchObject({label:'Since opening Today: -3'});
 expect(buildCardTrend(history.slice(0,2))).toBeNull();
 expect(appendCardObservation(history,null,200)).toEqual([]);
});

test.each([[0,0,null],[6,0,0],[6,6,6],[1240,317,317],[6,7,null],[6,null,null]])('exact proportion at boundaries: %s active / %s waiting', (active,pending,expected)=>{
 const cards=buildTodayCardDeck({...base,roleKind:'admin',emergencyStats:{active,pending}});
 expect(cards[0].value).toBe(String(active));
 expect(cards[0].composition?.value ?? null).toBe(expected);
});
test('real rising and falling changes have an honest signed trend, flat/insufficient history is omitted',()=>{
 for(const [values,label] of [[[1,2,4],'+3 since open'],[[4,3,1],'-3 since open']]){
  const samples=values.reduce((history,v,i)=>appendCardObservation(history,v,100+i*100),[]);
  expect(buildCardTrend(samples).shortLabel).toBe(label);
 }
 expect(buildCardTrend([1,1,1].reduce((h,v,i)=>appendCardObservation(h,v,i+100),[]))).toBeNull();
});
