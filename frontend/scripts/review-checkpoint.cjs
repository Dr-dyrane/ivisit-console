// Recovery checkpoint: build only committed source; preserve source and the exact
// compiled output separately. Production and Vercel builds never use this local gate.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const must=(ok,message)=>{if(!ok)throw new Error(message);};
const realFile=file=>{must(fs.statSync(file).isFile(),'Missing checkpoint file: '+file);return {file:path.basename(file),bytes:fs.statSync(file).size,sha256:sha(file)};};
function cleanSource(cwd){
  const root=git(cwd,'rev-parse','--show-toplevel');
  must(!git(root,'status','--porcelain=v1','--untracked-files=all'),'Commit all intended source changes before a review build. Never build uncheckpointed source.');
  return {root,revision:git(root,'rev-parse','HEAD'),tree:git(root,'rev-parse','HEAD^{tree}')};
}
function beforeBuild({cwd=process.cwd(),env=process.env}={}){
  const source=cleanSource(cwd);
  must(env.BUILD_PATH,'Review requires a separate BUILD_PATH');
  const build=path.resolve(cwd,env.BUILD_PATH);
  must(!fs.existsSync(build)||fs.readdirSync(build).length===0,'Review output already exists; use a new empty BUILD_PATH to preserve older previews');
  const parent=path.resolve(env.IVISIT_CHECKPOINT_DIR||path.join(os.homedir(),'ivisit-preview-checkpoints'));
  const relative=path.relative(source.root,parent);
  must(relative.startsWith('..'+path.sep)||path.isAbsolute(relative),'Checkpoint directory must be outside the Git working tree');
  const buildRel=path.relative(source.root,build);
  must(buildRel.startsWith('..'+path.sep)||path.isAbsolute(buildRel),'Review build must be outside the Git working tree');
  const checkpoint=path.join(parent,`${new Date().toISOString().replace(/[:.]/g,'-')}-${source.revision.slice(0,12)}-${crypto.randomUUID().slice(0,8)}`);
  fs.mkdirSync(checkpoint,{recursive:true});
  const archive=path.join(checkpoint,'source.zip');
  git(source.root,'archive','--format=zip',`--output=${archive}`,source.revision);
  const baseline=git(source.root,'rev-parse','origin/main');
  git(source.root,'merge-base','--is-ancestor',baseline,source.revision);
  const bundle=path.join(checkpoint,'source.bundle');
  // Each review bundle contains all source deltas since a named durable baseline.
  // The source ZIP also stands alone even if the baseline repo is unavailable.
  git(source.root,'bundle','create',bundle,'HEAD',...(source.revision===baseline?[]:[`^${baseline}`]));
  git(source.root,'bundle','verify',bundle);
  must(cleanSource(cwd).revision===source.revision,'Source changed during checkpoint');
  const manifest={schema:1,status:'source-secured',revision:source.revision,tree:source.tree,baseline,version:env.REACT_APP_CONSOLE_BUILD_VERSION||null,source:[realFile(archive),realFile(bundle)]};
  fs.writeFileSync(path.join(checkpoint,'receipt.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log('Review source checkpoint:',checkpoint);
  return {checkpoint,build,manifest,cwd};
}
function afterBuild(state){
  const {checkpoint,build,manifest,cwd}=state;
  const current=cleanSource(cwd);
  must(current.revision===manifest.revision&&current.tree===manifest.tree,'Source changed during compile; refusing review handoff');
  must(fs.existsSync(path.join(build,'index.html'))&&fs.existsSync(path.join(build,'asset-manifest.json')),'Build output missing');
  const archive=path.join(checkpoint,'compiled.tar.gz');
  execFileSync('tar',['-czf',archive,'-C',build,'.'],{stdio:'inherit'});
  const receipt={...manifest,status:'compiled-secured',artifact:realFile(archive),assetManifest:sha(path.join(build,'asset-manifest.json'))};
  fs.writeFileSync(path.join(checkpoint,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
  verify(checkpoint);
  console.log('Review checkpoint verified:',checkpoint,'Upload source.bundle, source.zip, compiled.tar.gz and receipt.json to independent durable storage before handoff.');
  return receipt;
}
function verify(checkpoint){
  const receipt=JSON.parse(fs.readFileSync(path.join(checkpoint,'receipt.json'),'utf8'));
  must(receipt.schema===1&&receipt.status==='compiled-secured','Incomplete review checkpoint');
  for(const file of [...receipt.source,receipt.artifact]){const actual=realFile(path.join(checkpoint,file.file));must(actual.sha256===file.sha256&&actual.bytes===file.bytes,'Checkpoint bytes changed: '+file.file);}
  return receipt;
}
if(require.main===module){try{const receipt=verify(process.argv[2]);console.log('Verified checkpoint',receipt.revision,receipt.artifact.sha256);}catch(error){console.error(error.message);process.exitCode=1;}}
module.exports={cleanSource,beforeBuild,afterBuild,verify};
