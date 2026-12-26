import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const secret=()=>randomBytes(32).toString('base64url');
const ORIGIN='https://test.invalid', PHONE_KEY=secret(), LOGIN_KEY=secret(), CLIENT_SECRET=secret();
function fixture() {
  const page=readFileSync(new URL('../src/main/assets/index.html',import.meta.url),'utf8');
  const js=page.split('<script>')[1].split('</script>')[0];
  new vm.Script(js);
  const data={parts:[{id:'one',fx:100,nm:'Private'}],bm:1,coef:1,tax:13,prem:70,premMs:90,msK:0.8,
    m:{'2026-01':{a:{one:[{n:2,d:'2026-01-03'}]},p:{one:[1,{n:1,ms:1,d:'2026-01-04'}]},ppo:50}}};
  const source=js.slice(js.indexOf('var MN='),js.indexOf('/* ---------- render'))+
    js.slice(js.indexOf('function financeSnapshot'),js.indexOf('function financeStatus'))+';financeSnapshot()';
  return JSON.parse(vm.runInNewContext(source,{ST:{get:()=>data}}));
}
test('Android snapshot → OAuth → MCP → revoke',async t=>{
  const child=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env:{
    ...process.env,PORT:'0',DB_PATH:':memory:',ORIGIN,PHONE_KEY,LOGIN_KEY,CLIENT_SECRET
  },stdio:['ignore','pipe','inherit']});
  t.after(()=>child.kill());
  const [line]=await once(child.stdout,'data');
  const base='http://127.0.0.1:'+String(line).trim().split(' ')[1];
  const sample=fixture();
  assert.ok(!JSON.stringify(sample).includes('Private'));
  const push=(revision,method='PUT',key=PHONE_KEY)=>fetch(base+'/snapshot',{method,
    headers:{Authorization:'Bearer '+key,'X-Revision':String(revision)},
    body:method==='PUT'?JSON.stringify(sample):undefined});
  const time=Date.now();
  assert.equal((await push(time,'PUT','bad')).status,401);
  assert.equal((await push(time-90000000)).status,204);
  assert.equal((await fetch(base+'/mcp')).status,401);
  const verifier=secret(), redirect_uri='https://chatgpt.com/connector_platform_oauth_redirect';
  const params=new URLSearchParams({resource:ORIGIN+'/mcp',client_id:'naryady',state:'test',
    response_type:'code',redirect_uri,code_challenge_method:'S256',
    code_challenge:createHash('sha256').update(verifier).digest('base64url')});
  const consent=await fetch(base+'/authorize?'+params,{method:'POST',headers:{Origin:ORIGIN},
    body:new URLSearchParams({key:LOGIN_KEY}),redirect:'manual'});
  assert.equal(consent.status,303);
  const code=new URL(consent.headers.get('location')).searchParams.get('code');
  const exchange=fields=>fetch(base+'/token',{method:'POST',body:new URLSearchParams({
    client_id:'naryady',client_secret:CLIENT_SECRET,...fields})});
  const fields={grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri};
  assert.equal((await exchange({...fields,code_verifier:'bad'})).status,400);
  const first=await (await exchange(fields)).json();
  assert.equal((await exchange(fields)).status,400);
  const tokens=await (await exchange({grant_type:'refresh_token',refresh_token:first.refresh_token})).json();
  const client=new Client({name:'test',version:'1'});
  t.after(()=>client.close());
  const headers={Authorization:'Bearer '+tokens.access_token};
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp'),{requestInit:{headers}}));
  const tools=(await client.listTools()).tools;
  assert.equal(tools.length,8);
  assert.ok(tools.every(tool=>tool.annotations.readOnlyHint));
  const range={from:'2026-01-01',to:'2026-01-31'};
  const call=async(name,args=range)=>JSON.parse((await client.callTool({name,arguments:args})).content[0].text);
  assert.equal((await call('earnings')).data,undefined);
  assert.equal((await push(time)).status,204);
  assert.equal((await push(time-100)).status,409);
  assert.ok((await call('last_update',{})).syncedAt);
  const list=await call('list_orders');
  assert.equal(list.undatedExcluded,1);
  assert.equal((await call('get_order',{id:list.data.items[0].id})).data.quantity,2);
  assert.equal((await call('order_counts')).data.closed,null);
  assert.equal((await call('earnings')).data.earnedWithBonus,428.04);
  assert.equal((await call('daily_average')).data.average,214.02);
  assert.equal((await call('financial_stats')).data.workingDays,2);
  assert.equal((await call('payroll',{month:'2026-01'})).data.total,380.6);
  assert.equal((await call('payroll',{month:'2026-02'})).data.previousBonus,245.34);
  assert.equal((await push(time+1,'DELETE')).status,204);
  assert.equal((await fetch(base+'/mcp',{headers})).status,401);
  assert.equal((await push(time)).status,409);
  assert.equal((await exchange({grant_type:'refresh_token',refresh_token:tokens.refresh_token})).status,400);
});
