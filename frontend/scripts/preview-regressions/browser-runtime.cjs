// Use a local Playwright Chromium installation, or the cloud fixture runtime
// explicitly supplied via PREVIEW_CHROMIUM_MODULE / PREVIEW_CHROMIUM_PATH.
// Installing/downloading a browser is never implicit in the regression gate.
const {chromium}=require('playwright');
if(process.env.PREVIEW_CHROMIUM_MODULE){
  const runtime=require(process.env.PREVIEW_CHROMIUM_MODULE);
  module.exports=runtime.default||runtime;
}else{
  module.exports={
    executablePath:async()=>process.env.PREVIEW_CHROMIUM_PATH||chromium.executablePath(),
    args:process.env.PREVIEW_CHROMIUM_PATH?['--no-sandbox','--disable-dev-shm-usage']:[],
  };
}
