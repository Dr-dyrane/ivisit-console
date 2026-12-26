
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MOBILE_SHEET_MATERIAL, MOBILE_SHEET_SCRIM } from '../mobile/canon/constants';
import { WorkflowGroup, WorkflowRow, WorkflowInput, WorkflowPrimary } from './hospital/HospitalWorkflowLayout';
import { WorkflowSheetHeader, WorkflowSheetNavigationProvider } from '../mobile/canon/WorkflowSheetNavigation';
import { User, Smartphone, Camera, Loader2, Mail, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { handleApiError } from "../../utils/errorHandler";
import { useAuth } from '../../contexts/AuthContext';
import { getAvatarUrl } from '../../lib/avatarUtils';

const PROFILE_FIELD_LABELS = {first_name:'First name',last_name:'Last name',username:'Username',phone:'Phone number'};

export const ProfileEditModal = ({ isOpen, onClose }) => {
    const { user, profile, updateProfile, uploadAvatar, discardAvatarUpload } = useAuth();
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(null);
    const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);
    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null);
    const avatarPreviewUrlRef = useRef(null);

    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        username: '',
        phone: '',
        image_uri: ''
    });

    const persistedAvatarUrl = profile?.image_uri || profile?.avatar_url || '';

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

    useEffect(() => {
        if (!isOpen) {
            setStep(null);
            clearAvatarDraft();
            return;
        }

        clearAvatarDraft();
        setFormData({
            first_name: profile?.first_name || '',
            last_name: profile?.last_name || '',
            username: profile?.username || '',
            phone: profile?.phone || '',
            image_uri: persistedAvatarUrl,
        });
    }, [clearAvatarDraft, isOpen, persistedAvatarUrl, profile?.phone, profile?.username, profile?.first_name, profile?.last_name]);

    useEffect(() => () => releaseAvatarPreview(), [releaseAvatarPreview]);

    const handleImageSelection = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            const nextPreviewUrl = URL.createObjectURL(file);
            releaseAvatarPreview();
            avatarPreviewUrlRef.current = nextPreviewUrl;
            setSelectedAvatarFile(file);
            setAvatarPreviewUrl(nextPreviewUrl);
        } catch {
            toast.error('This photo could not be previewed.');
        }

        event.target.value = '';
    };

    const handleClose = () => {
        if (loading) return;
        clearAvatarDraft();
        onClose();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (step) { setStep(null); return; }
        if (loading) return;
        setLoading(true);
        let uploadedAvatar = null;

        try {
            if (selectedAvatarFile) {
                uploadedAvatar = await uploadAvatar(selectedAvatarFile);
            }

            const nameChanged = formData.first_name !== (profile?.first_name || '') || formData.last_name !== (profile?.last_name || '');
            const nameUpdates = nameChanged ? { first_name: formData.first_name.trim(), last_name: formData.last_name.trim(), full_name: [formData.first_name.trim(), formData.last_name.trim()].filter(Boolean).join(' ') } : {};
            await updateProfile({
                ...nameUpdates,
                username: formData.username,
                phone: formData.phone,
                image_uri: uploadedAvatar?.publicUrl || formData.image_uri,
                updated_at: new Date().toISOString(),
            });
            clearAvatarDraft();
            toast.success('Profile updated successfully');
            onClose();
        } catch (error) {
            if (uploadedAvatar) {
                try {
                    await discardAvatarUpload(uploadedAvatar);
                } catch {
                    toast.error('The photo was not saved, and cleanup could not be confirmed.');
                }
            }

            if (selectedAvatarFile) {
                clearAvatarDraft();
                setFormData(prev => ({ ...prev, image_uri: persistedAvatarUrl }));
            }
            handleApiError(error, 'update');
        } finally {
            setLoading(false);
        }
    };

    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[420] flex items-end md:items-center justify-center p-2 md:p-4 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`absolute inset-0 ${MOBILE_SHEET_SCRIM}`}
                        onClick={handleClose}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        role="dialog"

                        aria-modal="true"

                        data-settings-crud-surface className={`relative z-10 flex w-full max-w-xl max-h-[calc(100dvh-5rem)] flex-col overflow-hidden rounded-modal md:max-h-[85vh] ${MOBILE_SHEET_MATERIAL}`}
                    >
                        <WorkflowSheetNavigationProvider onClose={handleClose} closeLabel="Close profile editor" closeDisabled={loading}>
                          <div className="shrink-0 px-4 pt-3 md:px-6">
                            <WorkflowSheetHeader title={PROFILE_FIELD_LABELS[step] || 'Edit profile'} onBack={step ? () => setStep(null) : undefined} />
                          </div>
                          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 md:px-6">
                            <form id="profile-edit-form" onSubmit={handleSubmit} className="space-y-4">
                              <div hidden={Boolean(step)} className="space-y-4">
                                <div className="flex flex-col items-center gap-3 py-2">
                                  <div className="relative h-28 w-28">
                                    <div className="h-full w-full overflow-hidden rounded-pill bg-muted identity-orb">
                                      {loading && selectedAvatarFile ? <div role="status" className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" /></div>
                                        : <img src={avatarPreviewUrl || formData.image_uri || getAvatarUrl(profile)} alt="Profile" className="h-full w-full object-cover" />}
                                    </div>
                                    <button type="button" aria-label="Change profile photo" disabled={loading} onClick={() => document.getElementById('avatar-upload')?.click()} className="absolute -bottom-1 -right-1 flex h-11 w-11 items-center justify-center rounded-pill surface-control text-foreground hover:bg-foreground/10"><Camera className="h-5 w-5" aria-hidden="true" /></button>
                                    <input type="file" id="avatar-upload" accept="image/*" onChange={handleImageSelection} className="hidden" disabled={loading} />
                                  </div>
                                  <div className="text-center"><h3 className="text-lg font-semibold text-foreground">{[formData.first_name, formData.last_name].filter(Boolean).join(' ') || profile?.full_name || profile?.username || 'Profile'}</h3>
                                  {selectedAvatarFile && <p role="status" className="text-xs text-muted-foreground">Photo selected. Save to apply it.</p>}</div>
                                </div>
                                <WorkflowGroup iconRows>
                                  <WorkflowRow icon={User} label="First name" detail={formData.first_name || 'Not set'} valueOnRight onClick={() => setStep('first_name')} disabled={loading} />
                                  <WorkflowRow icon={User} label="Last name" detail={formData.last_name || 'Not set'} valueOnRight onClick={() => setStep('last_name')} disabled={loading} />
                                  <WorkflowRow icon={Mail} label="Email" detail={profile?.email || user?.email || 'Not linked'} valueOnRight />
                                  <WorkflowRow icon={Calendar} label="Member since" detail={profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}) : 'Not available'} valueOnRight />
                                </WorkflowGroup>
                                <WorkflowGroup iconRows>
                                  <WorkflowRow icon={User} label="Username" detail={formData.username || 'Not set'} valueOnRight onClick={() => setStep('username')} disabled={loading} />
                                  <WorkflowRow icon={Smartphone} label="Phone number" detail={formData.phone || 'Not set'} valueOnRight onClick={() => setStep('phone')} disabled={loading} />
                                </WorkflowGroup>
                              </div>
                              {step && <WorkflowInput label={PROFILE_FIELD_LABELS[step]} id={'profile-'+step} focusOnEntry value={formData[step]} type={step === 'phone' ? 'tel' : 'text'} onChange={e => setFormData(p => ({...p,[step]:e.target.value}))} disabled={loading} />}
                            </form>
                          </div>
                          <div className="shrink-0 px-4 pb-4 pt-2 md:px-6">
                            {step ? <WorkflowPrimary onClick={() => setStep(null)} disabled={loading}>Done</WorkflowPrimary>
                              : <WorkflowPrimary type="submit" form="profile-edit-form" disabled={loading} aria-busy={loading || undefined} data-state={loading ? 'pending' : 'ready'}>{loading ? 'Saving…' : 'Save changes'}</WorkflowPrimary>}
                          </div>
                        </WorkflowSheetNavigationProvider>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body,
    );
};
