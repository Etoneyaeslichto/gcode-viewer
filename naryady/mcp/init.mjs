import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const origin=process.argv[2];
if (!/^https:\/\/[a-z0-9.-]+$/.test(origin)) throw Error('Укажите HTTPS-адрес без пути');
const values=['ORIGIN='+origin,'DB_PATH=/var/lib/naryady/orders.sqlite'];
for (const name of ['PHONE_KEY','LOGIN_KEY','CLIENT_SECRET']) {
  values.push(name+'='+randomBytes(32).toString('base64url'));
}
writeFileSync('/etc/naryady.env',values.join('\n')+'\n',{flag:'wx',mode:0o600});
