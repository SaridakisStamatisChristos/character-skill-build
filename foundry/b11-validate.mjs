// Trusted local publication validator: user data arrives only on stdin.
import {readFileSync} from 'node:fs';
import {loadTrusted} from './b11-trusted.mjs';
import {createRuntimeAdapter,canonical,parseDefinition} from './core.mjs';
let foundry,runtime;
try{({foundry,runtime}=loadTrusted());}catch(e){console.error(String(e));process.exit(3);}
try{
 const bytes=readFileSync(0);
 if(bytes.length>200000)throw Error('definition exceeds size limit');
 const d=foundry.validate(parseDefinition(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
 if(!/^ace_local_[a-z0-9_]{1,48}$/.test(d.characterId))throw Error('local namespace required');
 createRuntimeAdapter(foundry,runtime).prepare(d);
 process.stdout.write(canonical(d)+'\n');
}catch(e){console.error(String(e));process.exit(2);}
