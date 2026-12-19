import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import UserModel from '../models/Users.js';
import { mountWorkspace } from '../workspace.js';

test('workspace operations are scoped to authenticated user and persist model changes', async t => {
    const accounts = ['one','two'].map(name => new UserModel({fname:name,lname:'Test',email:name+'@example.com',password:'test-only'}));
    for (const account of accounts) account.save = async () => { await account.validate(); return account; };
    const app = express().use(express.json());
    mountWorkspace(app, (req,res,next)=> {
        req.user = accounts[Number(req.get('X-Test-User'))];
        if (!req.user) return res.sendStatus(401);
        next();
    });
    const server = app.listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    t.after(()=>new Promise(resolve=>server.close(resolve)));
    async function call(path, { method='GET', body, user=0 } = {}) {
        const r=await fetch('http://127.0.0.1:'+server.address().port+path,{
            method,headers:{'Content-Type':'application/json','X-Test-User':String(user)},
            ...(body?{body:JSON.stringify(body)}:{})
        });
        return {status:r.status,data:await r.json()};
    }
    assert.equal((await call('/workspace')).data.products.length,0);
    const added=await call('/workspace/products',{method:'POST',body:{name:'Laptop',warrantyEnd:'2027-01-01'}});
    assert.equal(added.status,201);
    const id=added.data.products[0]._id;
    assert.equal((await call('/workspace',{user:1})).data.products.length,0);
    assert.equal((await call('/workspace/products/'+id,{method:'PATCH',body:{name:'Other user'},user:1})).status,404);
    const patched=await call('/workspace/products/'+id,{method:'PATCH',body:{completedOn:'2026-12-19'}});
    assert.deepEqual(patched.data.products[0].maintenance,['2026-12-19']);
    assert.equal((await call('/workspace/preferences',{method:'PATCH',body:{preferences:['warranty']}})).data.preferences[0],'warranty');
    assert.equal((await call('/workspace/products/'+id,{method:'DELETE'})).data.products.length,0);
});
