import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import bcrypt from 'bcrypt';
import { mountAuth } from '../auth.js';
import { createMailer } from '../mailer.js';
import { hashToken } from '../password-reset.js';

// Use real HTTP handlers with disposable in-memory accounts, never personal MongoDB or email credentials.
function memoryUsers() {
    const records = new Map();
    const matches = (user,filter) => user && Object.entries(filter).every(([k,v])=> v?.$gt ? user[k] > v.$gt : user[k] === v);
    const update = (record,change) => { Object.assign(record,change.$set); for (const k of Object.keys(change.$unset || {})) delete record[k]; };
    return class Users {
        constructor(data) { Object.assign(this,data); this._id = String(records.size+1); }
        async save() { records.set(this._id,this); }
        static async findOne(filter) { return [...records.values()].find(u => matches(u,filter)); }
        static async findById(id) { return records.get(id); }
        static async updateOne(filter,change) { const u = await this.findOne(filter); if(u) update(u,change); return {modifiedCount: u?1:0}; }
        static async findOneAndUpdate(filter,change) { const u = await this.findOne(filter); if(u) update(u,change); return u; }
        static async countDocuments(filter) { return [...records.values()].filter(u => matches(u,filter)).length; }
    };
}
async function fixture(t, { fail = false, missing = false } = {}) {
    const sent = [];
    const users = memoryUsers();
    const mailer = missing ? null : { mode:'smtp', async sendVerification(mail){ if (fail) throw Error('test SMTP failure'); sent.push(mail); } };
    let time = Date.now();
    const app = express().use(express.json());
    mountAuth(app, { users, bcrypt:{compare:bcrypt.compare, hash:(pass)=>bcrypt.hash(pass,4)}, mailer, clientUrl:'http://localhost:5173', secret:'test-secret-that-is-not-used-in-production', now:()=>time });
    const server = app.listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    t.after(()=>new Promise(resolve=>server.close(resolve)));
    async function call(path, body, token) {
        const res = await fetch('http://127.0.0.1:'+server.address().port+path, {method: body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
        return {status:res.status,data:await res.json()};
    }
    return { users, sent, call, advance:ms=>time+=ms };
}
const fields = email => ({fname:'Alex',lname:'Carter',email,password:'Password123!'});
const tokenFrom = mail => new URL(mail.url).searchParams.get('token');
test('each registration emails its own address, confirm opens authenticated dashboard session; login/admin guards',async t=>{
    const {call,sent,users} = await fixture(t);
    assert.equal((await call('/register',fields(' FIRST@example.com '))).status,201);
    assert.equal((await call('/register',fields('second@example.org'))).status,201);
    assert.deepEqual(sent.map(m=>m.to),['first@example.com','second@example.org']);
    assert.equal(new URL(sent[0].url).pathname,'/verify-email');
    const token = tokenFrom(sent[0]);
    const pending = await users.findOne({email:'first@example.com'});
    assert.equal(pending.verificationToken,hashToken(token));
    assert.equal((await call('/login',fields('first@example.com'))).status,403);
    const verified = await call('/verify-email',{token});
    assert.equal(verified.status,200); assert.equal(verified.data.user.email,'first@example.com');
    assert.ok(verified.data.token); assert.equal(verified.data.user.password,undefined);
    assert.equal((await call('/me',undefined,verified.data.token)).status,200);
    assert.equal((await call('/admin/overview',undefined,verified.data.token)).status,403);
    assert.equal((await call('/admin/login',fields('first@example.com'))).status,403);
    assert.equal((await call('/verify-email',{token})).status,400);
    assert.equal((await call('/login',fields('first@example.com'))).status,200);
    assert.equal((await call('/register',fields('first@example.com'))).status,409);
    assert.equal((await call('/me')).status,401);
});
test('expired links fail and resubmission delivers a new link',async t=>{
    const {call,sent,advance} = await fixture(t);
    await call('/register',fields('a@example.com'));
    advance(61*60*1000);
    assert.equal((await call('/verify-email',{token:tokenFrom(sent[0])})).status,400);
    assert.equal((await call('/register',fields('a@example.com'))).status,201);
    assert.notEqual(tokenFrom(sent[0]),tokenFrom(sent[1]));
    assert.equal((await call('/verify-email',{token:tokenFrom(sent[1])})).status,200);
});
test('registration never claims success if SMTP fails or is missing',async t=>{
    const {call, users} = await fixture(t,{fail:true});
    assert.equal((await call('/register',fields('failure@example.com'))).status,503);
    assert.equal((await users.findOne({email:'failure@example.com'})).verificationToken,undefined);
    const missing = await fixture(t,{missing:true});
    assert.equal((await missing.call('/register',fields('missing@example.com'))).status,503);
    assert.equal(await missing.users.findOne({email:'missing@example.com'}),undefined);
});
test('mailer uses SMTP, TLS, actual recipient, verification and reset content',async ()=>{
    const messages = [];
    let options;
    const mailer = await createMailer({EMAIL_USER:'sender@example.com',EMAIL_PASS:'fake-password',EMAIL_HOST:'smtp.example.com',EMAIL_PORT:'587'}, opts => {
        options = opts;
        return { async verify(){return true;}, async sendMail(mail){messages.push(mail);return {accepted:[mail.to]};} };
    });
    await mailer.sendVerification({to:'one@example.net',url:'http://localhost:5173/verify-email?token=example'});
    await mailer.send({to:'two@example.net',url:'http://localhost:5173/reset-password?token=example'});
    assert.equal(options.requireTLS,true);
    assert.equal(messages[0].from.address,'sender@example.com');
    assert.equal(messages[0].to,'one@example.net');
    assert.match(messages[0].subject,/Verify your email/);
    assert.match(messages[0].html,/verify-email/);
    assert.equal(messages[1].to,'two@example.net');
});
