'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {checkBuild,compareArtifacts}=require('./console-preflight.cjs');
const {preflight}=require('./sql-preflight.cjs');
const rev='e'.repeat(40);
const source='({REACT_APP_CONSOLE_BUILD_REVISION:"'+rev+'",REACT_APP_CONSOLE_BUILD_VERSION:"v1.0.76",REACT_APP_CONSOLE_CREATE_USER:"true"})';
const inspect=id=>'id '+id+'\ntarget production\nstatus ● Ready\n';
test('version/revision/flag mismatches are rejected before smoke',()=>{
 checkBuild(source,rev,'v1.0.76',['REACT_APP_CONSOLE_CREATE_USER=true']);
 assert.throws(()=>checkBuild(source,'f'.repeat(40),'v1.0.76'));
 assert.throws(()=>checkBuild(source,rev,'v1.0.77'));
 assert.throws(()=>checkBuild(source,rev,'v1.0.76',['REACT_APP_CONSOLE_CREATE_USER=false']));
});
test('a same-source rebuild and mismatched deployed bytes both fail',()=>{
 compareArtifacts(inspect('dpl_Foo'),inspect('dpl_Foo'),Buffer.from(source),Buffer.from(source));
 assert.throws(()=>compareArtifacts(inspect('dpl_Foo'),inspect('dpl_Bar'),Buffer.from(source),Buffer.from(source)));
 assert.throws(()=>compareArtifacts(inspect('dpl_Foo'),inspect('dpl_Foo'),Buffer.from(source),Buffer.from(source+';')));
});
test('SQL and procedural syntax are parsed without database execution',async()=>{
 assert.deepEqual(await preflight('BEGIN; DO $$ BEGIN NULL; END; $$; COMMIT;'),{statements:3,plpgsqlBlocks:1});
 await assert.rejects(preflight('SELECT FROM ;'));
 await assert.rejects(preflight('DO $$ BEGIN IF THEN NULL; END IF; END; $$;'));
});
