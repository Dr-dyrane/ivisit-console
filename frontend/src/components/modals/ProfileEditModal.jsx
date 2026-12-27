import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ModalShell } from '../ui/ModalShell';
import { WorkflowGroup, WorkflowRow, WorkflowInput, WorkflowPrimary, WorkflowBack } from './hospital/HospitalWorkflowLayout';
import { WorkflowSheetHeader, WorkflowSheetNavigationProvider } from '../mobile/canon/WorkflowSheetNavigation';
import { User, Smartphone, Camera, Loader2, Mail, Calendar, Info } from 'lucide-react';
import { toast } from 'sonner';
import { handleApiError } from '../../utils/errorHandler';
import { useAuth } from '../../contexts/AuthContext';
import { getAvatarFallback, getAvatarUrl } from '../../lib/avatarUtils';

const PROFILE_FIELD_LABELS = {first_name:'First name',last_name:'Last name',username:'Username',phone:'Phone number',photo:'Change profile photo'};
const accountValues = profile => ({
    first_name: profile?.first_name || '', last_name: profile?.last_name || '',
    username: profile?.username || '', phone: profile?.phone || '',
    image_uri: profile?.image_uri || profile?.avatar_url || '',
});

// The same account orb treatment as Settings; failed remote images never show alt text.
const ProfilePhoto = ({src, fallback}) => {
    const [failedSrc, setFailedSrc] = useState(null);
    return <div data-profile-orb className="header-account-orb header-account-orb-face relative flex h-full w-full items-center justify-center overflow-hidden rounded-pill">
        <span aria-hidden="true" className="header-account-orb-initial flex h-full w-full items-center justify-center text-3xl font-semibold">{fallback}</span>
        {src && src !== failedSrc && <img src={src} alt="Profile" onError={()=>setFailedSrc(src)} className="header-account-orb-image absolute inset-0 h-full w-full object-cover"/>}
    </div>;
};

export const ProfileEditModal = ({ isOpen, onClose }) => {
    const { user, profile, updateProfile, uploadAvatar, discardAvatarUpload, isIsolatedDemo } = useAuth();
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(null);
    const [details,setDetails]=useState(false);
    const [draft, setDraft] = useState('');
    const [baseline, setBaseline] = useState('');
    const [error, setError] = useState('');
    const [discardIntent, setDiscardIntent] = useState(null);
    const returnField = useRef(null);
    const [sample, setSample] = useState(null);
    const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);
    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null);
    const avatarPreviewUrlRef = useRef(null);
    const sampleAvatarUrlRef = useRef(null);
    const pending = useRef(false);
    const principal = user?.id || profile?.id;
    const currentPrincipal = useRef(principal);
    currentPrincipal.current = principal;
    const persisted = accountValues(profile);
    const values = isIsolatedDemo && sample ? {...persisted,...sample} : persisted;
    const persistedAvatarUrl = values.image_uri;

    const releaseAvatarPreview = useCallback(() => {
        if (avatarPreviewUrlRef.current) {
            URL.revokeObjectURL(avatarPreviewUrlRef.current);
            avatarPreviewUrlRef.current = null;
        }
    }, []);
    const clearAvatarDraft = useCallback(() => {
        releaseAvatarPreview();
        setSelectedAvatarFile(null);
        setAvatarPreviewUrl(null);
    }, [releaseAvatarPreview]);
    const clearSample = useCallback(() => {
        if (sampleAvatarUrlRef.current) URL.revokeObjectURL(sampleAvatarUrlRef.current);
        sampleAvatarUrlRef.current = null;
        setSample(null);
    }, []);

    useEffect(() => {
        setDetails(false); setStep(null); setDraft(''); setBaseline(''); setError(''); setDiscardIntent(null); returnField.current=null;
        clearAvatarDraft(); clearSample();
    }, [isOpen, principal, clearAvatarDraft, clearSample]);
    useEffect(() => () => {
        releaseAvatarPreview();
        if (sampleAvatarUrlRef.current) URL.revokeObjectURL(sampleAvatarUrlRef.current);
    }, [releaseAvatarPreview]);

    const dirty = step === 'photo' ? Boolean(selectedAvatarFile) : Boolean(step && draft.trim() !== baseline.trim());
    useEffect(() => {
        if (isOpen && !step && returnField.current) {
            const name = returnField.current; returnField.current = null;
            const form = document.getElementById('profile-edit-form');
            const trigger = name === 'photo' ? form?.querySelector('[aria-label="Change profile photo"]') : Array.from(form?.querySelectorAll('button') || []).find(button => button.textContent.includes(PROFILE_FIELD_LABELS[name]));
            trigger?.focus({preventScroll:true});
        }
    }, [isOpen, step]);
    const openField = field => {
        returnField.current=field; setBaseline(values[field]); setDraft(values[field]); setError(''); setStep(field);
    };
    const returnToSummary = () => {
        clearAvatarDraft(); setStep(null); setDraft(''); setError(''); setDiscardIntent(null);
    };
    const closeEditor = () => { clearAvatarDraft(); clearSample(); setDiscardIntent(null); onClose(); };
    const back = () => {
        if (pending.current) return;
        if (discardIntent) { setDiscardIntent(null); return; }
        if (dirty) { setDiscardIntent('back'); return; }
        if (!step && details) {setDetails(false);return;}
        returnToSummary();
    };
    const handleClose = () => {
        if (pending.current) return;
        if (discardIntent) { setDiscardIntent(null); return; }
        if (dirty) { setDiscardIntent('close'); return; }
        closeEditor();
    };
    const discard = () => discardIntent === 'close' ? closeEditor() : returnToSummary();
    const handleImageSelection = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const nextPreviewUrl = URL.createObjectURL(file);
            releaseAvatarPreview();
            avatarPreviewUrlRef.current = nextPreviewUrl;
            setSelectedAvatarFile(file);
            setAvatarPreviewUrl(nextPreviewUrl);
            returnField.current='photo'; setBaseline(persistedAvatarUrl); setError(''); setStep('photo');
        } catch {
            toast.error('This photo could not be previewed.');
        }
        event.target.value = '';
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!step || !dirty || discardIntent || pending.current || !principal) return;
        if (!isIsolatedDemo && (step === 'photo' ? persisted.image_uri : persisted[step]) !== baseline) {
            setError('This value changed elsewhere. Go back and reopen it before saving.'); return;
        }
        pending.current = true; setLoading(true); setError('');
        const actor = principal;
        let uploadedAvatar = null;
        try {
            if (isIsolatedDemo) {
                // Only in-memory sample edits; never call the live account or storage receiver.
                if (step === 'photo') {
                    if (sampleAvatarUrlRef.current) URL.revokeObjectURL(sampleAvatarUrlRef.current);
                    sampleAvatarUrlRef.current = avatarPreviewUrlRef.current;
                    avatarPreviewUrlRef.current = null;
                    setSample(prev => ({...prev,image_uri:sampleAvatarUrlRef.current}));
                } else {
                    setSample(prev => ({...prev,[step]:draft.trim()}));
                }
                toast.success('Sample change applied');
            } else {
                let patch;
                if (step === 'photo') {
                    uploadedAvatar = await uploadAvatar(selectedAvatarFile);
                    patch = {image_uri:uploadedAvatar.publicUrl};
                } else {
                    patch = {[step]:draft.trim()};
                    if (step === 'first_name' || step === 'last_name') patch.full_name = [
                        step === 'first_name' ? draft.trim() : persisted.first_name.trim(),
                        step === 'last_name' ? draft.trim() : persisted.last_name.trim()
                    ].filter(Boolean).join(' ');
                }
                if (currentPrincipal.current !== actor) throw new Error('Account changed before save.');
                await updateProfile({...patch,updated_at:new Date().toISOString()});
                toast.success('Profile updated successfully');
            }
            if (currentPrincipal.current === actor) { clearAvatarDraft(); setStep(null); setDraft(''); }
        } catch (error) {
            if (uploadedAvatar && currentPrincipal.current === actor) {
                try { await discardAvatarUpload(uploadedAvatar); }
                catch { toast.error('The photo was not saved, and cleanup could not be confirmed.'); }
            }
            if (currentPrincipal.current === actor) {
                setError('Unable to save. Your changes have not been confirmed.');
                handleApiError(error, 'update');
            }
        } finally { pending.current=false; setLoading(false); }
    };

    const title = discardIntent ? 'Discard changes?' : PROFILE_FIELD_LABELS[step] || (details?'View details':'Edit profile');
    const photo = avatarPreviewUrl || persistedAvatarUrl || (isIsolatedDemo ? null : getAvatarUrl(profile, user));
    const fallback = getAvatarFallback(profile,user);
    return <WorkflowSheetNavigationProvider onClose={handleClose} closeLabel="Close profile editor" closeDisabled={loading}>
        <ModalShell isOpen={isOpen} onClose={handleClose} ariaLabel={title} size="md" className="max-w-xl" workflowSheet hideClose
            headerSlot={<div className="px-4 pt-2 md:px-6"><WorkflowSheetHeader title={title} onBack={step||details ? back : undefined} backDisabled={loading}/></div>}
            footer={discardIntent ? <div className="space-y-2"><WorkflowPrimary onClick={()=>setDiscardIntent(null)}>Keep editing</WorkflowPrimary><WorkflowBack onClick={discard}>Discard changes</WorkflowBack></div> : step && <WorkflowPrimary type="submit" form="profile-edit-form" disabled={loading || !dirty} aria-busy={loading || undefined} data-state={loading ? 'pending' : 'ready'}>{loading ? 'Saving…' : isIsolatedDemo ? 'Apply sample change' : step === 'photo' ? 'Save photo' : 'Save changes'}</WorkflowPrimary>}>
            <form data-settings-crud-surface id="profile-edit-form" onSubmit={handleSubmit} className="space-y-4 px-4 py-2 md:px-6">
                {discardIntent && <p role="status" className="text-sm text-muted-foreground">Your unsaved changes will be lost.</p>}
                <div hidden={Boolean(discardIntent)} className="space-y-4">
                {!step && !details && <>
                    <div className="flex flex-col items-center gap-3 py-2">
                        <div className="relative h-28 w-28">
                            <ProfilePhoto src={photo} fallback={fallback}/>
                            <button type="button" aria-label="Change profile photo" disabled={loading} onClick={() => document.getElementById('avatar-upload')?.click()} className="absolute -bottom-1 -right-1 flex h-11 w-11 items-center justify-center rounded-pill surface-control text-foreground hover:bg-foreground/10"><Camera className="h-5 w-5" aria-hidden="true"/></button>
                        </div>
                        <h3 className="text-lg font-semibold text-foreground text-center">{[values.first_name,values.last_name].filter(Boolean).join(' ') || profile?.full_name || profile?.username || 'Profile'}</h3>
                    </div>
                    <WorkflowGroup iconRows>
                        <WorkflowRow icon={User} label="First name" detail={values.first_name || 'Not set'} valueOnRight metaValue={!values.first_name} onClick={() => openField('first_name')} disabled={loading}/>
                        <WorkflowRow icon={User} label="Last name" detail={values.last_name || 'Not set'} valueOnRight metaValue={!values.last_name} onClick={() => openField('last_name')} disabled={loading}/>
                    </WorkflowGroup>
                    <WorkflowGroup iconRows family="navigation"><WorkflowRow icon={Info} label="View details" onClick={()=>setDetails(true)}/></WorkflowGroup>
                </>}
                {!step && details && <><WorkflowGroup iconRows>
                        <WorkflowRow icon={Mail} label="Email" detail={profile?.email || user?.email || 'Not linked'} valueOnRight metaValue={!profile?.email&&!user?.email}/>
                        <WorkflowRow icon={Calendar} label="Member since" detail={profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}) : 'Not available'} valueOnRight metaValue={!profile?.created_at}/>
                    </WorkflowGroup>
                    <WorkflowGroup iconRows>
                        <WorkflowRow icon={User} label="Username" detail={values.username || 'Not set'} valueOnRight metaValue={!values.username} onClick={() => openField('username')} disabled={loading}/>
                        <WorkflowRow icon={Smartphone} label="Phone number" detail={values.phone || 'Not set'} valueOnRight metaValue={!values.phone} onClick={() => openField('phone')} disabled={loading}/>
                    </WorkflowGroup>
                </>}
                {step === 'photo' && <div className="flex flex-col items-center gap-3 py-4">
                    <div className="h-28 w-28 overflow-hidden rounded-pill bg-muted identity-orb">{loading ? <div role="status" className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" aria-hidden="true"/></div> : <ProfilePhoto src={photo} fallback={fallback}/>}</div>
                    {selectedAvatarFile && <p role="status" className="text-xs text-muted-foreground">Photo selected. Save to apply it.</p>}
                </div>}
                <input type="file" id="avatar-upload" accept="image/*" onChange={handleImageSelection} className="hidden" disabled={loading}/>
                {step && step !== 'photo' && <WorkflowInput label={title} id={'profile-'+step} focusOnEntry value={draft} type={step === 'phone' ? 'tel' : 'text'} onChange={e => setDraft(e.target.value)} disabled={loading}/>}
                {step && isIsolatedDemo && <p role="status" className="text-xs text-muted-foreground">Sample changes are temporary in this sheet. Your real account is unchanged.</p>}
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                </div>
            </form>
        </ModalShell>
    </WorkflowSheetNavigationProvider>;
};
