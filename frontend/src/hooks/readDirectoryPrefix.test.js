import {readDirectoryPrefix} from './readDirectoryPrefix';
const fakeRead=(count)=>jest.fn(async({offset=0,limit})=>({data:Array.from({length:Math.min(limit,Math.max(0,count-offset))},(_,i)=>({id:String(i+offset+1)})),count,stats:{count}}));
it('uses one original scoped read within the normal window',async()=>{
 const read=fakeRead(90);const filter={offset:0,limit:40,search:'care',org:'scope'};
 const result=await readDirectoryPrefix(read,filter);expect(read).toHaveBeenCalledWith(filter);expect(result.data).toHaveLength(40);
});
it('keeps the original query scope and contiguous records beyond a single read cap',async()=>{
 const read=fakeRead(300);const result=await readDirectoryPrefix(read,{offset:0,limit:260,search:'care',org:'scope'});
 expect(result.data.map(x=>Number(x.id))).toEqual(Array.from({length:260},(_,i)=>i+1));
 expect(read.mock.calls.map(([x])=>[x.offset,x.limit])).toEqual([[0,120],[120,120],[240,20]]);
 expect(read.mock.calls.every(([x])=>x.org==='scope'&&x.search==='care')).toBe(true);
});
it('never signals a successful complete prefix when a later read is incomplete',async()=>{
 const read=fakeRead(300);read.mockImplementationOnce(async()=>({data:[],count:300}));
 await expect(readDirectoryPrefix(read,{offset:0,limit:260})).rejects.toThrow('Could not load the full list');
});
