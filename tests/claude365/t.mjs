import c from '@sparticuz/chromium';import {chromium} from 'playwright-core';
const p=await c.executablePath();console.log(p);
const b=await chromium.launch({executablePath:p,args:c.args,headless:true});const g=await b.newPage();await g.setContent('<h1>hi');console.log(await g.textContent('h1'),b.version());await b.close();
