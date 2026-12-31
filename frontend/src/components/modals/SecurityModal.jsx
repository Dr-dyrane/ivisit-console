import React, { useCallback, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ModalShell } from '../ui/ModalShell';
import { Button } from '../ui/button';
import { WorkflowGroup, WorkflowRow, WorkflowField, WorkflowPrimary, workflowFieldControlClass } from './hospital/HospitalWorkflowLayout';
import { WorkflowSheetHeader, WorkflowSheetNavigationProvider } from '../mobile/canon/WorkflowSheetNavigation';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { CopyChip } from '../console/primitives';
import { ShieldCheck, Key, Loader2, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { QRCodeCanvas } from 'qrcode.react';
import { supabase, demoPreviewEnabled } from '../../lib/supabase';

const MFA_ERROR_COPY = {
    status: 'Security status is unavailable. Try again.',
    setup: 'Authenticator setup could not start. Try again.',
    session: 'Setup session expired. Start again.',
    code: 'Enter the 6-digit code from your authenticator app.',
    verify: 'Verification failed. Check the code and try again.',
    disable: 'Authenticator removal failed. Try again.',
};
const isTotp = factor => factor?.factorType === 'totp' || factor?.factor_type === 'totp';

async function readSecurityStatus() {
    const [{data: assurance, error: assuranceError}, {data: factors, error: factorsError}] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
    ]);
    if (assuranceError || factorsError || !assurance || !['aal1', 'aal2'].includes(assurance.nextLevel)
        || !Array.isArray(factors?.all)) throw new Error('Unconfirmed security status');
    const all = [...new Map(factors.all.map(factor => [factor.id, factor])).values()];
    if (all.some(factor => !factor.id || !['verified', 'unverified'].includes(factor.status))) {
        throw new Error('Unconfirmed authenticator status');
    }
    const verified = all.filter(factor => factor.status === 'verified');
    // listFactors fetches the authenticated user; AAL is derived from a cached session JWT
    // and can legitimately remain aal2 after its last verified factor is removed.
    // Never use AAL alone as evidence that a factor is enrolled.
    return {all, verified};
}

const TwoFactorAuthSection = ({onLock}) => {
    const [snapshot, setSnapshot] = useState(null);
    const [enrollData, setEnrollData] = useState(null);
    const [action, setAction] = useState('checking');
    const [confirmFactor, setConfirmFactor] = useState(null);
    const [verifyCode, setVerifyCode] = useState('');
    const [error, setError] = useState('');
    const pendingRef = useRef(false);
    const mountedRef = useRef(true);

    const run = useCallback(async (name, operation, message, lockAfter = false) => {
        if (pendingRef.current) return;
        pendingRef.current = true;
        onLock(true);
        setAction(name);
        setError('');
        let keepLocked = lockAfter;
        try {
            keepLocked = (await operation()) ?? lockAfter;
        } catch {
            if (mountedRef.current) setError(message);
        } finally {
            pendingRef.current = false;
            if (mountedRef.current) {
                setAction(null);
                onLock(keepLocked);
            }
        }
    }, [onLock]);

    const refresh = useCallback(() => run('checking', async () => {
        setSnapshot(null);
        const next = await readSecurityStatus();
        if (mountedRef.current) setSnapshot(next);
    }, MFA_ERROR_COPY.status), [run]);

    useEffect(() => {
        mountedRef.current = true;
        refresh();
        return () => {mountedRef.current = false;};
    }, [refresh]);

    const startEnrollment = () => run('enrolling', async () => {
        const {data, error: enrollmentError} = await supabase.auth.mfa.enroll({factorType: 'totp'});
        if (enrollmentError || !data?.id || !data?.totp?.uri || !data?.totp?.secret) throw new Error('Invalid setup');
        setEnrollData(data);
        return true;
    }, MFA_ERROR_COPY.setup);

    const verifyEnrollment = () => {
        if (!/^\d{6}$/.test(verifyCode) || !enrollData?.id) return;
        return run('verifying', async () => {
            const factorId = enrollData.id;
            const challenge = await supabase.auth.mfa.challenge({factorId});
            if (challenge.error || !challenge.data?.id) throw new Error('Challenge failed');
            const verify = await supabase.auth.mfa.verify({factorId, challengeId: challenge.data.id, code: verifyCode});
            if (verify.error) throw new Error('Verification failed');
            // Do not claim success until the exact newly enrolled factor is confirmed.
            setEnrollData(null);
            setVerifyCode('');
            setSnapshot(null);
            try {
                const next = await readSecurityStatus();
                if (!next.verified.some(factor => factor.id === factorId && isTotp(factor))) throw new Error('Unconfirmed status');
                setSnapshot(next);
                toast.success('Two-factor authentication enabled.');
            } catch {
                setError(MFA_ERROR_COPY.status);
            }
            return false;
        }, MFA_ERROR_COPY.verify, true);
    };

    const cancelEnrollment = () => run('cancelling', async () => {
        const factorId = enrollData.id;
        const before = await readSecurityStatus();
        // Never remove a factor if an earlier ambiguous verify actually succeeded.
        if (before.all.some(factor => factor.id === factorId && isTotp(factor) && factor.status === 'unverified')) {
            const {error: removalError} = await supabase.auth.mfa.unenroll({factorId});
            if (removalError) throw new Error('Cancellation failed');
        }
        setEnrollData(null);
        setVerifyCode('');
        setSnapshot(null);
        try {
            setSnapshot(await readSecurityStatus());
        } catch {
            setError(MFA_ERROR_COPY.status);
        }
        return false;
    }, 'Setup could not be cancelled. Try again.', true);

    const removeFactor = () => run('disabling', async () => {
        // Re-check the exact confirmed factor, not the first result in a factor list.
        const before = await readSecurityStatus();
        if (!before.verified.some(factor => factor.id === confirmFactor && isTotp(factor))) {
            setConfirmFactor(null);
            setSnapshot(before);
            setError(MFA_ERROR_COPY.status);
            return false;
        }
        // An ambiguous transport failure can still have removed the factor; invalidate
        // the displayed status on failure and require a fresh read.
        try {
            const {error: removalError} = await supabase.auth.mfa.unenroll({factorId: confirmFactor});
            if (removalError) throw new Error('Removal failed');
        } catch {
            setSnapshot(null);
            setConfirmFactor(null);
            throw new Error('Removal failed');
        }
        setConfirmFactor(null);
        setSnapshot(null);
        try {
            const next = await readSecurityStatus();
            if (next.all.some(factor => factor.id === confirmFactor)) throw new Error('Unconfirmed removal');
            setSnapshot(next);
            if (next.verified.length) toast.success('Authenticator removed.');
            else toast.success('Two-factor authentication disabled.');
        } catch {
            setError(MFA_ERROR_COPY.status);
        }
        return false;
    }, MFA_ERROR_COPY.disable);

    const busy = Boolean(action);
    const isSetupPending = action === 'enrolling', isDisablePending = action === 'disabling', isVerifyPending = action === 'verifying';
    const isVerificationReady = /^\d{6}$/.test(verifyCode);
    const verified = snapshot?.verified ?? [];
    const buttonClass = 'min-h-11 rounded-button text-xs font-semibold';

    if (action === 'checking') return (
        <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 rounded-inner bg-muted/20 p-4 text-xs font-medium text-muted-foreground">
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true"/> Checking security settings
        </div>
    );

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-inner bg-muted/20 p-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className={verified.length ? 'h-4 w-4 text-success' : 'h-4 w-4 text-muted-foreground'}/>
                        <span className="text-sm font-bold">Two-factor authentication</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {!snapshot ? 'Status unavailable' : verified.length ? 'Your account has two-step protection.' : 'Not enabled'}
                    </p>
                </div>
                {!snapshot && <Button variant="outline" onClick={refresh} disabled={busy} className={buttonClass}>Retry</Button>}
                {snapshot && !verified.length && !enrollData && <Button variant="outline" onClick={startEnrollment} disabled={busy}
                    aria-busy={isSetupPending || undefined} data-state={isSetupPending ? 'pending' : 'ready'} className={buttonClass}>
                    {isSetupPending ? 'Starting…' : 'Set up'}
                </Button>}
            </div>
            {error && <p id="mfa-error" role="alert" className="rounded-inner bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>}
            {snapshot && !enrollData && verified.filter(isTotp).map((factor, index) => (
                <div key={factor.id} className="space-y-2 rounded-inner bg-muted/20 p-3">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">{factor.friendly_name || ('Authenticator ' + (index + 1))}</span>
                        {confirmFactor !== factor.id && <Button variant="outline" className={buttonClass} disabled={busy || Boolean(confirmFactor)}
                            onClick={() => setConfirmFactor(factor.id)}>Remove</Button>}
                    </div>
                    {confirmFactor === factor.id && <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Remove this authenticator? {verified.length === 1 ? 'This disables two-factor authentication.' : 'Your other security factors remain connected.'}</p>
                        <div className="flex gap-2">
                            <Button variant="outline" className={buttonClass} disabled={busy} onClick={() => setConfirmFactor(null)}>Cancel</Button>
                            <Button variant="destructive" disabled={busy} onClick={removeFactor} className={buttonClass}
                                aria-busy={isDisablePending || undefined} data-state={isDisablePending ? 'pending' : 'ready'}>{isDisablePending ? 'Removing…' : 'Remove authenticator'}</Button>
                        </div>
                    </div>}
                </div>
            ))}
            {snapshot && verified.some(factor => !isTotp(factor)) && <p className="text-xs text-muted-foreground">Other verified security factors are connected. Their removal is not supported here.</p>}
            {enrollData && <div className="space-y-4 rounded-inner bg-muted/20 p-4">
                <p className="text-sm font-semibold text-center">Scan QR code</p>
                <div className="mx-auto flex w-fit justify-center rounded-inner bg-white p-4">
                    <QRCodeCanvas value={enrollData.totp.uri} size={160}/>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-muted-foreground font-mono break-all">Setup key: {enrollData.totp.secret}</p>
                    <CopyChip compact={false} label="Copy setup key" value={enrollData.totp.secret}/>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="mfa-verification-code">Enter 6-digit code</Label>
                    <Input id="mfa-verification-code" value={verifyCode} inputMode="numeric" autoComplete="one-time-code" disabled={busy}
                        aria-describedby={error ? 'mfa-error' : undefined} aria-invalid={Boolean(error)}
                        onChange={e => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000" className={workflowFieldControlClass + ' text-center font-mono'} maxLength={6}/>
                    <WorkflowPrimary disabled={!isVerificationReady || busy} onClick={verifyEnrollment}
                        aria-busy={isVerifyPending || undefined} data-state={isVerifyPending ? 'pending' : isVerificationReady ? 'ready' : 'disabled'}>
                        {isVerifyPending ? 'Verifying…' : 'Verify'}
                    </WorkflowPrimary>
                    <Button variant="outline" className={buttonClass + ' w-full'} disabled={busy} onClick={cancelEnrollment}>{action === 'cancelling' ? 'Cancelling…' : 'Cancel setup'}</Button>
                </div>
            </div>}
        </div>
    );
};

const EMPTY_PASSWORDS = {password: '', confirmPassword: ''};
const PasswordField = ({id, label, value, onChange, disabled, error, visible, onToggle, revealLabel, focusOnEntry=false}) => (
    <WorkflowField label={label} htmlFor={id}>
        <div className="relative">
            <Input id={id} autoFocus={focusOnEntry&&!disabled} autoComplete="new-password" type={visible ? 'text' : 'password'} value={value} onChange={onChange}
                disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined}
                className={workflowFieldControlClass + ' pr-14'} placeholder="********"/>
            <button type="button" onClick={onToggle} disabled={disabled}
                aria-label={(visible ? 'Hide ' : 'Show ') + revealLabel}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center rounded-pill text-muted-foreground hover:text-foreground">
                {visible ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
            </button>
        </div>
        {error && <p id={id + '-error'} role="alert" className="text-xs text-destructive">{error}</p>}
    </WorkflowField>
);

export const SecurityModal = ({isOpen, onClose}) => {
    const {updatePassword, isIsolatedDemo} = useAuth();
    const demo = Boolean(isIsolatedDemo || demoPreviewEnabled);
    const [step, setStep] = useState(null);
    const contentRef = useRef(null);
    useLayoutEffect(() => {
        if (!isOpen) return;
        const shell = contentRef.current?.closest('[data-modal-shell]');
        if (shell && !shell.contains(document.activeElement)) {
            (shell.querySelector(step ? '[data-sheet-back]' : '[data-sheet-close]') || shell).focus({preventScroll:true});
        }
    }, [isOpen, step]);
    const [loading, setLoading] = useState(false);
    const [mfaLocked, setMfaLocked] = useState(false);
    const lockRef = useRef(false);
    const pendingRef = useRef(false);
    const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
    const [errors, setErrors] = useState({});
    const [discardIntent, setDiscardIntent] = useState(null);
    const [showNewPass, setShowNewPass] = useState(false);
    const [showConfirmPass, setShowConfirmPass] = useState(false);
    const clearPassword = () => {setDiscardIntent(null);setPasswords(EMPTY_PASSWORDS);setErrors({});setShowNewPass(false);setShowConfirmPass(false);};
    useEffect(() => {
        if (!isOpen) {setStep(null);clearPassword();lockRef.current = false;setMfaLocked(false);}
    }, [isOpen]);

    const onLock = useCallback(locked => {lockRef.current = locked;setMfaLocked(locked);}, []);
    const busy = loading || mfaLocked;
    const dismiss = intent => {
        if (pendingRef.current || lockRef.current) return;
        if (step === 'password' && (passwords.password || passwords.confirmPassword)) {
            setDiscardIntent(intent);
            return;
        }
        clearPassword();
        if (intent === 'close') onClose();
        else setStep(null);
    };
    const close = () => dismiss('close');
    const back = () => dismiss('back');
    const discard = () => {
        const intent = discardIntent;
        clearPassword();
        if (intent === 'close') onClose();
        else setStep(null);
    };
    const title = step === 'password' ? 'Change password' : step === 'mfa' ? 'Two-factor authentication' : 'Security settings';

    const handleSubmit = async e => {
        e.preventDefault();
        if (demo || pendingRef.current) return;
        const validation = {};
        if (passwords.password.length < 6) validation.password = 'Password must be at least 6 characters';
        if (passwords.password !== passwords.confirmPassword) validation.confirmPassword = 'Passwords do not match';
        setErrors(validation);
        if (Object.keys(validation).length) return;
        pendingRef.current = true;
        setLoading(true);
        try {
            await updatePassword(passwords.password);
            toast.success('Password updated successfully');
            clearPassword();
            onClose();
        } catch {
            setErrors({server: 'Password could not be updated. Try again.'});
        } finally {
            pendingRef.current = false;
            setLoading(false);
        }
    };

    return (
        <WorkflowSheetNavigationProvider onClose={close} closeLabel="Close security settings" closeDisabled={busy}>
            <ModalShell isOpen={isOpen} ariaLabel={title} onClose={close} size="sm" hideClose workflowSheet mobileStack={Boolean(step)&&!demo}
                    headerSlot={<div className="px-4 pt-3 md:px-6"><WorkflowSheetHeader title={title} onBack={step ? back : undefined} backDisabled={busy}/></div>}>
                <div ref={contentRef} data-settings-crud-surface className="space-y-4 px-4 pb-5 md:px-6">
                    {!step && <>
                        {demo && <p role="note" className="text-xs text-muted-foreground">Security status and account changes are unavailable in Demo mode.</p>}
                        <WorkflowGroup iconRows>
                            <WorkflowRow icon={Key} label="Change password" onClick={() => setStep('password')}/>
                            <WorkflowRow icon={ShieldCheck} label="Two-factor authentication" onClick={() => setStep('mfa')}/>
                        </WorkflowGroup>
                    </>}
                    {step && demo && <p role="note" className="text-sm text-muted-foreground">{step === 'password' ? 'Password changes are unavailable in Demo mode.' : 'Security status and authenticator changes are unavailable in Demo mode.'} Return to your live account to manage security.</p>}
                    {discardIntent && <div className="space-y-3 rounded-inner bg-muted/20 p-4" role="group" aria-label="Discard entered password">
                        <p className="text-sm font-semibold">Discard password changes?</p>
                        <Button variant="outline" className="min-h-11 rounded-button" onClick={() => setDiscardIntent(null)}>Keep editing</Button>
                        <Button variant="destructive" className="min-h-11 rounded-button ml-2" onClick={discard}>Discard</Button>
                    </div>}
                    {step === 'password' && !demo && !discardIntent && <form onSubmit={handleSubmit} className="space-y-4">
                        <PasswordField focusOnEntry id="new-password" label="New password" revealLabel="new password" value={passwords.password} disabled={loading} error={errors.password}
                            visible={showNewPass} onToggle={() => setShowNewPass(v => !v)} onChange={e => {setPasswords(p => ({...p, password:e.target.value}));setErrors({});}}/>
                        <PasswordField id="confirm-password" label="Confirm password" revealLabel="confirmation password" value={passwords.confirmPassword} disabled={loading} error={errors.confirmPassword}
                            visible={showConfirmPass} onToggle={() => setShowConfirmPass(v => !v)} onChange={e => {setPasswords(p => ({...p, confirmPassword:e.target.value}));setErrors({});}}/>
                        {errors.server && <p role="alert" className="text-xs text-destructive">{errors.server}</p>}
                        <WorkflowPrimary type="submit" disabled={loading || !passwords.password || !passwords.confirmPassword}
                            aria-busy={loading ? 'true' : undefined} data-state={loading ? 'pending' : 'ready'}>
                            {loading ? 'Updating…' : 'Update Password'}
                        </WorkflowPrimary>
                    </form>}
                    {step === 'mfa' && !demo && <TwoFactorAuthSection onLock={onLock}/>}
                </div>
            </ModalShell>
        </WorkflowSheetNavigationProvider>
    );
};
