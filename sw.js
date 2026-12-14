/* Gardien hors ligne : garde une copie de l'appli pour qu'elle s'ouvre sans Internet.
   IMPORTANT : changer VERSION à chaque modification d'un fichier de l'appli, sinon l'ancienne copie reste.
   Les heures ne sont pas ici : une mise à jour ne touche jamais aux données. */
"use strict";
const PREFIXE = 'pointage-';
const VERSION = PREFIXE + '0.9.1';
const FICHIERS = [
  './',
  './index.html',
  './export.js',
  './manifest.webmanifest',
  './polices/IBMPlexSans-Regular-Latin1.woff2',
  './polices/IBMPlexSans-SemiBold-Latin1.woff2',
  './polices/IBMPlexMono-Medium-Latin1.woff2',
  './polices/LICENSE.txt',
  './icones/xperium-180.png',
  './icones/xperium-192.png',
  './icones/xperium-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith(PREFIXE) && n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const demande = e.request;
  if (demande.method !== 'GET' || new URL(demande.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const copie = await c.match(demande.mode === 'navigate' ? './index.html' : demande, { ignoreSearch: true });
    return copie || fetch(demande);
  }));
});
