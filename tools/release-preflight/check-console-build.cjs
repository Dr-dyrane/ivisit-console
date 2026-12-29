'use strict';
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {resolve,join}=require('node:path');
const assert=require('node:assert/strict');
const {checkBuild}=require('./console-preflight.cjs');

const root=resolve(__dirname,'../..');
const build=process.env.BUILD_PATH?resolve(process.env.BUILD_PATH):join(root,'frontend/build');
const manifest=JSON.parse(readFileSync(join(build,'asset-manifest.json'),'utf8'));
const entry=manifest.files?.['main.js'];
assert.match(entry,/^\/static\/js\/main\.[a-z0-9]+\.js$/);
const file=readFileSync(join(build,entry));
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const {version}=JSON.parse(readFileSync(join(root,'frontend/src/constants/consoleRelease.json'),'utf8'));
checkBuild(file.toString('utf8'),revision,'v'+version,[
  'REACT_APP_CONSOLE_CREATE_USER=true',
  'REACT_APP_IVISIT_LIVE_TELEMETRY_ART=true',
  'REACT_APP_IVI_LIVE_GUIDE_ENABLED=false',
  'REACT_APP_IVI_LANGUAGE_PREVIEW=false',
]);
console.log(JSON.stringify({result:'BUILD_PREFLIGHT_PASS',revision,version,digest:createHash('sha256').update(file).digest('hex')}));
