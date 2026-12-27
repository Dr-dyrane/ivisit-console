import {invitationVisible,INVITATION_LIFESPAN,readInvitation,writeInvitation} from './todayInvitation';
test('invitations expire and snooze without affecting stored guide or other users',()=>{
 const now=1000000,base={firstSeen:now};
 expect(invitationVisible(base,'guide',now+INVITATION_LIFESPAN.guide-1)).toBe(true);
 expect(invitationVisible(base,'guide',now+INVITATION_LIFESPAN.guide)).toBe(false);
 expect(invitationVisible(base,'setup',now+INVITATION_LIFESPAN.guide)).toBe(true);
 expect(invitationVisible({...base,snoozedUntil:now+100},'setup',now+50)).toBe(false);
 expect(invitationVisible({...base,snoozedUntil:now+100},'setup',now+100)).toBe(true);
 expect(invitationVisible({...base,dismissed:true},'setup',now)).toBe(false);
 const live=JSON.stringify(['live','a','admin']),demo=JSON.stringify(['demo','a','admin']),other=JSON.stringify(['live','b','admin']);
 writeInvitation(live,'guide',base);
 expect(readInvitation(live,'guide')).toEqual(base);
 expect(readInvitation(live,'setup')).toBeNull();
 expect(readInvitation(demo,'guide')).toBeNull();
 expect(readInvitation(other,'guide')).toBeNull();
 localStorage.clear();sessionStorage.clear();
});
