const { test } = require('node:test');
const assert = require('node:assert/strict');
const { syntheticPreviewEnv } = require('./build-synthetic-preview.cjs');
test('synthetic preview cannot omit previously approved clinical demo features',()=>{
  const env=syntheticPreviewEnv({BUILD_PATH:'/tmp/synthetic',REACT_APP_SUPABASE_URL:'https://production.invalid',REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED:'false',REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED:'true',REACT_APP_HOSPITAL_CREATE_CONTRACT:'true',REACT_APP_AMBULANCE_RETIREMENT_ENABLED:'true'});
  assert.equal(env.REACT_APP_SUPABASE_URL,'http://127.0.0.1:4568');
  assert.equal(env.REACT_APP_SUPABASE_ANON_KEY,'demo');
  assert.equal(env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED,'false');
  assert.equal(env.REACT_APP_HOSPITAL_CREATE_CONTRACT,'false');
  assert.equal(env.REACT_APP_AMBULANCE_RETIREMENT_ENABLED,'false');
  for(const flag of ['REACT_APP_IVISIT_SYNTHETIC_DEMO','REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED','REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED','REACT_APP_CASH_FULFILLMENT_ENABLED']) assert.equal(env[flag],'true');
});
test('synthetic preview requires a deliberately separate output directory',()=>assert.throws(()=>syntheticPreviewEnv({}),/BUILD_PATH/));
test('production-safe synthetic preview preserves required media flags and disables unsupported combined cash',()=>{
  const env=syntheticPreviewEnv({BUILD_PATH:'/tmp/synthetic',SYNTHETIC_PREVIEW_PROFILE:'production-safe',
    REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED:'false',REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED:'false',
    REACT_APP_CASH_FULFILLMENT_ENABLED:'true'});
  assert.equal(env.REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED,'true');
  assert.equal(env.REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED,'true');
  assert.equal(env.REACT_APP_CASH_FULFILLMENT_ENABLED,'false');
  assert.throws(()=>syntheticPreviewEnv({BUILD_PATH:'/tmp/synthetic',SYNTHETIC_PREVIEW_PROFILE:'unknown'}),/Unknown/);
});
