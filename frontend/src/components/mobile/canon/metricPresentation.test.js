import {splitTodayCount,TODAY_SIGNAL_INK} from './metricPresentation';
it.each([['3 requests to review','3','requests to review'],['541 records','541','records'],['0','0',''],['Clear',null,'Clear'],['Unavailable',null,'Unavailable'],['Ask admin',null,'Ask admin']])('preserves exact operational facts in %s',(source,count,label)=>{
 expect(splitTodayCount(source)).toEqual({count,label});
});
it('uses semantic identity without inventing status or replacing the canvas',()=>{
 expect(TODAY_SIGNAL_INK.danger).toBe('text-destructive');
 expect(TODAY_SIGNAL_INK.primary).toContain('text-sky');
 expect(Object.values(TODAY_SIGNAL_INK).every(ink=>!ink.includes('bg-'))).toBe(true);
});
