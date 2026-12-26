import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
export async function browser(){
 const executablePath=process.env.BROWSER || ['/usr/bin/chromium','/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
 if(!executablePath)throw new Error('Set BROWSER to the path to Chrome, Chromium or Edge.');
 return chromium.launch({executablePath,headless:true,
   args:[...(process.env.GPU?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),
    '--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
}
export function log(page){
 page.on('console', msg=>console.log(msg.type(),msg.text()));
 page.on('pageerror', msg=>console.error('PAGE ERROR',msg));
 page.on('requestfailed', req=>console.error('REQUEST FAILED',req.url().slice(0,100),req.failure()));
}
