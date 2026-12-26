const {chromium}=require('playwright');const assert=require('node:assert/strict');
const origin='http://127.0.0.1:3047';
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.PREVIEW_CHROMIUM_PATH});try{
for(const [width,height] of [[390,844],[834,1194],[1440,900]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/');await page.getByRole('button',{name:'Demo controls'}).waitFor({timeout:90000});
 const change=async role=>{await page.getByRole('button',{name:'Demo controls'}).click();await page.locator('.console-demo-panel select').first().selectOption(role);await page.waitForTimeout(500)};
 const navigate=async path=>{await page.evaluate(path=>{history.pushState({},'',path);window.dispatchEvent(new PopStateEvent('popstate'));},path)};
 await change('org_admin');await navigate('/hospitals');
 await page.getByText('Benevolent Hospital',{exact:true}).first().waitFor({timeout:30000});
 await page.getByText('Benevolent Hospital',{exact:true}).first().click();
 await page.getByRole('button',{name:/Retirement request/}).first().waitFor({timeout:15000});
 await page.getByRole('button',{name:/Retirement request/}).first().click();
 await page.getByLabel('Reason',{exact:true}).fill('Fixture review');
 await page.getByRole('button',{name:'Review request',exact:true}).click();
 await page.getByRole('button',{name:'Submit request',exact:true}).click();
 await page.getByText('Pending review',{exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.getByRole('button',{name:'Done',exact:true}).click();
 await change('admin');await navigate('/verification');
 await page.getByRole('button',{name:/Retirement requests/}).first().click();
 await page.getByRole('button',{name:/Benevolent Hospital/}).last().click();
 await page.getByLabel('Reason',{exact:true}).fill('Fixture declined');
 assert.equal(await page.getByRole('button',{name:'Approve retirement',exact:true}).count(),0);
 await page.getByRole('button',{name:'Decline request',exact:true}).click();
 await page.getByText('Request declined',{exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(errors.length,0,errors.join(';'));
 await change('org_admin');await navigate('/hospitals');
 await page.getByText('Benevolent Hospital',{exact:true}).first().click();
 await page.getByRole('button',{name:/Retirement request/}).first().click();
 await page.getByLabel('Reason',{exact:true}).fill('Fixture withdraw');
 await page.getByRole('button',{name:'Review request',exact:true}).click();
 await page.getByRole('button',{name:'Submit request',exact:true}).click();
 await page.getByRole('button',{name:'Done',exact:true}).click();
 await navigate('/verification');
 await page.getByRole('button',{name:/Retirement requests/}).first().click();
 await page.getByRole('button',{name:/Benevolent Hospital/}).last().click();
 await page.getByLabel('Reason',{exact:true}).fill('Fixture withdrawn');
 await page.getByRole('button',{name:'Withdraw request',exact:true}).click();
 await page.getByText('Request withdrawn',{exact:true}).waitFor();
 console.log('PASS',width,'request role transition, platform decline, org withdraw, no approval');
 await page.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});



