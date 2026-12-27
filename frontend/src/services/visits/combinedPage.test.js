import {readCombinedVisitPage,visitSourceMode} from './combinedPage';
const row=(id,updated_at)=>({id,updated_at});
const history={count:3,visits:[row('h3','2026-12-03'),row('h2','2026-12-02'),row('h1','2026-12-01')],stats:{total:3,completed:3,today:1}};
const appointments={count:2,visits:[row('a4','2026-12-04'),row('a2','2026-12-02')],stats:{total:2,scheduled:2,today:1}};
const options={range:{start:0,end:2},filters:{search:'a'},sortConfig:{key:'updated_at',direction:'desc'}};
it('merges scoped readers in exact updated order and sums disjoint counts',async()=>{
 const h=jest.fn().mockResolvedValue(history),a=jest.fn().mockResolvedValue(appointments);
 const result=await readCombinedVisitPage({readHistory:h,readAppointments:a,options,compact:false});
 expect(result.visits.map(x=>x.id)).toEqual(['a4','h3','a2']);
 expect(result.count).toBe(5);expect(result.stats).toMatchObject({total:5,completed:3,scheduled:2,today:2});
 expect(a).toHaveBeenCalledWith(expect.objectContaining({compact:true,range:{start:0,end:2}}));
});
it('gives both sources room in compact view and rejects a failed source',async()=>{
 const result=await readCombinedVisitPage({readHistory:async()=>history,readAppointments:async()=>appointments,options,compact:true});
 expect(result.visits.map(x=>x.id)).toEqual(['a4','h3','a2']);
 await expect(readCombinedVisitPage({readHistory:async()=>history,readAppointments:async()=>{throw Error('denied')},options,compact:true})).rejects.toThrow('denied');
});
it('does not activate scheduled reads for disabled roles and honors category and type filters',()=>{
 expect(visitSourceMode({},false)).toBe('all');
 expect(visitSourceMode({})).toBe('combined');
 expect(visitSourceMode({record_source:['scheduled']})).toBe('scheduled');
 expect(visitSourceMode({record_source:['history']})).toBe('all');
 expect(visitSourceMode({care_mode:['in_person']})).toBe('scheduled');
 expect(visitSourceMode({visit_type:['Emergency']})).toBe('all');
});
