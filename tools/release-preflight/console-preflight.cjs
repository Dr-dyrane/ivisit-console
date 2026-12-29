'use strict';
const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function checkBuild(source, revision, version, flags = []) {
  assert.match(revision, /^[0-9a-f]{40}$/);
  assert.match(version, /^v\d+\.\d+\.\d+$/);
  function expectLiteral(key, value) {
    assert.match(key, /^REACT_APP_[A-Z0-9_]+$/);
    const seen = [...source.matchAll(new RegExp('(?:^|[^\\w$])(?:"'+key+'"|'+key+')\\s*:\\s*("(?:(?:\\\\.)|[^"\\\\])*")','g'))]
      .map(match => JSON.parse(match[1]));
    assert(seen.length > 0 && seen.every(actual => actual === value), 'Wrong or missing compiled value: '+key);
  }
  expectLiteral('REACT_APP_CONSOLE_BUILD_REVISION', revision);
  expectLiteral('REACT_APP_CONSOLE_BUILD_VERSION', version);
  for (const flag of flags) {
    const split = flag.indexOf('=');
    assert(split > 0, 'Expected KEY=value for each flag');
    expectLiteral(flag.slice(0,split), flag.slice(split+1));
  }
}
function readyId(inspect) {
  const id = inspect.match(/^\s*id\s+(dpl_[A-Za-z0-9]+)\s*$/m)?.[1];
  assert(id && /^\s*status\s+[^\r\n]*?\bReady\s*$/m.test(inspect) && /^\s*target\s+production\s*$/m.test(inspect), 'Expected a Ready production-target deployment');
  return id;
}
function compareArtifacts(stageInspect, publicInspect, stageBytes, publicBytes) {
  const id = readyId(stageInspect);
  assert.equal(readyId(publicInspect), id, 'Production domain points to a different deployment (even same-SHA rebuilds fail)');
  const digest = sha256(stageBytes);
  assert.equal(sha256(publicBytes), digest, 'Serving bundle differs from the tested bundle');
  return {id, digest};
}
if (require.main === module) {
  try {
    const [mode,...args] = process.argv.slice(2);
    if (mode==='build' && args.length>=3) {
      const [file,rev,version,...flags]=args, bytes=readFileSync(file);
      checkBuild(bytes.toString('utf8'),rev,version,flags);
      console.log(JSON.stringify({result:'BUILD_PREFLIGHT_PASS',revision:rev,version,digest:sha256(bytes)}));
    } else if (mode==='compare' && args.length===4) {
      const [si,pi,sb,pb] = args;
      console.log(JSON.stringify({result:'SERVING_ARTIFACT_MATCH',...compareArtifacts(readFileSync(si,'utf8'),readFileSync(pi,'utf8'),readFileSync(sb),readFileSync(pb))}));
    } else throw Error('Use build <bundle> <40-char SHA> <vX.Y.Z> [KEY=value] or compare <stage-inspect> <production-domain-inspect> <stage-bundle> <public-bundle>');
  } catch(e) { console.error(e.message); process.exitCode=1; }
}
module.exports={checkBuild,readyId,compareArtifacts};
