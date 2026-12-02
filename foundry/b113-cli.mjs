import {readFileSync,writeFileSync} from 'node:fs';
import {createFoundry,canonical} from './core.mjs';
import {createOriginalLibrary} from './b113-library.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
export function loadOriginalLibrary(){return createOriginalLibrary(createFoundry(read('asset-manifest.json')),read('collections/b7-people.json'),read('collections/b113-people.json'),read('collections/b113-people-metadata.json'),read('collections/b8-pilots.json'),read('collections/b82-mechanics.json').presets)}
const lib=loadOriginalLibrary(),[cmd,...args]=process.argv.slice(2);
try{
  if(cmd==='list'&&args.length===0)console.log(JSON.stringify(lib.list(),null,2));
  else if(cmd==='profiles'&&args.length===0)console.log(JSON.stringify(lib.profiles(),null,2));
  else if(cmd==='search'&&args.length===1)console.log(JSON.stringify(lib.search(args[0]),null,2));
  else if(cmd==='export'&&args.length===2)writeFileSync(args[1],canonical(lib.definition(args[0]))+'\n',{flag:'wx'});
  else throw Error('usage: list | profiles | search QUERY | export CORE_ID OUTPUT');
}catch(e){console.error(e.message);process.exitCode=1}
