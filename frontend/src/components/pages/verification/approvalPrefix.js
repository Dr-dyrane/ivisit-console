// Approval records can change while a reviewer is looking at them. Refresh
// the complete loaded prefix, rather than retaining stale decisions from an
// older offset. Most queues need one small request. Very long queues are
// read in bounded chunks through the existing scoped service.
export async function fetchApprovalPrefix(fetchQueue, filters, page, pageSize) {
  const wanted = Math.max(1,page) * pageSize;
  const firstLimit = Math.min(wanted, pageSize * 10);
  const first = await fetchQueue({...filters,page:1,limit:firstLimit});
  let total = first.pagination.total;
  if (!Number.isInteger(total) || total < 0 || first.data.length < Math.min(total,firstLimit)) {
    throw new Error('Approval list incomplete');
  }
  const rows = new Map(first.data.map(item=>[item.id,item]));
  for(let offset=firstLimit;offset<Math.min(total,wanted);offset+=pageSize) {
    const part=await fetchQueue({...filters,page:offset/pageSize+1,limit:pageSize});
    total=part.pagination.total;
    if (!Number.isInteger(total)||total<0||part.data.length<Math.min(pageSize,Math.max(0,total-offset))) {
      throw new Error('Approval list incomplete');
    }
    part.data.forEach(item=>rows.set(item.id,item));
  }
  if(rows.size < Math.min(total,wanted)) throw new Error('Approval list changed while loading');
  return {...first,data:[...rows.values()].slice(0,Math.min(total,wanted)),pagination:{...first.pagination,total}};
}
