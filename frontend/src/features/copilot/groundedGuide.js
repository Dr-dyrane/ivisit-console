import { COPILOT_COMMAND_IDS as C } from './model/copilotContracts';
import { getCopilotCommand } from './registry/copilotCommandRegistry';

const topic = (id,title,roles,keywords,commandId,actionId,steps) => Object.freeze({
  id,title,roles:Object.freeze(roles),keywords:Object.freeze(keywords),commandId,actionId,steps:Object.freeze(steps.map(Object.freeze)),
});

const GUIDE_TOPICS = Object.freeze([
  topic('add-hospital','Add a hospital',['org_admin'],['add hospital','register hospital','new hospital','claim hospital','add a hospital'],C.OPEN_FACILITIES,'organization.facilities',[
    {title:'Open Hospitals',body:'Select Add hospital to begin.'},
    {title:'Identify the hospital',body:'Search the existing directory first. Follow the existing listing or new hospital path, then confirm its location.'},
    {title:'Review and submit',body:'Add the required evidence when prompted and review your submission. Verification is a separate approval, not automatic.'},
  ]),
  topic('beds','Manage bed capacity',['org_admin'],['bed capacity','available beds','update beds','manage beds','bed availability'],C.OPEN_HOSPITAL_BEDS,'manage.beds',[
    {title:'Find the facility',body:'Choose the hospital within your assigned scope.'},
    {title:'Review bed capacity',body:'Open the bed capacity view. Check the current availability before changing anything.'},
    {title:'Use the facility controls',body:'Only the available controls can update capacity; review the change there before saving.'},
  ]),
  topic('requests','Review emergency requests',['admin','org_admin','provider','dispatcher'],['emergency request','review request','patient request','emergency requests','review requests'],C.OPEN_REQUESTS,'review.requests',[
    {title:'Open Requests',body:'Use the request directory to find the relevant request.'},
    {title:'Open the record',body:'Review the current status, patient and assigned service details shown in your scope.'},
    {title:'Follow the available action',body:'The request sheet shows the next action allowed for your role and the current status.'},
  ]),
  topic('map','Track a live ride',['admin','org_admin','provider','dispatcher'],['live map','track ride','tracking','track ambulance','track a ride','track a live ride'],C.OPEN_LIVE_MAP,'track.live',[
    {title:'Open Live Map',body:'The map shows operational locations you are permitted to see.'},
    {title:'Select a ride',body:'Choose the request or assigned ambulance to focus the map.'},
    {title:'Read the tracking state',body:'Use the visible route and tracking details. When location or telemetry is unavailable, do not treat an estimate as a live position.'},
  ]),
]);

export const getGuideTopics = (profile, canReach, canCreateHospital) => !profile?.id || typeof canReach !== 'function' ? [] :
  GUIDE_TOPICS.filter(entry => entry.roles.includes(profile.role) &&
    canReach(profile,getCopilotCommand(entry.commandId)?.destination) &&
    (entry.id !== 'add-hospital' || canCreateHospital === true));

const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export const findGuideTopics = (question, topics) => {
  const query = ' ' + normalize(question) + ' ';
  if (!normalize(question)) return [];
  return topics.filter(entry => [entry.title,...entry.keywords].some(keyword=>query.includes(' '+normalize(keyword)+' ')));
};

export const getGuideCommand = (topicId,topics) => {
  const entry = topics.find(candidate=>candidate.id===topicId);
  if (!entry) return null;
  const registered = getCopilotCommand(entry.commandId);
  if (!registered || !registered.actionIds.includes(entry.actionId)) return null;
  return {command:{id:entry.commandId},actionId:entry.actionId};
};
