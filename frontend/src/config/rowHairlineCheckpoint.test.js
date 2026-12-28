import fs from 'fs';
import path from 'path';

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

describe('shared row hairline checkpoint', () => {
  test.each([
    'components/mobile/canon/Loading.jsx',
    'components/common/FilterSheet.jsx',
    'components/mobile/MobileToday.jsx',
    'components/tablet/TabletToday.jsx',
    'components/tablet/TabletCollectionPage.jsx',
    'features/copilot/components/ProposalSummary.jsx',
  ])('%s does not bypass row-family divider policy', (file) => {
    expect(read(file)).not.toMatch(/<Hairline\b|<RowGroupDivider\b|className=["'][^"']*\bh-px\b/);
  });

  test('navigation and metrics are explicitly typed rather than inheriting workflow field separators', () => {
    const copilot = read('features/copilot/variants/MobileCopilotSheet.jsx');
    expect(copilot).toContain('evidenceGroups.map((group,i)=><WorkflowGroup key={i} family="metric" iconRows>{group.map');
    expect(copilot).toContain('actionGroups.map((group,groupIndex)=><WorkflowGroup key={groupIndex} family="navigation" iconRows>{group.map');
    expect(copilot).toContain('urgentGroups.map((group,i)=><WorkflowGroup key={i} family="metric" iconRows>{group.map');
    expect(read('components/modals/hospital/HospitalOverview.jsx')).toContain('<WorkflowGroup family="navigation" iconRows>{rows');
    const workspace = read('components/pages/hospitals/HospitalRecordWorkspace.jsx');
    expect(workspace).toContain('<WorkflowGroup family="navigation" iconRows>{formData.address');
    expect(workspace).toContain('<WorkflowGroup iconRows>{[[\'Address\'');
  });

  test('shared detail groups retain intentional field dividers through the policy', () => {
    const details = read('components/mobile/MobileDetailIslands.jsx');
    expect(details).toContain('data-row-family="field"');
    expect(details).toContain('<RowGroupDivider family="field" needed inset={56}/>');
    expect(details).not.toContain('<Hairline');
  });
});
