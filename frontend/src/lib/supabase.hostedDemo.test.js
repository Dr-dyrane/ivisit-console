import { DEMO_SESSION_KEY } from '../demo/demoSession';
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn(() => ({})) }));
test('hosted Demo never constructs a live client, even when production credentials are configured', () => {
  const oldUrl=process.env.REACT_APP_SUPABASE_URL;
  const oldKey=process.env.REACT_APP_SUPABASE_ANON_KEY;
  const oldDemo=process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO;
  process.env.REACT_APP_SUPABASE_URL='https://live.example.invalid';
  process.env.REACT_APP_SUPABASE_ANON_KEY='production-looking-key';
  process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO='false';
  sessionStorage.setItem(DEMO_SESSION_KEY,'synthetic');
  try {
    jest.isolateModules(() => {
      const sdk=require('@supabase/supabase-js');
      sdk.createClient.mockImplementation(() => ({}));
      const { hostedDemoEnabled, demoPreviewEnabled, installPreviewDemoStore }=require('./supabase');
      expect(hostedDemoEnabled).toBe(true);
      expect(demoPreviewEnabled).toBe(true);
      expect(sdk.createClient).not.toHaveBeenCalled();
      const fetchLocal=jest.fn();
      installPreviewDemoStore({ fetchLocal, user:{id:'synthetic'} });
      expect(sdk.createClient).toHaveBeenCalledTimes(1);
      expect(sdk.createClient).toHaveBeenCalledWith('https://console-demo.invalid','isolated-demo-only',
        expect.objectContaining({global:{fetch:fetchLocal},auth:expect.objectContaining({persistSession:false,autoRefreshToken:false})}));
    });
  } finally {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    for (const [name,value] of Object.entries({REACT_APP_SUPABASE_URL:oldUrl, REACT_APP_SUPABASE_ANON_KEY:oldKey, REACT_APP_IVISIT_SYNTHETIC_DEMO:oldDemo})) {
      if(value===undefined)delete process.env[name];else process.env[name]=value;
    }
  }
});
