// Starts a throwaway single-node MongoDB replica set for integration tests (transactions need one).
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { MongoClient } from 'mongodb';

function findMongod() {
  if (process.env.MONGOD_BIN && fs.existsSync(process.env.MONGOD_BIN)) return process.env.MONGOD_BIN;
  try { return execSync('which mongod', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null; } catch { return null; }
}
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

export async function startMongo() {
  const bin = findMongod();
  if (!bin) return null;
  const port = await freePort();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sofra-mongo-'));
  const proc = spawn(bin, ['--replSet', 'rs0', '--port', String(port), '--dbpath', dir, '--bind_ip', '127.0.0.1', '--quiet'], { stdio: 'ignore' });
  const direct = `mongodb://127.0.0.1:${port}/?directConnection=true`;
  let client;
  for (let i = 0; i < 60; i++) {
    try { client = await MongoClient.connect(direct, { serverSelectionTimeoutMS: 500 }); break; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  if (!client) { proc.kill(); throw new Error('mongod did not start'); }
  await client.db('admin').command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${port}` }] } });
  for (let i = 0; i < 60; i++) { if ((await client.db('admin').command({ hello: 1 })).isWritablePrimary) break; await new Promise((r) => setTimeout(r, 250)); }
  await client.close();
  return { uri: `mongodb://127.0.0.1:${port}/sofra_test?replicaSet=rs0`, stop: () => { proc.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); } };
}

/** Tiny HTTP client that keeps the auth cookie, like a browser would. */
export class Client {
  constructor(base) { this.base = base; this.cookie = ''; }
  async req(method, url, body, isForm) {
    const res = await fetch(this.base + url, {
      method, headers: { ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...(this.cookie ? { cookie: this.cookie } : {}) },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    const text = await res.text();
    let json; try { json = text ? JSON.parse(text) : null; } catch { json = text; }
    return { status: res.status, body: json };
  }
  get(u) { return this.req('GET', u); }
  post(u, b) { return this.req('POST', u, b ?? {}); }
  patch(u, b) { return this.req('PATCH', u, b); }
  put(u, b) { return this.req('PUT', u, b); }
}
