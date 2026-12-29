import {extractPublicGuideSignals} from './publicGuideSignals';
test('provider-bound input contains only fixed public workflow concept codes',()=>{
 const input=extractPublicGuideSignals('Where can I change ambulance staffing for Zaphod Beeblebrox?','fleet');
 expect(input).toEqual({version:1,signals:['find','change','fleet'],activeTopic:'fleet'});
 expect(JSON.stringify(input)).not.toMatch(/Zaphod|Beeblebrox|Where/);
});
test.each(['please do not assign a responder','do not change the hospital','don’t dispatch','refund a payment','delete the facility','save my private name','what is the weather'])('does not submit unsafe or unrelated intent: %s',question=>expect(extractPublicGuideSignals(question)).toBeNull());
test('only static topics are sent, never a supplied reference',()=>{
 expect(extractPublicGuideSignals('find ambulance Unit 1234','private-record')).toEqual({version:1,signals:['find','fleet','dispatch'],activeTopic:'none'});
});
