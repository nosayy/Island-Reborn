// Run node scripts/version-release.mjs 0.0.12.0 before publishing a new release.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const version=process.argv[2];if(!/^\d+\.\d+\.\d+\.\d+$/.test(version||''))throw Error('Expected four-part game version');
const files=['index.html','sw.js',...readdirSync('src',{recursive:true}).filter(x=>x.endsWith('.js')).map(x=>'src/'+x)];
for(const file of files){let s=readFileSync(file,'utf8').replace(/\?v=\d+\.\d+\.\d+\.\d+/g,'?v='+version);
 if(file==='sw.js')s=s.replace(/VERSION='[^']+'/,"VERSION='"+version+"'");
 if(file==='index.html')s=s.replace(/Island Reborn • \d+\.\d+\.\d+\.\d+/,'Island Reborn • '+version);
 writeFileSync(file,s);
}
const p=JSON.parse(readFileSync('package.json','utf8'));p.version=version.split('.').slice(0,3).join('.');writeFileSync('package.json',JSON.stringify(p)+'\n');
