export const TABLE_NAME = 'emergency_requests';
export const EMERGENCY_CREATE_FACILITY_LIMIT = 100;
export const SUPPORTED_CONSOLE_SERVICE_TYPES = new Set(['ambulance', 'bed', 'booking']);
export const EMERGENCY_PAYMENT_RETRY_UNAVAILABLE_REASON =
  'Payment retry is unavailable until an authorized receiver is connected.';

export const ORGANIZATION_OPERATOR_ROLES = new Set(['org_admin', 'dispatcher']);
export const EMERGENCY_AUTH_SCOPE = {
  userIdField: 'user_id',
  orgIdField: 'hospital_id',
  providerIdField: 'responder_id',
  resourceType: 'emergency',
};

export const EMERGENCY_REQUEST_SORT_FIELDS = new Set([
  'created_at',
  'updated_at',
  'display_id',
  'service_type',
  'status',
  'hospital_name',
  'payment_status',
]);


