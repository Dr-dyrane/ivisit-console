'use strict';
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const parser=require('libpg-query');

async function preflight(sql) {
  const ast=await parser.parse(sql);
  assert(ast.stmts.length,'Empty SQL input');
  const language = options => options?.find(x=>x.DefElem?.defname==='language')?.DefElem?.arg?.String?.sval?.toLowerCase();
  const expected = ast.stmts.filter(({stmt}) =>
    (stmt.DoStmt && (language(stmt.DoStmt.args) ?? 'plpgsql') === 'plpgsql') ||
    (stmt.CreateFunctionStmt && language(stmt.CreateFunctionStmt.options) === 'plpgsql')).length;
  const compiled = expected ? (await parser.parsePlPgSQL(sql)).plpgsql_funcs.length : 0;
  assert.equal(compiled,expected,'PL/pgSQL coverage mismatch');
  return {statements:ast.stmts.length,plpgsqlBlocks:compiled};
}
if(require.main===module) (async()=>{
  assert.equal(process.argv.length,3,'Use: node sql-preflight.cjs <reviewed.sql>');
  const result=await preflight(readFileSync(process.argv[2],'utf8'));
  console.log(JSON.stringify({result:'SQL_SYNTAX_PASS',...result,executed:false}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={preflight};
