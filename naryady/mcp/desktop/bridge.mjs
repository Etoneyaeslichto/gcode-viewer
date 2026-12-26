import {readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';

const {origin,token}=JSON.parse(readFileSync(join(homedir(),'.naryady.json'),'utf8'));
if (!/^https:\/\/[a-z0-9.-]+$/.test(origin) || !/^[\w-]{43}$/.test(token)) throw Error('Проверьте .naryady.json');
const input=createInterface({input:process.stdin,crlfDelay:Infinity});
for await (const line of input) {
  let request;
  try {
    request=JSON.parse(line);
    const response=await fetch(origin+'/mcp',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',
        Authorization:'Bearer '+token},body:line
    });
    if (!response.ok) throw Error('HTTP '+response.status);
    if (response.status!==202 && request.id!==undefined) console.log(JSON.stringify(await response.json()));
  } catch {
    if (request?.id!==undefined) console.log(JSON.stringify({jsonrpc:'2.0',id:request.id,
      error:{code:-32000,message:'Нет связи с сервером нарядов или доступ истёк'}}));
  }
}
