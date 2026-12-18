import {sql,deliver,db} from '../lib/store.mjs'
const [cmd,key]=process.argv.slice(2)
switch(cmd){
case 'list': console.table(sql('SELECT id,created,kind,email,state FROM requests ORDER BY created DESC LIMIT 100').all());break
case 'show': console.log(sql('SELECT body FROM requests WHERE id=?').get(key)?.body);break
case 'approve': case 'revoke':
 db.exec('BEGIN IMMEDIATE')
 if(!sql('UPDATE members SET approved=?,token=NULL WHERE email=?').run(Number(cmd==='approve'),key).changes)throw Error('No application')
 sql('DELETE FROM sessions WHERE email=?').run(key)
 db.exec('COMMIT')
 console.log(cmd,key);break
case 'retry': for(const {id} of sql("SELECT id FROM requests WHERE state='queued' LIMIT 50").all())await deliver(id);break
default: console.log('list | show ID | approve email | revoke email | retry')
}
