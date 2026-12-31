// Grow a scoped directory without relying on a server's maximum row cap.
// For ordinary lists this is exactly one existing service call. Large
// prefixes use bounded requests and refuse incomplete/duplicate results.
export async function readDirectoryPrefix(readPage, filter={}) {
  const {limit,offset=0}=filter;
  if(offset!==0||!Number.isSafeInteger(limit)||limit<=120)return readPage(filter);
  const first=await readPage({...filter,limit:120,offset:0});
  if(!Array.isArray(first?.data)||!Number.isSafeInteger(first.count)||first.count<0)return first;
  if(first.data.length!==Math.min(120,first.count))throw new Error('Could not load the full list. Try again.');
  let count=first.count;
  const rows=new Map(first.data.map(row=>[row.id,row]));
  for(let start=120;start<Math.min(count,limit);start+=120){
    const size=Math.min(120,limit-start);
    const page=await readPage({...filter,limit:size,offset:start});
    if(!Array.isArray(page?.data)||!Number.isSafeInteger(page.count)||page.count<0||page.data.length!==Math.min(size,Math.max(0,page.count-start)))throw new Error('Could not load the full list. Try again.');
    count=page.count;
    page.data.forEach(row=>rows.set(row.id,row));
  }
  if(rows.size<Math.min(count,limit))throw new Error('The list changed. Try again.');
  return {...first,count,data:[...rows.values()].slice(0,Math.min(count,limit))};
}
