import React from 'react';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { AnalyticsExperience } from './AnalyticsExperience';

export const AnalyticsDesktopWorkspace = props => (
  <WorkspaceStage activePath="/analytics">
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
      <AnalyticsExperience {...props} presentation="adaptive"/>
    </div>
  </WorkspaceStage>
);
