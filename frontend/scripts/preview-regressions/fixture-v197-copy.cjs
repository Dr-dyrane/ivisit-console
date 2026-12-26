const {setFixtureRole}=require('./native-fixture.cjs');
const {chromium}=require('playwright'),sp=require('./browser-runtime.cjs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:await sp.executablePath(),args:sp.args,headless:true}),o='http://127.0.0.1:4568';try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:false,reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
await p.route('**/*',r=>new URL(r.request().url()).origin===o?r.continue():r.abort());
await setFixtureRole(p,o,'org_admin');
// The approved V246 and V260 decisions removed address text from directory
// rows. Keep the faded-text tooltip interaction separately and assert the
// address is now exact, accessible and copyable from Location and contacts.
await p.goto(o+'/notifications');
const faded=p.locator('p.fading-text[data-text-overflow]').filter({hasText:'Previously recorded event'}).first();
await faded.waitFor({timeout:20000});await faded.hover();
const tip=p.locator('[data-record-overflow-tooltip]');await tip.waitFor({timeout:5000});
const bounds=await tip.boundingBox();await p.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2,{steps:8});await p.waitForTimeout(300);
assert.equal(await tip.count(),1);assert.equal(await tip.evaluate(e=>getComputedStyle(e).userSelect),'text');
await p.keyboard.press('Escape');await tip.waitFor({state:'hidden'});
await p.goto(o+'/hospitals');
const address='120 Sample Avenue, Northside Medical District, Lagos Mainland, Nigeria';
const row=p.locator('[data-mobile-hospital-row]').filter({hasText:'Northside Hospital'}).first();
await row.waitFor({timeout:20000});assert.equal((await row.innerText()).includes(address),false);
await row.click();const location=p.getByRole('button',{name:/Location and contacts/}).first();await location.waitFor({timeout:5000});await location.click();
const displayed=p.locator('[data-row-trailing-value]').filter({hasText:address});await displayed.waitFor({timeout:5000});
assert.equal(await displayed.textContent(),address);
const copy=p.getByRole('button',{name:'Copy address',exact:true});await copy.waitFor({timeout:5000});await copy.click();
const copied=await p.evaluate(()=>navigator.clipboard.readText());assert.equal(copied,address);console.log('Address copy exact, original row opened normally:',copied);await p.close();
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
