'use strict';
// Node 22+ supplies WebSocket. Bind only to an ephemeral loopback port.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const server = require('../site/server');

test('spectators see the match without taking a slot or controlling either player', {timeout:8000}, async t => {
  const sockets = [];
  t.after(() => {
    for (const socket of sockets) socket.close();
    server.close();
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  async function client(){
    const ws = new WebSocket('ws://127.0.0.1:'+server.address().port+'/ws');
    sockets.push(ws);
    const messages = [];
    ws.onmessage = event => messages.push(JSON.parse(event.data));
    await once(ws,'open');
    return {
      send(type, fields={}) { ws.send(JSON.stringify({t:type,...fields})); },
      async next(type) {
        while (!messages.length) await once(ws,'message');
        const m=messages.shift();
        assert.equal(m.t,type);
        return m;
      }
    };
  }
  const [host,guest,first,late] = await Promise.all(Array.from({length:4},client));
  host.send('create');
  const {code} = await host.next('room');
  first.send('watch',{code});
  await first.next('watching');
  assert.equal((await host.next('crowd')).count,1);
  await first.next('crowd');
  guest.send('join',{code});
  await guest.next('joined');
  await Promise.all([host,guest,first].map(c=>c.next('crowd')));
  assert.equal((await host.next('peer')).state,'joined');
  host.send('sel',{d:{p:[3,4]}});
  await Promise.all([first,guest].map(c=>c.next('sel')));
  const d={random:true,picks:[3,4],relay:{teams:[[3,0,1],[4,5,6]]}};
  host.send('m',{d});
  await Promise.all([first,guest].map(c=>c.next('m')));
  late.send('watch',{code});
  await late.next('watching');
  assert.deepEqual((await late.next('m')).d,d);
  for(const c of [host,first,guest,late])assert.equal((await c.next('crowd')).count,2);
  for (const type of ['k','choose','baoSkin','m','home','s']) first.send(type,{d:['KeyJ']});
  first.send('ping');
  await first.next('pong');
  guest.send('k',{d:['Digit1']});
  assert.deepEqual((await host.next('k')).d,['Digit1']);
  host.send('s',{d:{ph:'result',sc:[3,1]}});
  for(const c of [guest,first,late])assert.deepEqual((await c.next('s')).d.sc,[3,1]);
  first.send('bye');
  for(const c of [host,guest,late])assert.equal((await c.next('crowd')).count,1);
  host.send('bye');
  await guest.next('closed');
  await late.next('closed');
});
