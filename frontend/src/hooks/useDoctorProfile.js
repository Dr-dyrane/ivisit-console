import { useState, useCallback, useEffect, useRef } from 'react';
import { ASSURANCE_STATUS, useAuth } from '../contexts/AuthContext';
import { demoPreviewEnabled } from '../lib/supabase';
import { getDoctorByProfileId } from '../services/doctorsService';
import { toast } from 'sonner';

export const useDoctorProfile = () => {
    const { user, profile, assuranceState, isProvider } = useAuth();
    const principalId = user?.id;
    const scope = principalId && profile?.id === principalId
        && isProvider() && profile.provider_type === 'doctor'
        && assuranceState?.status === ASSURANCE_STATUS.SATISFIED
        && (demoPreviewEnabled || assuranceState.checkedUserId === principalId)
        ? principalId : null;
    const [result, setResult] = useState(null);
    const activeRequest = useRef(null);
    const currentScope = useRef(scope);
    currentScope.current = scope;
    const doctorProfile = scope && result?.scope === scope ? result.data : null;
    const loading = Boolean(scope && (result?.scope !== scope || result.loading));

    const fetchProfile = useCallback(async () => {
        if (!scope || currentScope.current !== scope) return;
        const request = { scope };
        activeRequest.current = request;
        setResult({ scope, data: null, loading: true });
        let data = null;
        try {
            const response = await getDoctorByProfileId(scope);
            // Never project a response for another account even if the service
            // returns an unexpected row.
            if (response?.profile_id === scope) data = response;
        } catch {
            // Don't show toast on load error to avoid spam if just not set up yet.
        }
        if (activeRequest.current === request && currentScope.current === scope) {
            setResult({ scope, data, loading: false });
        }
    }, [scope]);

    useEffect(() => {
        if (scope) fetchProfile();
        else setResult(null);
        return () => { activeRequest.current = null; };
    }, [scope, fetchProfile]);

    const updateProfile = async (updates) => {
        void updates;
        if (!doctorProfile) return null;
        const error = new Error('Professional directory changes require an approved provider-profile workflow.');
        error.code = 'DOCTOR_PROFILE_WRITE_UNAVAILABLE';
        toast.info('Professional directory editing is not available here.');
        throw error;
    };

    return { doctorProfile, loading, updateProfile, refresh: fetchProfile };
};
