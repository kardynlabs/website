import { render } from '../src/page.mjs';
import { parseHTML } from 'linkedom';
const doc = parseHTML(render()).document;
const urls = [...new Set([...doc.querySelectorAll('a[href^="https:"]')].map(a=>a.href.split('#')[0]))];
let failed = 0;
for (let start=0;start<urls.length;start+=5) {
  await Promise.all(urls.slice(start,start+5).map(async url=>{
    try {
      const result = await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(20000)});
      console.log(`${result.status} ${url}`);
      if (!result.ok) failed++;
    } catch(error) { console.error(`${error.message} ${url}`); failed++; }
  }));
}
if(failed) process.exitCode=1;
