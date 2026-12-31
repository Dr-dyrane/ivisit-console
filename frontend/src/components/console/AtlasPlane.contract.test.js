import fs from 'fs';
const read = path => fs.readFileSync(path, 'utf8');
describe('Atlas-first page surface law', () => {
  it('defaults the shared desktop directory to canvas and reserves sheet material for opt-in boundaries', () => {
    const sheet = read('src/components/console/ActivitySheet.jsx');
    expect(sheet).toContain('hideCountWhenSinglePage = false, canvas = true');
    expect(sheet).toContain('data-atlas-plane={canvas ? "canvas" : "sheet"}');
    expect(sheet).toContain('canvas ? "bg-transparent" :');
    expect(sheet).toContain('!canvas &&');
    expect(read('src/components/console/WorkspaceStage.jsx')).toContain('data-atlas-plane={canvas ? "canvas" : "sheet"}');
  });
  it('keeps individually painted desktop records off enclosing decorative panels', () => {
    const files = ['users/UsersDesktopWorkspace.jsx','insurance/InsuranceDesktopWorkspace.jsx','subscriptions/SubscriptionsDesktopWorkspace.jsx','wallet/PaymentsDesktopWorkspace.jsx','health-news/HealthNewsDesktopWorkspace.jsx','organizations/OrganizationsDesktopWorkspace.jsx'];
    for (const file of files) {
      const source = read('src/components/pages/'+file);
      expect(source).toContain('mt-3 min-h-0 flex-1 overflow-y-auto py-3 no-scrollbar');
      expect(source).not.toContain('overflow-y-auto rounded-card bg-background/30');
      expect(source).not.toContain('overflow-y-auto rounded-card surface-group');
    }
  });
  it('keeps tablet count, controls and grouped records separate from decorative page surfaces', () => {
    const source = read('src/components/tablet/TabletCollectionPage.jsx');
    expect(source).toContain('data-atlas-plane="canvas" className="flex min-h-0 flex-1 flex-col overflow-hidden"');
    expect(source).toContain('records.length === 1 ? renderRecord(records[0])');
    expect(source).toContain('className={GROUP_PANEL_PAGE_CANVAS} data-atlas-record-group');
    expect(source).toContain('standalone={!groupRecords && records.length === 1}');
    expect(source).not.toContain('rounded-card bg-card/68 shadow-e2 backdrop-blur-xl');
  });
});
