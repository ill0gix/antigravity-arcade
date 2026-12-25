/* Google Antigravity — Unified Zero-Setup Online & Persistent Storage Engine for Orb Wars
 * Multi-layer persistence: Server Disk (/api/ow-store when present) + localStorage + IndexedDB + window.name
 * Real-time multiplayer: WebRTC PeerJS (Public Directory Hub + Direct Room Codes) + BroadcastChannel
 * 100% compatible with Antigravity Preview, GitHub Pages, and itch.io.
 */
(function (global) {
  'use strict';

  const DB_KEY = 'ag_orbwars_db_v1';
  const UID_KEY = 'ag_orbwars_uid_v1';
  const KV_KEY = 'ag_orbwars_kv_v1';
  const IDB_NAME = 'ag_orbwars_persist_v1';
  const WN_PREFIX = 'AG_OW_STATE:';
  const BC_DB = 'ag_orbwars_db_chan_v1';
  const HUB_ID = 'ag-orbwars-pub-hub-v1';
  const CODE_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const ICE_CFG = {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    }
  };

  function randId(len = 10) {
    return Math.random().toString(36).slice(2, 2 + len) + Date.now().toString(36).slice(-4);
  }
  function genCode(len = 4) {
    let s = '';
    for (let i = 0; i < len; i++) s += CODE_ALPHA[Math.floor(Math.random() * CODE_ALPHA.length)];
    return s;
  }
  function cleanCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }
  function clone(v) {
    return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  }

  // ---- Layer D: window.name backup (survives navigation even in strict iframes) ----
  function readWinName() {
    try {
      if (typeof window.name === 'string' && window.name.startsWith(WN_PREFIX)) {
        return JSON.parse(window.name.slice(WN_PREFIX.length));
      }
    } catch (_) {}
    return null;
  }
  function writeWinName(obj) {
    try {
      const str = WN_PREFIX + JSON.stringify(obj);
      if (str.length < 1500000) window.name = str;
    } catch (_) {}
  }

  // ---- Layer C: IndexedDB backup ----
  let idbPromise = null;
  function openIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; clearTimeout(tm); resolve(v); } };
      const tm = setTimeout(() => finish(null), 900);
      try {
        if (!global.indexedDB) return finish(null);
        const req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          try {
            const d = req.result;
            if (!d.objectStoreNames.contains('state')) d.createObjectStore('state');
          } catch (_) {}
        };
        req.onsuccess = () => finish(req.result);
        req.onerror = () => finish(null);
        req.onblocked = () => finish(null);
      } catch (_) { finish(null); }
    });
    return idbPromise;
  }
  function idbGet(key) {
    return openIDB().then(d => {
      if (!d) return null;
      return new Promise(res => {
        let done = false;
        const finish = (v) => { if (!done) { done = true; clearTimeout(tm); res(v); } };
        const tm = setTimeout(() => finish(null), 900);
        try {
          const tx = d.transaction('state', 'readonly');
          const r = tx.objectStore('state').get(key);
          r.onsuccess = () => finish(r.result ?? null);
          r.onerror = () => finish(null);
        } catch (_) { finish(null); }
      });
    });
  }
  function idbSet(key, val) {
    openIDB().then(d => {
      if (!d) return;
      try {
        const tx = d.transaction('state', 'readwrite');
        tx.objectStore('state').put(val, key);
      } catch (_) {}
    });
  }

  // ---- Layer B: localStorage helpers ----
  function lsGetJson(k, def) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (_) { return def; }
  }
  function lsSetJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  // ---- Layer A: Optional disk API (/api/ow-store on Arcade server; gracefully disabled on static hosts) ----
  let diskApiAvailable = null; // null = unknown, true = active, false = static host
  function postDisk(payload) {
    if (diskApiAvailable === false) return;
    try {
      fetch('./api/ow-store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).then(r => { if (r.status === 404 || r.status === 405) diskApiAvailable = false; else if (r.ok) diskApiAvailable = true; })
        .catch(() => { diskApiAvailable = false; });
    } catch (_) { diskApiAvailable = false; }
  }

  let store = lsGetJson(DB_KEY, {});
  let kv = lsGetJson(KV_KEY, {});
  const wn = readWinName();
  if (wn && typeof wn === 'object') {
    if (wn.db) store = Object.assign({}, wn.db, store);
    if (wn.kv) kv = Object.assign({}, wn.kv, kv);
  }

  let uid = '';
  function ensureUid() {
    if (uid) return uid;
    try { uid = localStorage.getItem(UID_KEY) || ''; } catch (_) {}
    if (!uid && kv[UID_KEY]) uid = kv[UID_KEY];
    if (!uid) uid = 'u_' + randId(10);
    setKV(UID_KEY, uid, true);
    return uid;
  }
  const TAB_KEY = 'ag_orbwars_tab_v1';
  let tabId = '';
  try { tabId = sessionStorage.getItem(TAB_KEY) || ''; } catch (_) {}
  if (!tabId) {
    tabId = 't_' + randId(8);
    try { sessionStorage.setItem(TAB_KEY, tabId); } catch (_) {}
  }

  function persistAllLocal(dbOp, kvPatch) {
    lsSetJson(DB_KEY, store);
    lsSetJson(KV_KEY, kv);
    writeWinName({ db: store, kv });
    idbSet('bundle', { db: store, kv });
    if (dbOp || kvPatch) {
      const payload = {};
      if (dbOp) payload.dbOp = dbOp;
      if (kvPatch) payload.kv = kvPatch;
      postDisk(payload);
    }
  }

  function setKV(key, val, silentDisk) {
    if (val === null || val === undefined) {
      delete kv[key];
      try { localStorage.removeItem(key); } catch (_) {}
    } else {
      kv[key] = String(val);
      try { localStorage.setItem(key, String(val)); } catch (_) {}
    }
    lsSetJson(KV_KEY, kv);
    writeWinName({ db: store, kv });
    idbSet('bundle', { db: store, kv });
    if (!silentDisk) postDisk({ kv: { [key]: val === undefined ? null : (val === null ? null : String(val)) } });
  }

  function getKV(key) {
    try {
      const v = localStorage.getItem(key);
      if (v !== null && v !== undefined && v !== '') return v;
    } catch (_) {}
    return kv[key] !== undefined ? kv[key] : '';
  }

  function preserveProfileRoles(path, cur, next) {
    if (!path || !path.startsWith('profiles/') || !cur || !next) return next;
    const curRT = cur.roleT || 0, nextRT = next.roleT || 0;
    if (curRT > nextRT) {
      next.verified = !!cur.verified;
      next.vip = !!cur.vip;
      next.isAdmin = !!cur.isAdmin;
      next.roleT = curRT;
    }
    return next;
  }

  function applyHydrated(remoteDb, remoteKv) {
    let changed = false;
    if (remoteDb && typeof remoteDb === 'object') {
      for (const [k, v] of Object.entries(remoteDb)) {
        const cur = store[k];
        const vt = (v && v.t) || 0, ct = (cur && cur.t) || 0;
        const winDeleteTie = cur && cur._deleted && !(v && v._deleted) && vt === ct;
        if (!cur || (v && !winDeleteTie && vt >= ct)) {
          store[k] = preserveProfileRoles(k, cur, clone(v));
          changed = true;
        } else if (k.startsWith('profiles/') && cur && v && (v.roleT || 0) > (cur.roleT || 0)) {
          store[k] = Object.assign({}, cur, { verified: !!v.verified, vip: !!v.vip, isAdmin: !!v.isAdmin, roleT: v.roleT, t: Math.max(cur.t || 0, v.t || 0) });
          changed = true;
        }
      }
    }
    if (remoteKv && typeof remoteKv === 'object') {
      for (const [k, v] of Object.entries(remoteKv)) {
        if (v !== null && v !== undefined && v !== '') {
          // Prefer non-empty hydrated value if local is empty or if remote has richer history
          const curV = kv[k];
          if (!curV || (k === 'orbwars_alltime' && String(v).length > String(curV).length)) {
            kv[k] = String(v);
            try { localStorage.setItem(k, String(v)); } catch (_) {}
            changed = true;
          }
        }
      }
      if (kv[UID_KEY]) {
        uid = kv[UID_KEY];
        try { localStorage.setItem(UID_KEY, uid); } catch (_) {}
      }
    }
    if (changed) {
      lsSetJson(DB_KEY, store);
      lsSetJson(KV_KEY, kv);
      writeWinName({ db: store, kv });
    }
    return changed;
  }

  const listeners = new Set();
  function notifyAll() {
    listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  }

  function isPrivatePath(path) {
    const m = /^lobbies\/([^/]+)/.exec(path);
    if (!m) return false;
    const lob = store['lobbies/' + m[1]];
    return !!(lob && lob.isPrivate);
  }

  function applyOpLocal(op, path, data, fromRemote) {
    const prev = store[path];
    if (op === 'set') store[path] = preserveProfileRoles(path, prev, clone(data));
    else if (op === 'update') store[path] = preserveProfileRoles(path, prev, Object.assign({}, prev || {}, clone(data)));
    else if (op === 'delete') {
      const delT = Math.max(Date.now(), (data && data.t) || 0, (prev && prev.t ? prev.t + 1 : 0));
      store[path] = { _deleted: true, t: delT };
    }

    const diskOp = isPrivatePath(path) ? null : { op, path, data: store[path] };
    persistAllLocal(fromRemote ? null : diskOp, null);
    notifyAll();

    if (bcDB) { try { bcDB.postMessage({ tabId, op, path, data: store[path] }); } catch (_) {} }
    if (!fromRemote) {
      if (!isPrivatePath(path)) sendHubOp({ op, path, data: store[path] });
      const lm = /^lobbies\/([^/]+)/.exec(path);
      if (lm) sendMatchDbOp(lm[1], { op, path, data: store[path] });
      else if ((path.startsWith('global/') || path.startsWith('profiles/')) && activeMatch) sendMatchDbOp(activeMatch.mid, { op, path, data: store[path] });
    }
  }

  let bcDB = null;
  if (typeof BroadcastChannel !== 'undefined') {
    bcDB = new BroadcastChannel(BC_DB);
    bcDB.onmessage = (ev) => {
      const m = ev.data;
      if (!m || m.tabId === tabId) return;
      if (m.kind === 'tr' && m.ch) {
        emitTransient(m.ch, m.d);
        return;
      }
      if (m.kind === 'snap' && m.snap) {
        mergeSnapshot(m.snap, true);
        return;
      }
      if (m.op === 'delete') delete store[m.path];
      else if (m.op === 'set' || m.op === 'update') store[m.path] = preserveProfileRoles(m.path, store[m.path], clone(m.data));
      notifyAll();
    };
  }
  window.addEventListener('storage', (ev) => {
    if (ev.key === DB_KEY) { store = lsGetJson(DB_KEY, store); notifyAll(); }
  });

  // ---------------- Resilient Multi-Slot Public Mesh Hub (Zero-Setup PeerJS) ----------------
  const HUB_SLOTS = [HUB_ID, 'ag-orbwars-pub-hub-v2', 'ag-orbwars-pub-hub-v3'];
  let clientPeer = null;
  let hostPeer = null, myHubSlot = null;
  const hubOutConns = new Map(); // slotId -> DataConnection
  const hubClients = new Set();  // inbound DataConnections when hosting a slot
  const pendingHubOps = [];
  const seenOpIds = new Set();
  const seenSyncIds = new Set();
  const hubConnectCbs = new Set();
  const transientListeners = new Map();
  let opSeq = 0, syncSeq = 0, trSeq = 0, hubWatchTimer = null, hubClaimTimer = null;

  function onTransient(ch, fn) {
    if (!ch || typeof fn !== 'function') return () => {};
    let s = transientListeners.get(ch);
    if (!s) { s = new Set(); transientListeners.set(ch, s); }
    s.add(fn);
    return () => { s.delete(fn); };
  }

  function emitTransient(ch, data) {
    const s = transientListeners.get(ch);
    if (!s || !s.size) return;
    s.forEach((fn) => { try { fn(data); } catch (_) {} });
  }

  function broadcastTransient(ch, data) {
    if (!ch) return;
    const id = tabId + '_tr' + (++trSeq);
    rememberId(seenOpIds, id);
    if (bcDB) {
      try { bcDB.postMessage({ tabId, kind: 'tr', ch, d: data, id }); } catch (_) {}
    }
    const conns = allOpenHubConns();
    if (conns.length) {
      const msg = { kind: 'tr', ch, d: data, id };
      for (const c of conns) {
        try { c.send(msg); } catch (_) {}
      }
    }
  }

  function onHubConnect(fn) {
    hubConnectCbs.add(fn);
    if (allOpenHubConns().length > 0 || myHubSlot) { try { fn(); } catch (_) {} }
    return () => hubConnectCbs.delete(fn);
  }
  function fireHubConnect() {
    hubConnectCbs.forEach(fn => { try { fn(); } catch (_) {} });
  }

  function rememberId(set, id) {
    if (!id) return false;
    if (set.has(id)) return true;
    set.add(id);
    if (set.size > 1200) {
      let n = 0;
      for (const k of set) { set.delete(k); if (++n >= 400) break; }
    }
    return false;
  }

  function allOpenHubConns() {
    const out = [];
    for (const c of hubClients) { if (c && c.open) out.push(c); }
    for (const c of hubOutConns.values()) { if (c && c.open) out.push(c); }
    return out;
  }

  function getPublicSnapshot() {
    const out = {}, now = Date.now(), weekMs = 7 * 24 * 3600 * 1000;
    for (const [k, v] of Object.entries(store)) {
      if (!v || isPrivatePath(k)) continue;
      if (k.startsWith('lobbies/') && k.split('/').length === 2 && now - (v.t || 0) > 120000) continue;
      if (k.startsWith('play_events/') && v.t && now - v.t > weekMs) continue;
      if (k.startsWith('online/') && v.t > 0) {
        const refT = v._rxAt || v.t;
        const copy = Object.assign({}, v, { _age: Math.max(0, now - refT) });
        delete copy._rxAt;
        out[k] = copy;
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  function sendSnapChunked(conn, baseSid, snap) {
    if (!conn || !conn.open || !snap || typeof snap !== 'object') return;
    const entries = Object.entries(snap);
    if (!entries.length) return;
    // Always send online/ and names/ FIRST so online presence & session timers appear immediately
    const prio = [], rest = [];
    for (const e of entries) {
      if (e[0].startsWith('online/') || e[0].startsWith('names/')) prio.push(e);
      else rest.push(e);
    }
    const ordered = prio.concat(rest);
    const MAX_CHUNK_BYTES = 12000;
    let chunk = {}, chunkSize = 2, part = 0;
    const flushChunk = () => {
      if (!Object.keys(chunk).length) return;
      const sid = baseSid + '_p' + (part++);
      rememberId(seenSyncIds, sid);
      try { if (conn.open) conn.send({ kind: 'sync', sid, snap: chunk }); } catch (_) {}
      chunk = {}; chunkSize = 2;
    };
    for (const [k, v] of ordered) {
      let sz = 256;
      try { sz = k.length + JSON.stringify(v).length + 8; } catch (_) {}
      if (chunkSize > 2 && chunkSize + sz > MAX_CHUNK_BYTES) flushChunk();
      chunk[k] = v;
      chunkSize += sz;
      if (chunkSize >= MAX_CHUNK_BYTES) flushChunk();
    }
    flushChunk();
  }

  function stampOnlineRx(k, v, isLiveOp) {
    if (!k || !k.startsWith('online/') || !v || typeof v !== 'object') return v;
    const now = Date.now();
    if (!v.t || v.t <= 0) {
      v._rxAt = 0;
    } else if (isLiveOp) {
      v._rxAt = now;
    } else if (typeof v._age === 'number' && v._age >= 0) {
      v._rxAt = now - v._age;
    }
    return v;
  }

  function getPublicDigest() {
    const map = {}, now = Date.now(), weekMs = 7 * 24 * 3600 * 1000;
    for (const [k, v] of Object.entries(store)) {
      if (!v || isPrivatePath(k)) continue;
      if (k.startsWith('lobbies/') && k.split('/').length === 2 && now - (v.t || 0) > 120000) continue;
      if (k.startsWith('play_events/') && v.t && now - v.t > weekMs) continue;
      map[k] = v.t || 0;
    }
    return map;
  }

  function mergeSnapshot(snap, fromBC) {
    if (!snap || typeof snap !== 'object') return false;
    const changedDocs = {};
    let changed = false;
    for (const [k, v] of Object.entries(snap)) {
      if (!v || isPrivatePath(k)) continue;
      const cur = store[k];
      const vt = v.t || 0, ct = cur ? (cur.t || 0) : -1;
      if (!cur || vt > ct) {
        store[k] = stampOnlineRx(k, preserveProfileRoles(k, cur, clone(v)), false);
        changedDocs[k] = store[k];
        changed = true;
      } else if (vt === ct) {
        const next = stampOnlineRx(k, preserveProfileRoles(k, cur, clone(v)), false);
        if (JSON.stringify(cur) !== JSON.stringify(next)) {
          store[k] = next;
          changedDocs[k] = store[k];
          changed = true;
        }
      } else if (k.startsWith('profiles/') && cur && (v.roleT || 0) > (cur.roleT || 0)) {
        store[k] = Object.assign({}, cur, { verified: !!v.verified, vip: !!v.vip, isAdmin: !!v.isAdmin, roleT: v.roleT, t: Math.max(cur.t || 0, v.t || 0) });
        changedDocs[k] = store[k];
        changed = true;
      }
    }
    if (changed) {
      persistAllLocal(null, null);
      notifyAll();
      if (!fromBC && bcDB) { try { bcDB.postMessage({ tabId, kind: 'snap', snap: changedDocs }); } catch (_) {} }
    }
    return changed;
  }

  function flushPendingHubOps(conn) {
    if (!pendingHubOps.length || !conn || !conn.open) return;
    const copy = pendingHubOps.splice(0, pendingHubOps.length);
    for (const pkt of copy) {
      try { conn.send({ kind: 'dbop', pkt }); } catch (_) {}
    }
  }

  function sendHubOp(pkt) {
    if (!pkt) return;
    if (!pkt.opId) pkt.opId = tabId + '_' + (++opSeq) + '_' + Date.now().toString(36);
    if (pkt.path && pkt.path.startsWith('online/') && pkt.data && typeof pkt.data === 'object') {
      const clean = Object.assign({}, pkt.data);
      delete clean._rxAt;
      pkt = Object.assign({}, pkt, { data: clean });
    }
    rememberId(seenOpIds, pkt.opId);
    const conns = allOpenHubConns();
    if (!conns.length) {
      pendingHubOps.push(pkt);
      if (pendingHubOps.length > 200) pendingHubOps.shift();
      ensureHubConnected();
      return;
    }
    for (const c of conns) {
      try { c.send({ kind: 'dbop', pkt }); } catch (_) {}
    }
  }

  function handleHubData(conn, msg) {
    if (!msg) return;
    conn._lastSeen = Date.now();
    if (msg.kind === 'ping') {
      try { if (conn.open) conn.send({ kind: 'pong', t: msg.t }); } catch (_) {}
      return;
    }
    if (msg.kind === 'pong') return;
    if (msg.kind === 'tr' && msg.ch) {
      if (msg.id && rememberId(seenOpIds, msg.id)) return;
      emitTransient(msg.ch, msg.d);
      for (const c of allOpenHubConns()) {
        if (c !== conn && c.open) try { c.send(msg); } catch (_) {}
      }
      return;
    }
    if (msg.kind === 'digest' && msg.map && typeof msg.map === 'object') {
      const pub = getPublicSnapshot();
      const missing = {};
      let count = 0;
      for (const [k, v] of Object.entries(pub)) {
        const remoteT = msg.map[k];
        if (remoteT === undefined || (v.t || 0) > remoteT) {
          missing[k] = v;
          count++;
        }
      }
      if (count > 0 && conn.open) {
        sendSnapChunked(conn, tabId + '_d' + (++syncSeq), missing);
      }
      return;
    }
    if (msg.kind === 'sync' && msg.snap) {
      if (msg.sid && rememberId(seenSyncIds, msg.sid)) return;
      mergeSnapshot(msg.snap, false);
      const relaySid = msg.sid || (tabId + '_s' + (++syncSeq));
      rememberId(seenSyncIds, relaySid);
      for (const c of allOpenHubConns()) {
        if (c !== conn && c.open) sendSnapChunked(c, relaySid, msg.snap);
      }
      return;
    }
    if (msg.kind === 'dbop' && msg.pkt) {
      const p = msg.pkt;
      if (p.opId && rememberId(seenOpIds, p.opId)) return;
      if (p.op !== 'delete' && p.data) stampOnlineRx(p.path, p.data, true);
      applyOpLocal(p.op, p.path, p.data, true);
      let relayData = store[p.path];
      if (p.path && p.path.startsWith('online/') && relayData && typeof relayData === 'object') {
        relayData = Object.assign({}, relayData);
        delete relayData._rxAt;
      }
      const merged = (p.op === 'delete')
        ? { kind: 'dbop', pkt: p }
        : { kind: 'dbop', pkt: { op: p.op, path: p.path, data: relayData, opId: p.opId } };
      for (const c of allOpenHubConns()) {
        if (c !== conn && c.open) try { c.send(merged); } catch (_) {}
      }
      if (p.path && p.path.startsWith('profiles/') && store[p.path] && p.data && (store[p.path].roleT || 0) > (p.data.roleT || 0) && conn.open) {
        try { conn.send(merged); } catch (_) {}
      }
    }
  }

  function wireHubConn(conn, slotId) {
    conn._lastSeen = Date.now();
    const onOpen = () => {
      if (conn._agOpened) return;
      conn._agOpened = true;
      conn._lastSeen = Date.now();
      if (!slotId) hubClients.add(conn);
      sendSnapChunked(conn, tabId + '_s' + (++syncSeq), getPublicSnapshot());
      flushPendingHubOps(conn);
      fireHubConnect();
    };
    conn.on('open', onOpen);
    if (conn.open) onOpen();
    conn.on('data', (msg) => handleHubData(conn, msg));
    const cleanup = () => {
      if (slotId) {
        if (hubOutConns.get(slotId) === conn) hubOutConns.delete(slotId);
      } else {
        hubClients.delete(conn);
      }
      if (allOpenHubConns().length === 0 && !myHubSlot) scheduleClaimCheck(900);
    };
    conn.on('close', cleanup);
    conn.on('error', cleanup);
  }

  function connectToAllSlots() {
    if (!clientPeer || clientPeer.destroyed || !clientPeer.open) return;
    for (const slot of HUB_SLOTS) {
      if (slot === myHubSlot) continue;
      const existing = hubOutConns.get(slot);
      if (existing && (existing.open || Date.now() - (existing._createdAt || 0) < 6000)) continue;
      try {
        const c = clientPeer.connect(slot, { reliable: true });
        c._createdAt = Date.now();
        hubOutConns.set(slot, c);
        wireHubConn(c, slot);
      } catch (_) {}
    }
  }

  function scheduleClaimCheck(delayMs) {
    if (hubClaimTimer) clearTimeout(hubClaimTimer);
    hubClaimTimer = setTimeout(() => {
      hubClaimTimer = null;
      if (myHubSlot || allOpenHubConns().length > 0) return;
      claimFreeHubSlot(0);
    }, delayMs || 1500);
  }

  function claimFreeHubSlot(idx) {
    if (typeof global.Peer === 'undefined' || myHubSlot || idx >= HUB_SLOTS.length) return;
    const slot = HUB_SLOTS[idx];
    try {
      if (hostPeer) { try { hostPeer.destroy(); } catch (_) {} hostPeer = null; }
      const hp = new global.Peer(slot, ICE_CFG);
      hostPeer = hp;
      hp.on('open', () => {
        if (hp !== hostPeer) return;
        myHubSlot = slot;
        // Drop any self-connection to our own slot, and bridge to other slots
        const selfConn = hubOutConns.get(slot);
        if (selfConn) { try { selfConn.close(); } catch (_) {} hubOutConns.delete(slot); }
        connectToAllSlots();
        fireHubConnect();
      });
      hp.on('disconnected', () => {
        if (hp === hostPeer && !hp.destroyed) { try { hp.reconnect(); } catch (_) {} }
      });
      hp.on('close', () => {
        if (hp === hostPeer) { myHubSlot = null; hostPeer = null; scheduleClaimCheck(1200); }
      });
      hp.on('connection', (conn) => wireHubConn(conn, null));
      hp.on('error', (err) => {
        if (hp !== hostPeer) return;
        myHubSlot = null;
        try { hp.destroy(); } catch (_) {}
        hostPeer = null;
        if (err && err.type === 'unavailable-id') {
          // Slot already owned — connect to it and try claiming next backup slot if still isolated
          connectToAllSlots();
          if (idx + 1 < HUB_SLOTS.length) {
            setTimeout(() => { if (!myHubSlot && allOpenHubConns().length === 0) claimFreeHubSlot(idx + 1); }, 350);
          }
        }
      });
    } catch (_) {}
  }

  function ensureHubConnected() {
    if (typeof global.Peer === 'undefined') return;
    if (!clientPeer || clientPeer.destroyed) {
      startPublicHub();
      return;
    }
    if (clientPeer.disconnected) {
      try { clientPeer.reconnect(); } catch (_) {}
    } else if (clientPeer.open) {
      connectToAllSlots();
      if (!myHubSlot && allOpenHubConns().length === 0) scheduleClaimCheck(1500);
    }
  }

  function getHubStatus() {
    const conns = allOpenHubConns().length;
    return {
      connected: conns > 0 || !!myHubSlot,
      peers: conns,
      hostingSlot: myHubSlot || ''
    };
  }

  let hubGlobalWired = false;
  function startPublicHub() {
    if (typeof global.Peer === 'undefined') return;
    if (!hubGlobalWired && typeof window !== 'undefined') {
      hubGlobalWired = true;
      window.addEventListener('online', () => { ensureHubConnected(); setTimeout(requestSync, 600); });
      window.addEventListener('focus', () => { ensureHubConnected(); requestSync(); });
      // Release PeerJS ID cleanly on navigation/close so no zombie hub blocks the slot
      const releasePeers = () => {
        try { if (hostPeer && !hostPeer.destroyed) hostPeer.destroy(); } catch (_) {}
        try { if (clientPeer && !clientPeer.destroyed) clientPeer.destroy(); } catch (_) {}
      };
      window.addEventListener('pagehide', releasePeers);
      window.addEventListener('beforeunload', releasePeers);
    }
    if (clientPeer && !clientPeer.destroyed) { ensureHubConnected(); return; }
    try {
      const p = new global.Peer(undefined, ICE_CFG);
      clientPeer = p;
      p.on('open', () => {
        if (p !== clientPeer) return;
        connectToAllSlots();
        scheduleClaimCheck(1500);
      });
      p.on('disconnected', () => {
        if (p === clientPeer && !p.destroyed) { try { p.reconnect(); } catch (_) {} }
      });
      p.on('close', () => {
        if (p === clientPeer) { clientPeer = null; setTimeout(() => ensureHubConnected(), 1200); }
      });
      p.on('error', () => {
        if (p === clientPeer && allOpenHubConns().length === 0 && !myHubSlot) scheduleClaimCheck(2000);
      });
    } catch (_) {}

    if (!hubWatchTimer) {
      hubWatchTimer = setInterval(() => {
        const now = Date.now();
        // Keepalive ping & stale-connection pruning
        for (const c of allOpenHubConns()) {
          if (now - (c._lastSeen || 0) > 26000) {
            try { c.close(); } catch (_) {}
            continue;
          }
          try { c.send({ kind: 'ping', t: now }); } catch (_) {}
        }
        // Lightweight digest sync so no account, online status, message, or GP is ever missed
        const conns = allOpenHubConns();
        if (conns.length > 0) {
          const map = getPublicDigest();
          for (const c of conns) {
            try { c.send({ kind: 'digest', map }); } catch (_) {}
          }
        }
        // Reconnect to any open slots or claim a free slot if isolated
        ensureHubConnected();
      }, 10000);
    }
  }

  // ---------------- Direct Match Room (Public & Private Room Codes + Live Game Packets) ----------------
  let activeMatch = null;
  let hostDropCbs = new Set();

  function onHostDrop(fn) {
    hostDropCbs.add(fn);
    return () => hostDropCbs.delete(fn);
  }
  function fireHostDrop(m) {
    if (!m || m !== activeMatch || m.isHost) return;
    hostDropCbs.forEach(fn => { try { fn({ mid: m.mid, code: m.code, gen: m.gen || 0 }); } catch (_) {} });
  }

  function closePeerOnly(m) {
    if (!m) return;
    if (m.reconnTimer) { clearTimeout(m.reconnTimer); m.reconnTimer = null; }
    if (m.conns) { m.conns.forEach(c => { try { c.close(); } catch (_) {} }); m.conns.clear(); }
    if (m.hostConn) { try { m.hostConn._agIgnoreClose = true; m.hostConn.close(); } catch (_) {} m.hostConn = null; }
    if (m.peer) { try { m.peer.destroy(); } catch (_) {} m.peer = null; }
    if (m.codePeer) { try { m.codePeer.destroy(); } catch (_) {} m.codePeer = null; }
  }

  function closeMatchRoom(onlyMid) {
    if (!activeMatch) return;
    if (onlyMid && activeMatch.mid !== onlyMid) return;
    const m = activeMatch; activeMatch = null;
    closePeerOnly(m);
    if (m.bc) { try { m.bc.close(); } catch (_) {} }
  }

  function getMatchSubtree(mid) {
    const out = {}, pref = 'lobbies/' + mid;
    for (const [k, v] of Object.entries(store)) {
      if (k === pref || k.startsWith(pref + '/')) out[k] = v;
    }
    return out;
  }

  function sendMatchDbOp(mid, pkt) {
    if (!activeMatch || activeMatch.mid !== mid) return;
    const msg = { kind: 'mdb', tabId, mid, pkt };
    if (activeMatch.bc) { try { activeMatch.bc.postMessage(msg); } catch (_) {} }
    if (activeMatch.isHost) {
      activeMatch.conns.forEach(c => { try { if (c.open) c.send(msg); } catch (_) {} });
    } else if (activeMatch.hostConn && activeMatch.hostConn.open) {
      try { activeMatch.hostConn.send(msg); } catch (_) {}
    }
  }

  function dispatchRoomPacket(m, msg) {
    if (!msg) return;
    if (msg.kind === 'mdb' && msg.pkt) {
      applyOpLocal(msg.pkt.op, msg.pkt.path, msg.pkt.data, true);
      if (m.isHost) {
        m.conns.forEach(c => { if (c !== msg._src && c.open) try { c.send({ kind: 'mdb', mid: m.mid, pkt: msg.pkt }); } catch (_) {} });
      }
      return;
    }
    if (msg.kind === 'msync' && msg.snap) {
      for (const [k, v] of Object.entries(msg.snap)) store[k] = clone(v);
      persistAllLocal(null, null); notifyAll();
      return;
    }
    if (msg.kind === 'topic') {
      if (m.isHost && msg.relay) {
        m.conns.forEach(c => { if (c !== msg._src && c.open) try { c.send({ kind: 'topic', topic: msg.topic, data: msg.data, by: msg.by }); } catch (_) {} });
      }
      const hs = m.topicHandlers.get(msg.topic);
      if (hs) hs.forEach(fn => { try { fn({ data: msg.data, by: msg.by }); } catch (e) { console.error(e); } });
    }
  }

  function wireHostPeer(m, peer) {
    peer.on('connection', (conn) => {
      conn.on('open', () => {
        if (m !== activeMatch) { try { conn.close(); } catch (_) {} return; }
        m.conns.add(conn);
        conn.send({ kind: 'probe_ok', mid: m.mid, code: m.code, gen: m.gen || 0, snap: getMatchSubtree(m.mid) });
      });
      conn.on('data', (d) => {
        if (!d || m !== activeMatch) return;
        d._src = conn;
        if (d.kind === 'probe') {
          conn.send({ kind: 'probe_ok', mid: m.mid, code: m.code, gen: m.gen || 0, snap: getMatchSubtree(m.mid) });
          return;
        }
        dispatchRoomPacket(m, d);
      });
      conn.on('close', () => m.conns.delete(conn));
      conn.on('error', () => m.conns.delete(conn));
    });
    peer.on('error', () => {});
  }

  function ensureMatchBC(m) {
    if (m.bc || typeof BroadcastChannel === 'undefined') return;
    m.bc = new BroadcastChannel('ag_ow_rm_' + m.code);
    m.bc.onmessage = (ev) => {
      const d = ev.data;
      if (!d || d.tabId === tabId || m !== activeMatch) return;
      if (d.kind === 'probe' && m.isHost) {
        m.bc.postMessage({ kind: 'probe_ok', tabId, mid: m.mid, code: m.code, gen: m.gen || 0, snap: getMatchSubtree(m.mid) });
        return;
      }
      if (d.kind === 'probe_ok' && m._onProbeOk) { m._onProbeOk(d); return; }
      dispatchRoomPacket(m, d);
    };
  }

  function hostPeerId(code, gen) {
    return gen > 0 ? ('ag-ow-rm-' + code + '-h' + gen) : ('ag-ow-rm-' + code);
  }

  function claimHostPeer(m, peerId, attempt) {
    if (typeof global.Peer === 'undefined' || m !== activeMatch || !m.isHost) return;
    try {
      const peer = new global.Peer(peerId, ICE_CFG);
      m.peer = peer;
      wireHostPeer(m, peer);
      peer.on('error', (err) => {
        if (err && err.type === 'unavailable-id' && attempt < 6 && m === activeMatch && m.isHost) {
          try { peer.destroy(); } catch (_) {}
          if (m.peer === peer) m.peer = null;
          setTimeout(() => claimHostPeer(m, peerId, attempt + 1), 1200);
        }
      });
    } catch (_) {}
  }

  function hostMatchRoom(mid, rawCode, gen) {
    closeMatchRoom();
    const code = cleanCode(rawCode) || genCode(4);
    const g = Math.max(0, gen | 0);
    const m = { mid, code, gen: g, isHost: true, peer: null, codePeer: null, conns: new Set(), hostConn: null, bc: null, reconnTimer: null, topicHandlers: new Map() };
    activeMatch = m;
    ensureMatchBC(m);
    claimHostPeer(m, hostPeerId(code, g), 0);
    return code;
  }

  // Promote an existing client match room in-place to become the new Host (preserving topicHandlers & BC)
  function promoteToHost(mid, rawCode, gen, forLobby) {
    const code = cleanCode(rawCode || (activeMatch && activeMatch.code) || '') || genCode(4);
    const g = Math.max(0, gen | 0);
    if (!activeMatch || (mid && activeMatch.mid && activeMatch.mid !== mid)) {
      activeMatch = { mid, code, gen: g, isHost: true, peer: null, codePeer: null, conns: new Set(), hostConn: null, bc: null, reconnTimer: null, topicHandlers: new Map() };
    }
    const m = activeMatch;
    closePeerOnly(m);
    m.mid = mid || m.mid;
    m.code = code;
    m.gen = g;
    m.isHost = true;
    m._onProbeOk = null;
    ensureMatchBC(m);

    if (typeof global.Peer !== 'undefined') {
      claimHostPeer(m, hostPeerId(code, g), 0);
      // In waiting room, also try to reclaim the base room-code peer ID so brand-new code joiners can connect
      if (forLobby && g > 0) {
        const tryClaimBase = (attempt) => {
          if (m !== activeMatch || !m.isHost) return;
          try {
            const cp = new global.Peer(hostPeerId(code, 0), ICE_CFG);
            m.codePeer = cp;
            wireHostPeer(m, cp);
            cp.on('error', (err) => {
              if (err && err.type === 'unavailable-id' && attempt < 6) {
                try { cp.destroy(); } catch (_) {}
                if (m.codePeer === cp) m.codePeer = null;
                m.reconnTimer = setTimeout(() => tryClaimBase(attempt + 1), 1500);
              }
            });
          } catch (_) {}
        };
        m.reconnTimer = setTimeout(() => tryClaimBase(0), 600);
      }
    }
    return code;
  }

  // Reconnect an existing non-host client in-place to the migrated Host generation (preserving topicHandlers & BC)
  function reconnectToHost(mid, rawCode, gen) {
    const code = cleanCode(rawCode || (activeMatch && activeMatch.code) || '');
    const g = Math.max(0, gen | 0);
    if (!code) return;
    if (!activeMatch || (mid && activeMatch.mid && activeMatch.mid !== mid)) {
      activeMatch = { mid, code, gen: g, isHost: false, peer: null, codePeer: null, conns: new Set(), hostConn: null, bc: null, reconnTimer: null, topicHandlers: new Map() };
    }
    const m = activeMatch;
    closePeerOnly(m);
    m.mid = mid || m.mid;
    m.code = code;
    m.gen = g;
    m.isHost = false;
    ensureMatchBC(m);

    if (typeof global.Peer !== 'undefined') {
      const targetId = hostPeerId(code, g);
      const attemptConn = (tries) => {
        if (m !== activeMatch || m.isHost || m.gen !== g) return;
        try {
          const peer = new global.Peer(undefined, ICE_CFG);
          m.peer = peer;
          let opened = false;
          const retry = () => {
            if (opened || m !== activeMatch || m.isHost || m.gen !== g) return;
            try { peer.destroy(); } catch (_) {}
            if (m.peer === peer) m.peer = null;
            if (tries < 6) m.reconnTimer = setTimeout(() => attemptConn(tries + 1), 650);
          };
          peer.on('open', () => {
            if (m !== activeMatch || m.isHost || m.gen !== g) return;
            const conn = peer.connect(targetId, { reliable: true });
            m.hostConn = conn;
            const openGuard = setTimeout(() => { if (!opened) retry(); }, 2200);
            conn.on('open', () => {
              opened = true; clearTimeout(openGuard);
              conn.send({ kind: 'probe', tabId, code });
            });
            conn.on('data', (d) => {
              if (!d || m !== activeMatch) return;
              if (d.kind === 'probe_ok') {
                if (d.snap) { for (const [k, v] of Object.entries(d.snap)) store[k] = clone(v); persistAllLocal(null, null); notifyAll(); }
                return;
              }
              dispatchRoomPacket(m, d);
            });
            conn.on('close', () => {
              clearTimeout(openGuard);
              if (!conn._agIgnoreClose && opened && m === activeMatch && !m.isHost && m.gen === g) fireHostDrop(m);
            });
            conn.on('error', () => { clearTimeout(openGuard); if (!opened) retry(); });
          });
          peer.on('error', () => { if (!opened) retry(); });
        } catch (_) {}
      };
      m.reconnTimer = setTimeout(() => attemptConn(0), 250);
    }
  }

  function connectMatchByCode(rawCode) {
    const code = cleanCode(rawCode);
    if (!code) return Promise.resolve(null);
    for (const [k, v] of Object.entries(store)) {
      if (k.startsWith('lobbies/') && k.split('/').length === 2 && v && cleanCode(v.code) === code && v.status === 'waiting' && Date.now() - (v.t || 0) < 90000) {
        const mid = k.split('/')[1];
        return attachClientMatchRoom(mid, code, v.hostGen || 0).then(() => ({ id: mid, ...v }));
      }
    }
    return attachClientMatchRoom(null, code, 0);
  }

  function attachClientMatchRoom(knownMid, rawCode, gen) {
    closeMatchRoom();
    const code = cleanCode(rawCode);
    const g = Math.max(0, gen | 0);
    return new Promise((resolve) => {
      let done = false;
      const finish = (val) => { if (!done) { done = true; clearTimeout(timer); resolve(val); } };
      const timer = setTimeout(() => finish(null), 5000);
      const m = { mid: knownMid, code, gen: g, isHost: false, peer: null, codePeer: null, conns: new Set(), hostConn: null, bc: null, reconnTimer: null, topicHandlers: new Map() };
      activeMatch = m;

      const onProbeOk = (d) => {
        if (!d || !d.mid) return;
        m.mid = d.mid;
        if (d.gen) m.gen = d.gen;
        if (d.snap) {
          for (const [k, v] of Object.entries(d.snap)) store[k] = clone(v);
          persistAllLocal(null, null); notifyAll();
        }
        const lob = store['lobbies/' + m.mid];
        finish(lob ? { id: m.mid, ...lob } : null);
      };
      m._onProbeOk = onProbeOk;

      ensureMatchBC(m);
      if (m.bc) m.bc.postMessage({ kind: 'probe', tabId, code });

      if (typeof global.Peer !== 'undefined') {
        try {
          const peer = new global.Peer(undefined, ICE_CFG);
          m.peer = peer;
          peer.on('open', () => {
            const conn = peer.connect(hostPeerId(code, g), { reliable: true });
            m.hostConn = conn;
            let opened = false;
            conn.on('open', () => { opened = true; conn.send({ kind: 'probe', tabId, code }); });
            conn.on('data', (d) => {
              if (!d) return;
              if (d.kind === 'probe_ok') { onProbeOk(d); return; }
              dispatchRoomPacket(m, d);
            });
            conn.on('close', () => {
              if (!conn._agIgnoreClose && opened && m === activeMatch && !m.isHost) fireHostDrop(m);
            });
            conn.on('error', () => { if (!done && !m.bc) finish(null); });
          });
          peer.on('error', () => {});
        } catch (_) {}
      }
      if (knownMid) {
        const lob = store['lobbies/' + knownMid];
        if (lob) setTimeout(() => finish({ id: knownMid, ...lob }), 160);
      }
    });
  }

  function joinLiveRoom(mid, code) {
    if (!activeMatch || (mid && activeMatch.mid !== mid)) {
      const lob = store['lobbies/' + mid];
      const c = cleanCode(code || (lob && lob.code) || mid);
      if (!activeMatch) {
        activeMatch = { mid, code: c, gen: (lob && lob.hostGen) || 0, isHost: false, peer: null, codePeer: null, conns: new Set(), hostConn: null, bc: null, reconnTimer: null, topicHandlers: new Map() };
        ensureMatchBC(activeMatch);
      }
    }
    const m = activeMatch;
    return Promise.resolve({
      emit(topic, data) {
        const pkt = { kind: 'topic', tabId, topic, data, by: ensureUid(), relay: !m.isHost };
        if (m.bc) { try { m.bc.postMessage(pkt); } catch (_) {} }
        if (m.isHost) {
          m.conns.forEach(c => { try { if (c.open) c.send(pkt); } catch (_) {} });
        } else if (m.hostConn && m.hostConn.open) {
          try { m.hostConn.send(pkt); } catch (_) {}
        }
        return Promise.resolve();
      },
      on(topic, fn) {
        if (!m.topicHandlers.has(topic)) m.topicHandlers.set(topic, new Set());
        m.topicHandlers.get(topic).add(fn);
        return () => { const s = m.topicHandlers.get(topic); if (s) s.delete(fn); };
      },
      leave() { m.topicHandlers.clear(); }
    });
  }

  // ---------------- Firestore-compatible DB Facade ----------------
  function makeDocSnap(id, val) {
    const exists = val !== undefined && val !== null && !val._deleted;
    return { id, exists, data: () => (exists ? clone(val) : undefined) };
  }
  function makeQuerySnap(colPath, filter) {
    const pref = colPath + '/', depth = colPath.split('/').length + 1, docs = [];
    for (const [k, v] of Object.entries(store)) {
      if (!k.startsWith(pref) || v === undefined || v === null || v._deleted) continue;
      const parts = k.split('/');
      if (parts.length !== depth) continue;
      if (filter && v[filter.field] !== filter.val) continue;
      docs.push(makeDocSnap(parts[parts.length - 1], v));
    }
    return { size: docs.length, empty: docs.length === 0, docs };
  }
  function makeDocRef(path) {
    const id = path.split('/').pop();
    return {
      id, path,
      collection(sub) { return makeColRef(path + '/' + sub); },
      get() { return Promise.resolve(makeDocSnap(id, store[path])); },
      set(data) { applyOpLocal('set', path, data, false); return Promise.resolve(); },
      update(data) { applyOpLocal('update', path, data, false); return Promise.resolve(); },
      delete() { applyOpLocal('delete', path, null, false); return Promise.resolve(); },
      onSnapshot(cb) {
        let lastJson = null;
        const fire = () => {
          const snap = makeDocSnap(id, store[path]);
          const j = JSON.stringify(snap.exists ? snap.data() : null);
          if (j !== lastJson) { lastJson = j; cb(snap); }
        };
        listeners.add(fire); setTimeout(fire, 0);
        return () => listeners.delete(fire);
      }
    };
  }
  function makeColRef(path, filter) {
    return {
      path,
      doc(id) { return makeDocRef(path + '/' + (id || randId(12))); },
      where(field, op, val) { return makeColRef(path, { field, op, val }); },
      get() { return Promise.resolve(makeQuerySnap(path, filter)); },
      onSnapshot(cb) {
        let lastJson = null;
        const fire = () => {
          const qs = makeQuerySnap(path, filter);
          const j = JSON.stringify(qs.docs.map(d => [d.id, d.data()]));
          if (j !== lastJson) { lastJson = j; cb(qs); }
        };
        listeners.add(fire); setTimeout(fire, 0);
        return () => listeners.delete(fire);
      }
    };
  }

  const db = {
    doc: (p) => makeDocRef(p.replace(/^\/+|\/+$/g, '')),
    collection: (p) => makeColRef(p.replace(/^\/+|\/+$/g, '')),
    onPrefix(prefix, cb) {
      let lastJson = null;
      const fire = () => {
        const docs = [];
        for (const [k, v] of Object.entries(store)) {
          if (k.startsWith(prefix) && v !== undefined && v !== null && !v._deleted) {
            docs.push({ path: k, id: k.split('/').pop(), data: clone(v) });
          }
        }
        const j = JSON.stringify(docs);
        if (j !== lastJson) { lastJson = j; cb(docs); }
      };
      listeners.add(fire); setTimeout(fire, 0);
      return () => listeners.delete(fire);
    }
  };

  let initPromise = null;
  function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      // 1. Hydrate from IndexedDB (bounded by strict timeout in openIDB/idbGet)
      try {
        const idbBundle = await idbGet('bundle');
        if (idbBundle) applyHydrated(idbBundle.db, idbBundle.kv);
      } catch (_) {}

      // 2. Hydrate from Arcade server disk API only when not on static hosts, with strict timeout
      const host = (typeof location !== 'undefined' && location.hostname) ? location.hostname.toLowerCase() : '';
      const proto = (typeof location !== 'undefined' && location.protocol) ? location.protocol : '';
      const isStaticHost = proto === 'file:' || host.endsWith('.github.io') || host.endsWith('.itch.zone') || host.endsWith('.itch.io');
      if (isStaticHost) {
        diskApiAvailable = false;
      } else {
        try {
          const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const tm = setTimeout(() => { try { if (ac) ac.abort(); } catch (_) {} }, 1200);
          try {
            const res = await Promise.race([
              fetch('./api/ow-store', { cache: 'no-store', signal: ac ? ac.signal : undefined }),
              new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1250))
            ]);
            if (res && res.ok) {
              diskApiAvailable = true;
              const disk = await res.json();
              if (disk) applyHydrated(disk.db, disk.kv);
            } else {
              diskApiAvailable = false;
            }
          } finally {
            clearTimeout(tm);
          }
        } catch (_) {
          diskApiAvailable = false;
        }
      }

      ensureUid();
      // Sync local key store upward if disk was empty
      if (diskApiAvailable) postDisk({ kv });
      startPublicHub();
      return { uid, tabId, db };
    })();
    return initPromise;
  }

  function setUid(newUid) {
    if (!newUid) return;
    uid = newUid;
    setKV(UID_KEY, uid, false);
  }

  function requestSync() {
    ensureHubConnected();
    const conns = allOpenHubConns();
    if (!conns.length) return;
    const map = getPublicDigest();
    const snap = getPublicSnapshot();
    const sid = tabId + '_r' + (++syncSeq);
    for (const c of conns) {
      try { c.send({ kind: 'digest', map }); } catch (_) {}
      sendSnapChunked(c, sid, snap);
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) requestSync();
    });
  }

  global.AGOrbNet = {
    init,
    db,
    genCode,
    cleanCode,
    hostMatchRoom,
    promoteToHost,
    reconnectToHost,
    onHostDrop,
    onHubConnect,
    onTransient,
    broadcastTransient,
    requestSync,
    getHubStatus,
    connectMatchByCode,
    attachClientMatchRoom,
    joinLiveRoom,
    closeMatchRoom,
    setKV,
    getKV,
    setUid,
    getUid: () => ensureUid(),
    getTabId: () => tabId
  };
})(window);
