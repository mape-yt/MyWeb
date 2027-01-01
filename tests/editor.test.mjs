import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createEditor} from '../editor.mjs';

test('editor rejects passwords shorter than 10 characters',()=>{
  assert.throws(()=>createEditor({password:'x'.repeat(9),token:'test'}), /EDITOR_PASSWORD/);
});

test('only an authenticated session can update the fixed content file',async t=>{
  const password=randomBytes(5).toString('hex');
  let written;
  const fake=async (url,options)=>{
    assert.equal(url.split('?')[0],'https://api.github.com/repos/mape-yt/MyWeb/contents/content.json');
    if(options.method==='GET') return Response.json({sha:'a'.repeat(40),content:Buffer.from('{"texts":{}}').toString('base64')});
    const body=JSON.parse(options.body);
    if(body.sha!=='a'.repeat(40)) return new Response(null,{status:409});
    written=JSON.parse(Buffer.from(body.content,'base64').toString());
    return Response.json({content:{sha:'b'.repeat(40)}});
  };
  const origin='https://test.onrender.com';
  const server=createEditor({origin,password,token:'test',request:fake});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>server.close());
  const request=async (route,body,cookie='',source=origin)=>{
    const {request:send}=await import('node:http');
    return new Promise((resolve,reject)=>{
      const req=send({hostname:'127.0.0.1',port:server.address().port,path:route==='health'?'/health':'/api/'+route,
        method:body?'POST':'GET',headers:{host:'test.onrender.com',origin:source,cookie,'content-type':'application/json'}},res=>{
        res.resume();
        resolve(res);
      });
      req.on('error',reject);
      req.end(body?JSON.stringify(body):undefined);
    });
  };
  const health=await request('health');
  assert.equal(health.statusCode,200);
  assert.equal(health.headers['access-control-allow-origin'],'https://mape-yt.github.io');
  assert.equal(health.headers['set-cookie'],undefined);
  const privateContent=await request('content');
  assert.equal(privateContent.statusCode,401);
  assert.equal(privateContent.headers['access-control-allow-origin'],undefined);
  assert.equal((await request('publish',{})).statusCode,401);
  assert.equal((await request('login',{password:'incorrect'})).statusCode,401);
  const login=await request('login',{password});
  const header=login.headers['set-cookie'][0];
  assert.match(header,/HttpOnly.*SameSite=Strict.*Secure/);
  const cookie=header.split(';')[0];
  assert.equal((await request('content',null,cookie)).statusCode,200);
  const data={sha:'a'.repeat(40),texts:{'about.html|My story':'My new story'}};
  assert.equal((await request('publish',data,cookie,'https://other.example')).statusCode,403);
  assert.equal((await request('publish',{...data,sha:'c'.repeat(40)},cookie)).statusCode,409);
  assert.equal((await request('publish',data,cookie)).statusCode,200);
  assert.deepEqual(written,{editor:origin,texts:data.texts});
  await request('logout',{},cookie);
  assert.equal((await request('content',null,cookie)).statusCode,401);
});
