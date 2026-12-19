import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import bcrypt from 'bcrypt';
import { mountPasswordReset, hashToken, validPassword } from '../password-reset.js';
import { createMailer } from '../mailer.js';

// In-memory model double: exercise HTTP handlers without connecting to a real account/database.
function model(user) {
    const match = (filter) => Object.entries(filter).every(([key, value]) => value?.$gt ? user[key] > value.$gt : user[key] === value);
    const apply = update => { Object.assign(user, update.$set); for (const key of Object.keys(update.$unset || {})) delete user[key]; };
    return {
        async findOneAndUpdate(filter, update) { if (!match(filter)) return null; apply(update); return {...user}; },
        async exists(filter) { return match(filter); },
        async updateOne(filter, update) { if (!match(filter)) return {modifiedCount:0}; apply(update); return {modifiedCount:1}; }
    };
}
async function fixture(t, { mailFailure = false, noMailer = false } = {}) {
    const user = {_id:'one', email:'test@example.com', password:await bcrypt.hash('OriginalPass1!', 4)};
    const sent = [];
    let clock = Date.now();
    const app = express(); app.use(express.json());
    mountPasswordReset(app, { users:model(user), bcrypt, clientUrl:'http://localhost:5173', now:() => clock,
        mailer: noMailer ? null : { async send(mail) { if(mailFailure) throw new Error('test failure'); sent.push(mail); } } });
    const server = app.listen(0,'127.0.0.1');
    await new Promise(resolve => server.once('listening',resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const post = async (path, body) => { const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); return {status:r.status,body:await r.json()}; };
    return {user,sent,post,advance:ms=>clock+=ms};
}
test('reset: generic response, hashed token, password validation, single use, bcrypt password replacement',async t=>{
    const {user,sent,post}=await fixture(t);
    const result=await post('/forgot-password',{email:' TEST@example.com '});
    assert.equal(result.status,200); assert.equal(sent.length,1);
    assert.deepEqual(await post('/forgot-password',{email:'unknown@example.com'}),result);
    const url=new URL(sent[0].url); assert.equal(url.pathname,'/reset-password');
    const token=url.searchParams.get('token'); assert.equal(user.resetPasswordToken,hashToken(token)); assert.notEqual(user.resetPasswordToken,token);
    assert.equal((await post('/reset-password',{token,password:'short'})).status,400);
    assert.equal((await post('/reset-password',{token:'0'.repeat(64),password:'NewPassword1!'})).status,400);
    const responses=await Promise.all([post('/reset-password',{token,password:'NewPassword1!'}),post('/reset-password',{token,password:'NewPassword1!'})]);
    assert.deepEqual(responses.map(r=>r.status).sort(),[200,400]);
    assert.equal(await bcrypt.compare('NewPassword1!',user.password),true);
    assert.equal(await bcrypt.compare('OriginalPass1!',user.password),false);
    assert.equal(user.resetPasswordToken,undefined);
    assert.equal((await post('/reset-password',{token,password:'AnotherPass2!'})).status,400);
});
test('new request invalidates old token; expiration and email throttling work',async t=>{
    const {sent,post,advance}=await fixture(t);
    await post('/forgot-password',{email:'test@example.com'});
    await post('/forgot-password',{email:'test@example.com'});
    const token=i=>new URL(sent[i].url).searchParams.get('token');
    assert.equal((await post('/reset-password',{token:token(0),password:'NewPassword1!'})).status,400);
    await post('/forgot-password',{email:'test@example.com'});
    assert.equal((await post('/forgot-password',{email:'test@example.com'})).status,429);
    advance(31*60*1000);
    assert.equal((await post('/reset-password',{token:token(2),password:'NewPassword1!'})).status,400);
});
test('mail delivery failure invalidates its token without exposing account existence',async t=>{
    const {user,post}=await fixture(t,{mailFailure:true});
    assert.deepEqual(await post('/forgot-password',{email:'test@example.com'}),await post('/forgot-password',{email:'unknown@example.com'}));
    assert.equal(user.resetPasswordToken,undefined);
});
test('missing configuration, invalid input, and production console protection',async t=>{
    const {post}=await fixture(t,{noMailer:true});
    assert.equal((await post('/forgot-password',{email:'invalid'})).status,400);
    assert.equal((await post('/forgot-password',{email:'test@example.com'})).status,503);
    assert.equal(await createMailer({}),null);
    await assert.rejects(createMailer({RESET_EMAIL_MODE:'console',NODE_ENV:'production'}));
    assert.equal(validPassword('a'.repeat(73)+'1!'),false);
});
