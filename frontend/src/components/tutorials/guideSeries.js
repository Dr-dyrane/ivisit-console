export const GUIDE_GROUPS=Object.freeze(['Onboarding','Setup','Operations','Payments','More guides']);
const categoryById=Object.freeze({
 'console-first-beds':'Setup',
 'console-setup-pricing':'Setup',
 'console-setup-facility':'Setup',
 'console-register-ambulance':'Setup',
 'console-cash-bed-request':'Operations',
 'console-map-hospital':'Operations',
 'console-ambulance-dispatch':'Operations',
 'console-driver-mission':'Operations',
 'console-payment-activity':'Payments',
 'console-payment-withdrawal-review':'Payments',
});
export const DISPATCH_GUIDE_ID='console-ambulance-dispatch';
export const DRIVER_GUIDE_ID='console-driver-mission';
export const isDriverGuideAudience=(role,providerType)=>role==='provider'&&providerType==='driver';
export const isPrivateGuideAudience=(role,providerType)=>role==='org_admin'||role==='dispatcher'||isDriverGuideAudience(role,providerType);
// Presentation / least access. Database and Storage RLS independently authorize.
export function isRoleGuide(role,id,providerType){
 if(id===DRIVER_GUIDE_ID)return isDriverGuideAudience(role,providerType);
 if(role==='dispatcher')return id===DISPATCH_GUIDE_ID;
 if(role==='org_admin')return id!==DISPATCH_GUIDE_ID;
 return false;
}
export const privateGuideGroup=id=>categoryById[id]||'More guides';
export function groupedGuideMedia(media,pinnedId){
 const groupFor=item=>GUIDE_GROUPS.includes(item.group)?item.group:privateGuideGroup(item.id);
 const pin=media.find(item=>item.id===pinnedId);
 const groups=[...GUIDE_GROUPS];
 if(pin)groups.unshift(...groups.splice(groups.indexOf(groupFor(pin)),1));
 return groups.map(group=>({group,items:media.filter(item=>groupFor(item)===group).sort((a,b)=>
   Number(b.id===pinnedId)-Number(a.id===pinnedId)||(a.chapter||Infinity)-(b.chapter||Infinity)
 )})).filter(({items})=>items.length);
}
