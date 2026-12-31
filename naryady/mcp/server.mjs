import {createServer as httpServer} from 'node:http';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {createServer,snapshot} from './orders.mjs';

process.umask(0o077);
const {ORIGIN,PHONE_KEY,LOGIN_KEY,CLIENT_SECRET,DB_PATH} = process.env;
if (!/^https:\/\/[a-z0-9.-]+$/.test(ORIGIN) || !DB_PATH ||
    ![PHONE_KEY,LOGIN_KEY,CLIENT_SECRET].every(key=>/^[\w-]{43,128}$/.test(key||'')) ||
    new Set([PHONE_KEY,LOGIN_KEY,CLIENT_SECRET]).size!==3) throw Error('Check server environment');
const resource = ORIGIN+'/mcp';
const client = 'naryady';
const redirect = process.env.OAUTH_REDIRECT_URI || 'https://chatgpt.com/connector_platform_oauth_redirect';
if (!/^https:\/\/chatgpt\.com\/(connector\/oauth\/[A-Za-z0-9_-]+|connector_platform_oauth_redirect)$/.test(redirect)) {
  throw Error('Invalid OAuth callback');
}
const scope = 'orders.read';
const random = ()=>randomBytes(32).toString('base64url');
const digest = value=>createHash('sha256').update(value).digest('base64url');
const equal = (a,b)=>timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)));
const db = new DatabaseSync(DB_PATH);
db.exec(`PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY,revision INTEGER,received INTEGER,body TEXT);
CREATE TABLE IF NOT EXISTS grants (hash TEXT PRIMARY KEY,kind TEXT,expires INTEGER,challenge TEXT);`);
const state = ()=>db.prepare('SELECT * FROM state WHERE id=1').get();
function grant(kind,seconds,challenge=null) {
  const token=random();
  db.prepare('DELETE FROM grants WHERE expires<=?').run(Date.now());
  db.prepare('INSERT INTO grants VALUES(?,?,?,?)').run(digest(token),kind,Date.now()+seconds*1000,challenge);
  return token;
}
function authorized(token,kind) {
  return db.prepare('SELECT * FROM grants WHERE hash=? AND kind=? AND expires>?').get(digest(token),kind,Date.now());
}
async function body(req,limit=16384) {
  const chunks=[];
  let size=0;
  for await (const chunk of req) {
    size+=chunk.length;
    if (size>limit) throw Error('size');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}
const service = httpServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  const reply=(status,data)=>{
    res.writeHead(status,{'Content-Type':'application/json'});
    res.end(JSON.stringify(data));
  };
  try {
    const url=new URL(req.url,ORIGIN);
    const path=url.pathname;
    const token=(req.headers.authorization||'').match(/^Bearer ([\w-]+)$/i)?.[1]||'';
    if (path==='/snapshot' && ['PUT','DELETE'].includes(req.method)) {
      if (!equal(token,PHONE_KEY)) return reply(401);
      const revision=Number(req.headers['x-revision']);
      if (!Number.isSafeInteger(revision) || revision<1 || revision>Date.now()+300000) return reply(400);
      const deleting=req.method==='DELETE';
      const data=deleting ? null : JSON.stringify(snapshot.parse(JSON.parse(await body(req,4194304))));
      const current=state();
      if (current && revision<=current.revision) {
        return reply(current.revision===revision && current.body===data ? 204 : 409);
      }
      db.exec('BEGIN IMMEDIATE');
      try {
        if (deleting) db.exec('DELETE FROM grants');
        db.prepare('INSERT OR REPLACE INTO state VALUES(1,?,?,?)').run(revision,Date.now(),data);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      return reply(204);
    }
    if (['/.well-known/oauth-protected-resource/mcp','/.well-known/oauth-protected-resource'].includes(path))
      return reply(200,{resource,authorization_servers:[ORIGIN],scopes_supported:[scope]});
    if (path==='/.well-known/oauth-authorization-server') return reply(200,{
      issuer:ORIGIN,authorization_endpoint:ORIGIN+'/authorize',token_endpoint:ORIGIN+'/token',
      response_types_supported:['code'],code_challenge_methods_supported:['S256'],
      grant_types_supported:['authorization_code','refresh_token'],scopes_supported:[scope,'offline_access'],
      token_endpoint_auth_methods_supported:['client_secret_basic','client_secret_post'],
      authorization_response_iss_parameter_supported:redirect.endsWith('connector_platform_oauth_redirect')
    });
    if (path==='/authorize') {
      const params=url.searchParams;
      const challenge=params.get('code_challenge');
      if (params.get('client_id')!==client || params.get('redirect_uri')!==redirect ||
          params.get('response_type')!=='code' || params.get('code_challenge_method')!=='S256' ||
          !/^[\w-]{43}$/.test(challenge||'') || !params.get('state') ||
          params.get('resource')!==resource ||
          (params.get('scope')||scope).split(' ').some(item=>![scope,'offline_access'].includes(item))) return reply(400);
      if (req.method==='GET') {
        res.setHeader('Referrer-Policy','strict-origin');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
        return res.end('<meta name="viewport" content="width=device-width"><h2>Наряды</h2><p>Разрешить ChatGPT читать партии, заработок и премии?</p><form method="post"><label>Ключ входа <input name="key" type="password" required></label><button>Разрешить чтение</button></form>');
      }
      if (req.method!=='POST' || req.headers.origin!==ORIGIN ||
          !equal(new URLSearchParams(await body(req)).get('key')||'',LOGIN_KEY)) return reply(403);
      const target=new URL(redirect);
      if (redirect.endsWith('connector_platform_oauth_redirect')) target.searchParams.set('iss',ORIGIN);
      target.searchParams.set('state',params.get('state'));
      target.searchParams.set('code',grant('code',90,challenge));
      res.writeHead(303,{Location:target.href});
      return res.end();
    }
    if (path==='/token' && req.method==='POST') {
      const form=new URLSearchParams(await body(req));
      const basic=req.headers.authorization?.match(/^Basic (.+)$/i);
      const credentials=basic ? Buffer.from(basic[1],'base64').toString() :
        form.get('client_id')+':'+form.get('client_secret');
      if (!equal(credentials,client+':'+CLIENT_SECRET)) return reply(401,{error:'invalid_client'});
      const refresh=form.get('grant_type')==='refresh_token';
      const input=form.get(refresh?'refresh_token':'code')||'';
      const record=authorized(input,refresh?'refresh':'code');
      if (!record || (form.has('resource') && form.get('resource')!==resource) ||
          (!refresh && (form.get('grant_type')!=='authorization_code' || form.get('redirect_uri')!==redirect ||
          digest(form.get('code_verifier')||'')!==record.challenge))) return reply(400,{error:'invalid_grant'});
      db.prepare('DELETE FROM grants WHERE hash=?').run(record.hash);
      return reply(200,{access_token:grant('access',900),expires_in:900,token_type:'Bearer',
        refresh_token:grant('refresh',2592000),scope});
    }
    if (path!=='/mcp') return reply(404);
    if (!authorized(token,'access')) {
      res.setHeader('WWW-Authenticate','Bearer resource_metadata="'+ORIGIN+'/.well-known/oauth-protected-resource/mcp", scope="'+scope+'"');
      return reply(401);
    }
    if (req.method!=='POST') return reply(405);
    const message=JSON.parse(await body(req,131072));
    const server=createServer(()=>{
      if (!authorized(token,'access')) throw Error('Access revoked');
      const current=state();
      return current?.body ? {...JSON.parse(current.body),revision:current.revision,received:current.received} : null;
    });
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    res.on('close',()=>server.close());
    await server.connect(transport);
    await transport.handleRequest(req,res,message);
  } catch {
    if (!res.headersSent) reply(400,{error:'invalid_request'});
    else res.end();
  }
});
if (process.argv.includes('--desktop-token')) {
  if (!state()?.body) throw Error('Sync phone first');
  console.log(grant('access',30*86400));
  db.close();
} else {
  service.listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('Listening',service.address().port));
}
