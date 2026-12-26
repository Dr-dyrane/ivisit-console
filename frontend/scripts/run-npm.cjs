// Avoid spawnSync('npm.cmd') EINVAL on Windows without shell interpolation.
// npm_execpath is npm's JS entry when invoked via npm; otherwise use cmd.exe
// for the fixed internal npm scripts. No user-controlled arguments.
const { spawnSync } = require('node:child_process');
function runNpm(args, options={}) {
  if (process.platform !== 'win32') return spawnSync('npm',args,options);
  if (process.env.npm_execpath && /npm-cli\.js$/i.test(process.env.npm_execpath))
    return spawnSync(process.execPath,[process.env.npm_execpath,...args],options);
  if (!args.every(arg=>/^[\w:.=-]+$/.test(arg))) throw Error('Unsafe internal npm argument');
  return spawnSync(process.env.ComSpec || 'cmd.exe',['/d','/s','/c','npm.cmd',...args],options);
}
module.exports={runNpm};
