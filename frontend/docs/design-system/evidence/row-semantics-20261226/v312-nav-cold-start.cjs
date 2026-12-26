const {chromium}=require('/Users/dyrane/deoset-search/node_modules/playwright');
const o='http://127.0.0.1:4702';
(async()=>{const b=await chromium.launch();try{
const cases=[390,768,1024,1280,1440].flatMap(width=>['light','dark'].map(theme=>({width,theme})));
for(let i=0;i<cases.length;i+=2) await Promise.all(cases.slice(i,i+2).map(async({width,theme})=>{
const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
try{
await p.route('**/*',r=>new URL(r.request().url()).origin===o&&r.request().method()==='GET'&&!new URL(r.request().url()).pathname.startsWith('/api/')?r.continue():r.abort());
await p.addInitScript(theme=>localStorage.setItem('theme',theme),theme);
await p.goto(o);await p.getByRole('button',{name:'Demo controls'}).waitFor({timeout:30000});await p.locator('video[src="/media/console-startup.mp4"]').waitFor({state:'detached',timeout:22000});
await p.getByRole('button',{name:'Open account menu'}).first().click();await p.getByRole('button',{name:'Show menu'}).waitFor();const more=p.getByRole('button',{name:'More destinations'});if(await more.getAttribute('aria-expanded')==='false')await more.click();
const read=()=>p.locator('[data-menu-layered] [aria-description]').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.getAttribute('aria-description'),e.innerText]));
let counts=[];for(let j=0;j<30;j++){counts=await read();if(['Hospitals','Requests','Pricing'].every((x,k)=>counts.some(r=>r[0]===x&&r.join(' ').includes(String([6,7,4][k])))))break;await p.waitForTimeout(200);}
console.log(width,theme,JSON.stringify(counts));for(const [name,n] of [['Hospitals',6],['Requests',7],['Pricing',4]])if(!counts.some(r=>r[0]===name&&r.join(' ').match(new RegExp('\\b'+n+'\\b'))))throw Error('missing '+name+' '+n);
}finally{await p.close()}
}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
