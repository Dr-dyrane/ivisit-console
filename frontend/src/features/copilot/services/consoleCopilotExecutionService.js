import { COPILOT_COMMAND_IDS, validateCopilotCommand } from '../model/copilotContracts';
import { requireOrganizationScope, scopedOrganizationDestination } from '../../../app/organizationScopePolicy';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';

const AUDIT_STORAGE_KEY = 'ivisit.console.copilot.audit.v1';
const MAX_AUDIT_RECEIPTS = 25;

const readAuditReceipts = (storage) => {
  if (!storage) return [];
  try {
    const parsed = JSON.parse(storage.getItem(AUDIT_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.slice(-MAX_AUDIT_RECEIPTS) : [];
  } catch {
    return [];
  }
};

const writeAuditReceipt = (storage, receipt) => {
  if (!storage) return;
  try {
    const next = [...readAuditReceipts(storage), receipt].slice(-MAX_AUDIT_RECEIPTS);
    storage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The workflow has already opened. A browser storage restriction must not
    // turn a successful, idempotent navigation into a false execution failure.
  }
};

export const executeCopilotCommand = async (command, {
  actionId,
  actor,
  navigate,
  now = () => new Date(),
  storage = typeof window !== 'undefined' ? window.sessionStorage : null,
} = {}) => {
  const parsed = validateCopilotCommand(command);
  const registered = getCopilotCommand(parsed.id);

  if (!registered || registered.authority !== 'route-navigation' || registered.idempotent !== true) {
    throw new Error('This Ivi action is not available.');
  }
  if (typeof actionId !== 'string' || !registered.actionIds.includes(actionId)) {
    throw new Error('This Ivi action does not match the confirmed workflow.');
  }
  if (typeof navigate !== 'function') {
    throw new Error('Navigation is unavailable.');
  }

  const isOrganizationAction=actionId.startsWith('organization.');
  if(isOrganizationAction!==Boolean(parsed.organizationId))throw new Error('This Ivi action does not match the selected organization.');
  const organizationId=isOrganizationAction?requireOrganizationScope(actor,parsed.organizationId):null;
  const receipt = {
    actionId,
    commandId: registered.id,
    completedAt: now().toISOString(),
  };

  const regularDestination = parsed.id === COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL
    ? `${registered.destination}?id=${encodeURIComponent(parsed.requestId)}`
    : registered.destination;
  const destination=organizationId?scopedOrganizationDestination(
    parsed.id===COPILOT_COMMAND_IDS.OPEN_APPROVALS?regularDestination+'?queue=organizations':regularDestination,organizationId):regularDestination;
  if (parsed.id === COPILOT_COMMAND_IDS.OPEN_LIVE_MAP && parsed.requestId) {
    if (actionId !== 'emergency.map') throw new Error('This Ivi action does not match the selected request.');
    navigate(destination,{state:{iviMapRequestId:parsed.requestId}});
  } else navigate(destination);
  writeAuditReceipt(storage, receipt);
  return receipt;
};

export const getCopilotAuditReceipts = (storage = typeof window !== 'undefined'
  ? window.sessionStorage
  : null) => readAuditReceipts(storage);
