import { readNativeSupportNews, supportNewsFixtureCount } from './nativeSupportNewsFixture';
const actor={id:'fictional-owner',role:'org_admin',organization_id:'fictional-org'};
const req=(table,query='',method='GET')=>new Request('https://console-demo.invalid/rest/v1/'+table+query,{method});
test('opt-in fixture accepts only explicit test sizes',()=>{
 expect(supportNewsFixtureCount(undefined)).toBeNull();
 expect(supportNewsFixtureCount(12)).toBe(12);
 expect(supportNewsFixtureCount(0)).toBe(0);
 expect(supportNewsFixtureCount(999)).toBeNull();
});
test('exact published scope and count-only response excludes drafts',async()=>{
 const response=readNativeSupportNews(actor,req('health_news','?published=eq.true&limit=1'),12);
 expect(response.headers.get('Content-Range')).toBe('0-0/12');
 expect(await response.json()).toHaveLength(1);
 const head=readNativeSupportNews(actor,req('health_news','?published=eq.true&category=eq.medical','HEAD'),12);
 expect(head.headers.get('Content-Range')).toBe('0-7/8');
 expect(await head.text()).toBe('');
 expect(readNativeSupportNews({...actor,role:'provider'},req('health_news'),1).status).toBe(403);
});
test('own ticket scope cannot include another owner, fixture is read-only',async()=>{
 const response=readNativeSupportNews(actor,req('support_tickets','?status=eq.open'),12);
 const rows=await response.json();
 expect(rows).toHaveLength(8);
 expect(rows.every(r=>r.user_id===actor.id)).toBe(true);
 expect(readNativeSupportNews(actor,req('support_tickets','','POST'),1)).toBeNull();
 expect(readNativeSupportNews(actor,req('payments'),1)).toBeNull();
});
