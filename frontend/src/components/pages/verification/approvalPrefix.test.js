import {fetchApprovalPrefix} from './approvalPrefix';

const makeQueue=(count)=>jest.fn(async({page,limit,...rest})=>{
 const offset=(page-1)*limit;
 return {data:Array.from({length:Math.max(0,Math.min(limit,count-offset))},(_,i)=>({id:String(offset+i+1)})),stats:{pending:count},pagination:{total:count,page,limit},filters:rest};
});
test('Load more grows the existing approval prefix rather than replacing the first page',async()=>{
 const read=makeQueue(29),filters={status:'pending',search:'care',orderDirection:'desc'};
 const first=await fetchApprovalPrefix(read,filters,1,12);
 const next=await fetchApprovalPrefix(read,filters,2,12);
 expect(first.data).toHaveLength(12);
 expect(next.data).toHaveLength(24);
 expect(next.data.slice(0,12)).toEqual(first.data);
 expect(read).toHaveBeenLastCalledWith({...filters,page:1,limit:24});
 expect((await fetchApprovalPrefix(read,filters,3,12)).data).toHaveLength(29);
});
test('large queues use bounded scoped requests and never skip rows',async()=>{
 const read=makeQueue(149),filters={status:'all',providerType:'driver',orderDirection:'asc'};
 const data=await fetchApprovalPrefix(read,filters,13,12);
 expect(data.data.map(x=>Number(x.id))).toEqual(Array.from({length:149},(_,i)=>i+1));
 expect(read.mock.calls.every(([q])=>q.providerType==='driver'&&q.status==='all'&&q.limit<=120)).toBe(true);
});
test('an incomplete or shifted prefix cannot masquerade as all loaded',async()=>{
 const read=jest.fn().mockResolvedValue({data:[{id:'1'}],pagination:{total:40},stats:{}});
 await expect(fetchApprovalPrefix(read,{},2,12)).rejects.toThrow('Approval list incomplete');
});
