import {createRequire} from 'node:module';

const {chromium,firefox,webkit}=createRequire(new URL('../pdf/package.json',import.meta.url))('playwright-core');
const channel=process.env.PDF_BROWSER || 'msedge';
const engine=channel==='firefox'?firefox:channel==='webkit'?webkit:chromium;

// The drag tests inject touch sequences through Chromium's DevTools protocol.
export const touchModes=engine===chromium?[false,true]:[false];
export async function launchEditorBrowser(){
  const browser=await engine.launch(engine===chromium?{channel}:{});
  console.log(channel,browser.version());
  return browser;
}
