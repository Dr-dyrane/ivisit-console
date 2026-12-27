import {invitationVisible,INVITATION_LIFESPAN,TODAY_WINDOW,readInvitation,writeInvitation,snoozeTodayInvitation,reconcileSetupInvitation} from './todayInvitation';
test('invitations expire and snooze without affecting stored guide or other users',()=>{
 const now=1000000,base={firstSeen:now};
 expect(invitationVisible(base,'guide',now+INVITATION_LIFESPAN.guide-1)).toBe(true);
 expect(invitationVisible(base,'guide',now+INVITATION_LIFESPAN.guide)).toBe(false);
 expect(invitationVisible(base,'setup',now+INVITATION_LIFESPAN.guide)).toBe(true);
 expect(invitationVisible({...base,snoozedUntil:now+100},'setup',now+50)).toBe(false);
 expect(invitationVisible({...base,snoozedUntil:now+100},'setup',now+100)).toBe(true);
 const snoozed=snoozeTodayInvitation(base,now);
 expect(invitationVisible(snoozed,'setup',now+TODAY_WINDOW-1)).toBe(false);
 expect(invitationVisible(snoozed,'setup',now+TODAY_WINDOW)).toBe(true);
 expect(invitationVisible(snoozed,'guide',now+TODAY_WINDOW)).toBe(true);
 const live=JSON.stringify(['live','a','admin']),demo=JSON.stringify(['demo','a','admin']),other=JSON.stringify(['live','b','admin']);
 writeInvitation(live,'guide',base);
 expect(readInvitation(live,'guide')).toEqual(base);
 expect(readInvitation(live,'setup')).toBeNull();
 expect(readInvitation(demo,'guide')).toBeNull();
 expect(readInvitation(other,'guide')).toBeNull();
 localStorage.clear();sessionStorage.clear();
});

test('a new confirmed requirement renews setup lifespan but respects the current Today window',()=>{
 const now=1000000,old={firstSeen:now-INVITATION_LIFESPAN.setup,requirements:{phone:'complete',beds:'todo'},snoozedUntil:now+TODAY_WINDOW};
 const newRequirement=reconcileSetupInvitation(old,{phone:'todo',beds:'todo'},now);
 expect(newRequirement.firstSeen).toBe(now);
 expect(invitationVisible(newRequirement,'setup',now+TODAY_WINDOW-1)).toBe(false);
 expect(invitationVisible(newRequirement,'setup',now+TODAY_WINDOW)).toBe(true);
 const completed=reconcileSetupInvitation(newRequirement,{phone:'complete'},now+1);
 expect(completed.firstSeen).toBe(now);
 expect(completed.requirements.beds).toBe('todo');
 expect(reconcileSetupInvitation(completed,{phone:'complete'},now+2)).toBe(completed);
});
test('legacy preview dismissal recovers after the first Today window',()=>{
 const scope=JSON.stringify(['demo','legacy','admin']),now=1000000;
 writeInvitation(scope,'setup',{firstSeen:now,dismissed:true});
 expect(invitationVisible(readInvitation(scope,'setup'),'setup',now+TODAY_WINDOW-1)).toBe(false);
 expect(invitationVisible(readInvitation(scope,'setup'),'setup',now+TODAY_WINDOW)).toBe(true);
 sessionStorage.clear();
});

test('explicit guide deferral shares the 24-hour snooze without changing setup',()=>{
 const {deferTodayInvitation}=require('./todayInvitation');
 const scope=JSON.stringify(['demo','defer','org_admin']),now=1000000;
 writeInvitation(scope,'setup',{firstSeen:now});
 deferTodayInvitation(scope,'guide',now);
 expect(readInvitation(scope,'guide')).toMatchObject({firstSeen:now,snoozedUntil:now+TODAY_WINDOW});
 expect(readInvitation(scope,'setup')).toEqual({firstSeen:now});
 expect(invitationVisible(readInvitation(scope,'guide'),'guide',now+TODAY_WINDOW)).toBe(true);
 sessionStorage.clear();
});
