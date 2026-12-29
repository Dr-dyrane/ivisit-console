'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {resolve}=require('node:path');
const cwd=resolve(__dirname,'../../frontend');
const config=require('../../frontend/vercel.json');
const subject='Reconcile public Console source with verified build [ivisit-sync-20261229-5019ebf6]';
const run=(branch,message)=>spawnSync('sh',['-c',config.ignoreCommand],{
  cwd,
  env:{PATH:process.env.PATH||'/usr/bin:/bin',...(branch===undefined?{}:{VERCEL_GIT_COMMIT_REF:branch}),...(message===undefined?{}:{VERCEL_GIT_COMMIT_MESSAGE:message})},
  encoding:'utf8',
}).status;
test('only the exact synchronization subject on main skips the Git build',()=>{
  assert.equal(run('main',subject),0);
  assert.equal(run('main',subject+'\n\nFull source synchronization.'),0);
  assert.equal(run('reconcile-console-source-ci-20261229',subject),1);
  assert.equal(run('main','Reconcile public Console source with verified build'),1);
  assert.equal(run('main','Unrelated subject\n'+subject),1);
  assert.equal(run('main',subject+' extra'),1);
  assert.equal(run('main',undefined),1);
  assert.equal(run(undefined,undefined),1);
});
