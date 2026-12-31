import {armIviVoiceEntry,consumeIviVoiceEntry,setIviVoiceMuted} from './iviVoiceEntry';
beforeEach(()=>setIviVoiceMuted(false));
test('direct load has no grant; only trusted primary gesture arms one entry',()=>{
 expect(consumeIviVoiceEntry()).toBe(false);armIviVoiceEntry({isTrusted:false,button:0});expect(consumeIviVoiceEntry()).toBe(false);
 armIviVoiceEntry({isTrusted:true,button:0,metaKey:true});expect(consumeIviVoiceEntry()).toBe(false);
 armIviVoiceEntry({isTrusted:true,button:0});expect(consumeIviVoiceEntry()).toBe(true);expect(consumeIviVoiceEntry()).toBe(false);
});
test('explicit stop revokes an armed entry until the person turns Ivi back on',()=>{
 armIviVoiceEntry({isTrusted:true,button:0});setIviVoiceMuted(true);expect(consumeIviVoiceEntry()).toBe(false);
 armIviVoiceEntry({isTrusted:true,button:0});expect(consumeIviVoiceEntry()).toBe(false);setIviVoiceMuted(false);armIviVoiceEntry({isTrusted:true,button:0});expect(consumeIviVoiceEntry()).toBe(true);
});
