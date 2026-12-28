import { isScheduleCreateQuestion } from './iviScheduleIntent';
jest.mock('../../services/staff-scheduling/iviSchedule',()=>({canOfferIviSchedule:jest.fn()}));
test.each(['add shift','please create a clinician shift','I need to schedule a staff shift','can you add a doctor schedule','help me set up a shift'])('identifies a draft request: %s',q=>expect(isScheduleCreateQuestion(q)).toBe(true));
test.each(['how do I add a shift','who is on shift tomorrow','add an appointment','schedule a patient visit','cancel a shift','add a driver shift','schedule an ambulance shift','how to schedule a shift'])('does not conflate other requests: %s',q=>expect(isScheduleCreateQuestion(q)).toBe(false));
