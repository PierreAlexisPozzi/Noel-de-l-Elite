#!/usr/bin/env node
/*
 * Crée UN lien de missive à la main, sans refaire le tirage.
 * Utile pour un convive arrivé après le tirage.
 *
 *   node outils/lien.mjs "Qui offre" "À qui" [adresse-du-site]
 *
 * Utilise le `secret` de js/config.js, donc le lien s'ouvre comme ceux du tirage.
 * Attention : la personne qui lance la commande voit qui offre à qui.
 */
import { readFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import vm from 'node:vm';

const [from, to, site = 'https://pierrealexispozzi.github.io/Noel-de-l-Elite/'] = process.argv.slice(2);
if (!from || !to) { console.error('Usage : node outils/lien.mjs "Qui offre" "À qui" [adresse-du-site]'); process.exit(1); }

const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL('../js/config.js', import.meta.url), 'utf8'), sandbox);
const CFG = sandbox.window.NOEL_CONFIG;
const EDITION = CFG.edition || new Date().getFullYear();

// identique à js/app.js (openToken) et outils/tirage.mjs
const SALT = 'noel-de-l-elite/' + (CFG.secret || '');
function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h || 1;
}
function keystream(nonce, n) {
  let x = hash32(SALT + '|' + Array.prototype.join.call(nonce, '.'));
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; out[i] = x & 255; }
  return out;
}
function seal(obj) {
  const data = new TextEncoder().encode(JSON.stringify(obj));
  const nonce = new Uint8Array(4); crypto.getRandomValues(nonce);
  const ks = keystream(nonce, data.length), out = new Uint8Array(4 + data.length);
  out.set(nonce, 0);
  for (let i = 0; i < data.length; i++) out[4 + i] = data[i] ^ ks[i];
  return Buffer.from(out).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

console.log(`${from} : ${site.replace(/#.*$/, '')}#/m/${seal({ v: 1, f: from, t: to, y: EDITION })}`);
