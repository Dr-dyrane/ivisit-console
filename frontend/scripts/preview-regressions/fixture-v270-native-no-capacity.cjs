const {chromium}=require('playwright');const assert=require('node:assert/strict');const runtime=require('./browser-runtime.cjs');
const origin=process.env.FIXTURE_ORIGIN||'http://127.0.0.1:4588';assert(/^http:\/\/127\.0\.0\.1:45\d{2}$/.test(origin));
(async()=>{const b=await chromium.launch(process.env.FIXTURE_BROWSER_CHANNEL?{channel:process.env.FIXTURE_BROWSER_CHANNEL,headless:true}:{executablePath:await runtime.executablePath(),args:runtime.args,headless:true});try{for(const [width,height] of [[390,844],[834,1194],[1440,900]]){const p=await b.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<1000});try{
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await p.goto(origin+'/hospitals');await p.locator('[data-console-build-version]').first().waitFor({state:'attached',timeout:25000});
 const row=p.locator('[data-mobile-hospital-row],[data-hospital-row]').filter({hasText:'Northside Hospital'}).first();await row.click({timeout:20000});
 for(const name of [/Bed availability/,/Standard beds/,/^Available 1$/,/Decrease available beds/,/^Review availability$/,/^Confirm availability$/])await p.getByRole('button',{name}).last().click({timeout:15000});
 await p.getByText('0 available',{exact:true}).last().waitFor({timeout:15000});
 await p.getByRole('button',{name:/^(Close hospital details|Close sheet)$/}).last().click();
 const nav=p.locator('a[href="/emergencies"]').first();await nav.click({timeout:15000});
 await p.getByRole('button',{name:/(?:Open|Selected) Demo Patient, Needs attention/}).first().click();
 await p.getByText('Review payment',{exact:true}).last().click();await p.getByRole('button',{name:'Approve cash & accept bed',exact:true}).last().click();
 await p.getByText('No bed is available. Cash was not approved.',{exact:true}).last().waitFor({timeout:15000});assert.equal(await p.getByText('Cash approved',{exact:true}).count(),0);assert.equal(await p.getByRole('button',{name:'Accept bed',exact:true}).count(),0);
 await p.getByText('Review payment',{exact:true}).last().click();await p.getByRole('button',{name:'Approve cash & accept bed',exact:true}).last().waitFor({timeout:10000});console.log(width,'Hospital stock reduced → Requests cash approval blocked with actionable explanation and pending decision preserved PASS');
 }catch(e){console.error(width,e.message,await p.locator('body').innerText());process.exitCode=1;}finally{await p.close();}}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
