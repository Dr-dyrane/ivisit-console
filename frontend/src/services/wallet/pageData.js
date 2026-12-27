import { supabase } from '../../lib/supabase';
import { isValidUUID } from '../../lib/utils';
import { withRetry } from '../supabaseHelpers';
import { getCurrentUser } from '../authService';
import { getWalletLedgerMetrics, getWalletLedgerPreview } from './ledger';
import { runWalletRead } from './query';
import { applyQueryAbortSignal, throwIfQueryAborted } from '../queryAbort';

const normalizePaymentProfile = (profile) => {
    if (Array.isArray(profile)) return profile[0] || null;
    return profile || null;
};

const normalizeWalletPayment = (payment) => {
    const { profiles, ...rest } = payment || {};
    return {
        ...rest,
        user_details: normalizePaymentProfile(profiles),
    };
};

const resolveWalletForProfile = async ({ profile, isAdmin }) => {
    if (isAdmin) {
        const { data, error } = await withRetry(() => supabase
            .from('ivisit_main_wallet')
            .select('*')
            .maybeSingle());
        if (error) throw error;
        return data || null;
    }

    if (!isValidUUID(profile?.organization_id)) return null;

    const { data, error } = await withRetry(() => supabase
        .from('organization_wallets')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .maybeSingle());
    if (error) throw error;
    return data || null;
};

const getWalletLedger = async (walletId, limit = 50) => (
    await getWalletLedgerPreview(walletId, limit)
).rows;

const applyWalletPaymentScope = (query, organizationId, isOrgAdmin) =>
    isOrgAdmin ? query.eq('organization_id', organizationId) : query;

// Menu title is Payments: count only those exact rows, never ledger entries,
// wallet balance, saved cards or a limited preview. No payment method receiver.
export const getWalletNavigationCount = async (user, signal) => {
    const isOrgAdmin = user?.role === 'org_admin';
    if (!user?.id || (!isOrgAdmin && user.role !== 'admin') ||
        (isOrgAdmin && !isValidUUID(user.organization_id))) {
        throw new Error('Payment count scope unavailable');
    }
    throwIfQueryAborted(signal);
    const { count } = await runWalletRead(() => applyQueryAbortSignal(
        applyWalletPaymentScope(supabase.from('payments').select('id', { count: 'exact', head: true }),
            user.organization_id, isOrgAdmin), signal));
    throwIfQueryAborted(signal);
    if (count === null || count === undefined || !Number.isSafeInteger(Number(count)) || Number(count) < 0) {
        throw new Error('Payment count unavailable');
    }
    return Number(count);
};

const WALLET_PAYMENT_PROJECTION = `
            *,
            profiles!payments_user_id_fkey (
                first_name,
                last_name,
                phone,
                email
            ),
            emergency_requests!payments_emergency_request_id_fkey (
                id,
                service_type,
                created_at,
                hospitals (
                    name,
                    address
                )
            )
        `;

const getWalletPaymentsPreview = async ({ organizationId = null, isOrgAdmin = false, limit = 50 } = {}) => {
    if (isOrgAdmin && !isValidUUID(organizationId)) return { rows: [], totalCount: null };
    let query = supabase
        .from('payments')
        .select(WALLET_PAYMENT_PROJECTION, { count: 'exact' });

    query = applyWalletPaymentScope(query, organizationId, isOrgAdmin);

    const { data, count } = await runWalletRead(() => query
        .order('created_at', { ascending: false })
        .limit(limit));

    return {
        rows: (data || []).map(normalizeWalletPayment),
        totalCount: count !== null && count !== undefined && Number.isSafeInteger(Number(count))
            ? Number(count)
            : null,
    };
};

// A notification is a navigation hint, not authorization. Resolve the exact
// ID using the same projection, current authenticated actor and existing RLS.
export const getWalletPaymentById = async (paymentId, expectedActorId) => {
    if (!isValidUUID(paymentId) || !expectedActorId) return null;
    const actor = await getCurrentUser({ quiet: true });
    if (!actor || actor.id !== expectedActorId || !['admin', 'org_admin'].includes(actor.role)) return null;
    const isOrgAdmin = actor.role === 'org_admin';
    if (isOrgAdmin && !isValidUUID(actor.organization_id)) return null;
    const { data } = await runWalletRead(() => applyWalletPaymentScope(
        supabase.from('payments').select(WALLET_PAYMENT_PROJECTION),
        actor.organization_id, isOrgAdmin
    ).eq('id', paymentId).maybeSingle());
    if (data?.id !== paymentId || (isOrgAdmin && data.organization_id !== actor.organization_id)) return null;
    return normalizeWalletPayment(data);
};

export const getWalletPayments = async ({ organizationId = null, isOrgAdmin = false, limit = 50 } = {}) => {
    const result = await getWalletPaymentsPreview({ organizationId, isOrgAdmin, limit });
    return result.rows;
};

export const getWalletContextData = async ({ profile, isAdmin = false, ledgerLimit = 10 } = {}) => {
    if (!isAdmin && (profile?.role !== 'org_admin' || !isValidUUID(profile?.organization_id))) {
        return { wallet: null, ledger: [], projection: 0, readState: { wallet: 'unavailable', ledger: 'unavailable' } };
    }
    const wallet = await resolveWalletForProfile({ profile, isAdmin });
    const ledger = isAdmin ? await getWalletLedger(wallet?.id, ledgerLimit) : [];

    return {
        wallet,
        ledger,
        projection: 0,
        readState: {
            wallet: wallet ? 'ready' : 'missing',
            ledger: isAdmin && wallet ? 'ready' : 'unavailable',
        },
    };
};

export const getWalletPageData = async ({ profile, isAdmin = false, isOrgAdmin = false, limit = 50 } = {}) => {
    const organizationId = profile?.organization_id || null;
    const safeLimit = Math.max(1, Number(limit) || 50);
    if (!isAdmin && (!isOrgAdmin || !isValidUUID(organizationId))) {
        return {
            wallet: null, ledger: [], paymentMethods: [], payments: [], financeMetrics: null,
            hasMore: { ledger: false, payments: false }, totalCounts: { ledger: null, payments: null },
            readState: { wallet: 'unavailable', ledger: 'unavailable', payments: 'unavailable', paymentMethods: 'unavailable', financeMetrics: 'unavailable' },
            partialFailure: false, limit: safeLimit,
        };
    }
    const wallet = await resolveWalletForProfile({ profile, isAdmin });

    const ledgerPromise = isAdmin && wallet?.id
        ? getWalletLedgerPreview(wallet.id, safeLimit + 1)
        : Promise.resolve(null);
    const financeMetricsPromise = isAdmin && wallet?.id
        ? getWalletLedgerMetrics({ walletId: wallet.id })
        : Promise.resolve(null);
    // The existing payment-method list receiver can create a Stripe customer.
    // A dashboard read must not invoke a command with external or database side effects.
    const [ledgerResult, paymentsResult, financeMetricsResult] = await Promise.allSettled([
        ledgerPromise,
        getWalletPaymentsPreview({ organizationId, isOrgAdmin, limit: safeLimit + 1 }),
        financeMetricsPromise,
    ]);

    const ledgerProjection = ledgerResult.status === 'fulfilled' ? ledgerResult.value : null;
    const paymentsProjection = paymentsResult.status === 'fulfilled' ? paymentsResult.value : null;
    const ledgerRows = ledgerProjection?.rows || [];
    const paymentRows = paymentsProjection?.rows || [];
    const readState = {
        wallet: wallet ? 'ready' : 'missing',
        ledger: !wallet || !isAdmin ? 'unavailable' : ledgerResult.status === 'fulfilled' ? 'ready' : 'failed',
        payments: paymentsResult.status === 'fulfilled' ? 'ready' : 'failed',
        paymentMethods: 'unavailable',
        financeMetrics: !wallet || !isAdmin ? 'unavailable' : financeMetricsResult.status === 'fulfilled' ? 'ready' : 'failed',
    };

    return {
        wallet,
        ledger: ledgerRows.slice(0, safeLimit),
        paymentMethods: [],
        payments: paymentRows.slice(0, safeLimit),
        financeMetrics: financeMetricsResult.status === 'fulfilled' ? financeMetricsResult.value : null,
        hasMore: {
            ledger: readState.ledger === 'ready' && ledgerProjection?.totalCount !== null
                ? ledgerProjection.totalCount > safeLimit
                : ledgerRows.length > safeLimit,
            payments: readState.payments === 'ready' && paymentsProjection?.totalCount !== null
                ? paymentsProjection.totalCount > safeLimit
                : paymentRows.length > safeLimit,
        },
        totalCounts: {
            ledger: readState.ledger === 'ready' ? ledgerProjection?.totalCount ?? null : null,
            payments: readState.payments === 'ready' ? paymentsProjection?.totalCount ?? null : null,
        },
        readState,
        partialFailure: Object.values(readState).some((state) => state === 'failed'),
        limit: safeLimit,
    };
};
