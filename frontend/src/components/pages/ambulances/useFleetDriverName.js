import { useEffect, useMemo, useState } from 'react';
import { ASSURANCE_STATUS, useAuth } from '../../../contexts/AuthContext';
import { demoPreviewEnabled } from '../../../lib/supabase';
import { getCurrentUser } from '../../../services/authService';
import { driverManagementService } from '../../../services/driverManagementService';
import { driverReadbackKey, matchesCurrentTrip, readRosterDriver } from '../../../services/ambulances/driverReadback';
import { validStaffing } from './useHospitalFleetOperations';
import { readScopedUnit } from './useHospitalFleetUnit';

// Normal Console only. Bind the label to this authenticated overview, never
// the shared fleet cache. A change of session or selection hides it immediately.
export function useFleetDriverName({record,station,actor}, projection, enabled) {
  const auth = useAuth();
  const [label,setLabel] = useState(null);
  const unitKey = enabled && projection?.driverNameReadback && driverReadbackKey(record,actor);
  const scope = useMemo(() => {
    const {user,profile,assuranceState,orgId} = auth;
    if (!unitKey || demoPreviewEnabled !== false || auth.isIsolatedDemo || auth.loading !== false || auth.authError ||
        !profile || user?.id !== profile.id || orgId !== profile.organization_id ||
        assuranceState?.status !== ASSURANCE_STATUS.SATISFIED || assuranceState.checkedUserId !== profile.id ||
        profile.organization_scope_state !== 'ready' || profile.source_organization_id !== orgId ||
        profile.organization_scope?.organizationId !== orgId || profile.organization_scope?.verificationStatus !== 'verified' ||
        station?.id !== record.hospital_id || station.organization_id !== orgId || station.retired_at !== null ||
        projection.driver_name !== null) return null;
    const key = driverReadbackKey(record,profile);
    if (key !== unitKey || key !== projection.driverNameReadback || key !== driverReadbackKey(projection,profile)) return null;
    return {key,record,profile,callStatus:projection.active_call_status};
  }, [auth,record,station,projection,unitKey]);

  useEffect(() => {
    setLabel(null);
    if (!scope) return;
    const {key,record,profile,callStatus} = scope;
    let stopped = false, expiry;
    const deadline = Date.now() + 8000;
    const current = () => !stopped && Date.now() < deadline && driverReadbackKey(record,profile) === key;
    async function resolve() {
      const name = await readRosterDriver(record,profile,current);
      if (!current() || !name) return;
      const duty = await driverManagementService.getActiveStaffing(record.id,profile.organization_id);
      if (!current() || !validStaffing(duty,record,profile.organization_id,record.profile_id)) return;
      // The normal auth client survives account changes. Recheck the current
      // actor, scoped unit version and any trip before publishing this label.
      const [owner, latest, tripMatches] = await Promise.all([
        getCurrentUser({force:true,quiet:true}),
        readScopedUnit(record,record.hospital_id,profile),
        matchesCurrentTrip(record,profile,callStatus),
      ]);
      const until = duty.ends_at === null ? Infinity : Date.parse(duty.ends_at);
      if (!current() || !tripMatches || driverReadbackKey(latest.record,owner) !== key || latest.station?.retired_at !== null ||
          typeof duty.id !== 'string' || typeof duty.starts_at !== 'string' ||
          (duty.ends_at !== null && typeof duty.ends_at !== 'string') || !(until > Date.now()) ||
          !validStaffing(duty,latest.record,owner.organization_id,record.profile_id)) return;
      setLabel({scope,name,until});
      if (Number.isFinite(until)) expiry = setTimeout(() => setLabel(null),Math.min(until-Date.now(),2147483647));
    }
    void resolve().catch(() => { if (!stopped) setLabel(null); });
    return () => { stopped = true; clearTimeout(expiry); };
  }, [scope]);

  return scope && label?.scope === scope && label.until > Date.now() ? label.name : null;
}
