import {buttonVariants} from './button';
test('navbar action uses the original Requests adaptive control, not a monochrome CTA',()=>{const cls=buttonVariants({variant:'navbar'});expect(cls).toContain('surface-control');expect(cls).toContain('text-foreground');expect(cls).not.toContain('bg-primary');expect(cls).not.toContain('text-background');});
