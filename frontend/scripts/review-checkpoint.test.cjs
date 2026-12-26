const {test}=require('node:test'); const assert=require('node:assert/strict'); const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const {execFileSync}=require('node:child_process');const {beforeBuild,afterBuild,verify}=require('./review-checkpoint.cjs');
test('review requires committed source, archives exact compiled output, and detects altered bytes',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ivisit-checkpoint-test-')),repo=path.join(tmp,'repo'),build=path.join(tmp,'build'),store=path.join(tmp,'checkpoints');fs.mkdirSync(repo);fs.mkdirSync(build);
  const git=(...args)=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
  try{git('init');git('config','user.email','fixture@example.invalid');git('config','user.name','Fixture');fs.writeFileSync(path.join(repo,'file.txt'),'baseline');git('add','file.txt');git('commit','-m','base');git('update-ref','refs/remotes/origin/main','HEAD');fs.writeFileSync(path.join(repo,'file.txt'),'updated');
    const opts={cwd:repo,env:{BUILD_PATH:build,IVISIT_CHECKPOINT_DIR:store,REACT_APP_CONSOLE_BUILD_VERSION:'test'}};assert.throws(()=>beforeBuild(opts),/Commit all intended/);git('add','file.txt');git('commit','-m','update');
    const state=beforeBuild(opts);fs.writeFileSync(path.join(build,'index.html'),'<html>test</html>');fs.writeFileSync(path.join(build,'asset-manifest.json'),'{}');const receipt=afterBuild(state);assert.equal(verify(state.checkpoint).revision,receipt.revision);assert.equal(receipt.status,'compiled-secured'); assert.throws(()=>beforeBuild(opts),/output already exists/);
    fs.appendFileSync(path.join(state.checkpoint,'compiled.tar.gz'),'tamper');assert.throws(()=>verify(state.checkpoint),/bytes changed/);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
