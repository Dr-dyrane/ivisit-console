import { COPILOT_COMMAND_IDS, CopilotContractError } from './model/copilotContracts';
import {
  executeCopilotCommand,
  getCopilotAuditReceipts,
} from './services/consoleCopilotExecutionService';

const createStorage = () => {
  const values = new Map();
  return {
    getItem: jest.fn((key) => values.get(key) || null),
    setItem: jest.fn((key, value) => values.set(key, value)),
  };
};

describe('Console Copilot limited executor', () => {
  it('opens an allowlisted idempotent workflow and stores a bounded receipt', async () => {
    const navigate = jest.fn();
    const storage = createStorage();
    const receipt = await executeCopilotCommand(
      { id: COPILOT_COMMAND_IDS.OPEN_SCHEDULES },
      {
        actionId: 'prepare.schedules',
        navigate,
        storage,
        now: () => new Date('2026-07-17T12:00:00.000Z'),
      },
    );

    expect(navigate).toHaveBeenCalledWith('/doctors?copilot=schedule');
    expect(receipt).toEqual({
      actionId: 'prepare.schedules',
      commandId: COPILOT_COMMAND_IDS.OPEN_SCHEDULES,
      completedAt: '2026-07-17T12:00:00.000Z',
    });
    expect(getCopilotAuditReceipts(storage)).toEqual([receipt]);
  });

  it('rejects arbitrary routes and data commands before navigation', async () => {
    const navigate = jest.fn();
    await expect(executeCopilotCommand(
      { id: 'workflow.open_anything', path: '/admin', payload: { verified: true } },
      { actionId: 'unsafe', navigate },
    )).rejects.toBeInstanceOf(CopilotContractError);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('rejects an allowlisted command when it does not match the confirmed action', async () => {
    const navigate = jest.fn();
    await expect(executeCopilotCommand(
      { id: COPILOT_COMMAND_IDS.OPEN_FINANCE },
      { actionId: 'prepare.schedules', navigate },
    )).rejects.toThrow('does not match the confirmed workflow');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not report a successful navigation as failed when browser storage is unavailable', async () => {
    const navigate = jest.fn();
    const storage = {
      getItem: jest.fn(() => null),
      setItem: jest.fn(() => {
        throw new Error('Storage denied');
      }),
    };

    await expect(executeCopilotCommand(
      { id: COPILOT_COMMAND_IDS.OPEN_REQUESTS },
      { actionId: 'review.requests', navigate, storage },
    )).resolves.toMatchObject({
      actionId: 'review.requests',
      commandId: COPILOT_COMMAND_IDS.OPEN_REQUESTS,
    });
    expect(navigate).toHaveBeenCalledWith('/emergencies');
  });
});

test('navigates only to the registered request receiver with a validated UUID', async () => {
  const navigate=jest.fn();
  const requestId='00000000-1111-4000-8000-000000000007';
  await executeCopilotCommand({id:COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL,requestId},{actionId:'emergency.request_detail',navigate, storage:null});
  expect(navigate).toHaveBeenCalledWith('/emergencies?id='+requestId);
  await expect(executeCopilotCommand({id:COPILOT_COMMAND_IDS.OPEN_REQUEST_DETAIL,requestId},{actionId:'review.requests',navigate,storage:null})).rejects.toThrow();
});

test('selected Map handoff is an explicit allowlisted action, without record ID in URL',async()=>{
 const navigate=jest.fn();
 const requestId='12345678-1234-4234-a234-123456789abc';
 const command={id:COPILOT_COMMAND_IDS.OPEN_LIVE_MAP,requestId};
 await executeCopilotCommand(command,{actionId:'emergency.map',navigate,storage:null});
 expect(navigate).toHaveBeenCalledWith('/map',{state:{iviMapRequestId:requestId}});
 navigate.mockClear();
 await expect(executeCopilotCommand(command,{actionId:'track.live',navigate,storage:null})).rejects.toThrow();
 expect(navigate).not.toHaveBeenCalled();
});
