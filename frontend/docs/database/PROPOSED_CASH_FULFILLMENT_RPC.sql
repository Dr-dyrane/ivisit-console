-- REVIEW CANDIDATE ONLY. Apply from ivisit-app's canonical core RPC pillar
-- after comparing the live schema and running the established DB contract/E2E tests.
-- No existing patient-app or payment RPC semantics are changed.
-- A single transaction: if reservation/offer fails, the payment, fee ledger,
-- resource updates and canonical notification records all roll back.
CREATE OR REPLACE FUNCTION public.console_approve_cash_and_fulfill(
    p_payment_id UUID,
    p_request_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_payment JSONB;
    v_accept JSONB;
    v_request public.emergency_requests%ROWTYPE;
    v_assignment public.emergency_responder_assignments%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
    -- Canonical approval locks the exact payment/request pair, enforces role
    -- and organization, debits platform fee once, and runs resource triggers.
    v_payment := public.approve_cash_payment(p_payment_id, p_request_id);
    IF NOT COALESCE((v_payment->>'success')::BOOLEAN, false) THEN
        RAISE EXCEPTION '%', COALESCE(v_payment->>'error', 'Cash approval failed');
    END IF;

    SELECT * INTO STRICT v_request FROM public.emergency_requests
    WHERE id = p_request_id FOR UPDATE;

    IF COALESCE(v_request.payment_status, '') NOT IN ('paid', 'completed') THEN
        RAISE EXCEPTION 'Cash approval could not be verified';
    END IF;

    IF v_request.service_type = 'bed' THEN
        IF v_request.status = 'in_progress' THEN
            -- The cash transition already reserves via the inventory trigger;
            -- accepting that same reservation must not decrement it again.
            v_accept := public.console_accept_bed_emergency(p_request_id, v_request.hospital_id, v_request.bed_number);
            IF NOT COALESCE((v_accept->>'success')::BOOLEAN, false) THEN
                RAISE EXCEPTION 'Bed acceptance could not be confirmed';
            END IF;
            SELECT * INTO STRICT v_request FROM public.emergency_requests WHERE id = p_request_id;
        END IF;
        IF v_request.status NOT IN ('accepted','arrived','completed') OR v_request.hospital_id IS NULL THEN
            RAISE EXCEPTION 'Bed acceptance could not be confirmed';
        END IF;
        RETURN jsonb_build_object('success', true, 'outcome', 'bed_accepted', 'request_id', p_request_id);
    ELSIF v_request.service_type = 'ambulance' THEN
        -- The established auto-assign trigger picks a ready in-scope unit
        -- using ambulance_dispatch_readiness_snapshot and records its offer.
        -- Do not create an additional offer or report dispatch merely because
        -- payment passed. No eligible offer = abort the entire transaction.
        SELECT * INTO v_assignment
        FROM public.emergency_responder_assignments
        WHERE id = v_request.current_responder_assignment_id
          AND emergency_request_id = p_request_id
        FOR UPDATE;
        IF NOT FOUND OR v_assignment.ambulance_id IS NULL OR v_assignment.responder_id IS NULL
           OR NOT (
               (v_request.status = 'in_progress' AND v_assignment.status = 'offered'
                  AND v_assignment.offer_expires_at > NOW())
               OR (v_request.status IN ('accepted','arrived') AND v_assignment.status IN ('accepted','arrived'))
           ) THEN
            RAISE EXCEPTION 'No eligible ambulance is ready. Cash was not approved by this action.';
        END IF;
        RETURN jsonb_build_object('success', true, 'outcome', 'offer_sent', 'request_id', p_request_id, 'assignment_id', v_assignment.id);
    END IF;
    RAISE EXCEPTION 'Unsupported request service';
END;
$$;
REVOKE ALL ON FUNCTION public.console_approve_cash_and_fulfill(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.console_approve_cash_and_fulfill(UUID, UUID) TO authenticated;
