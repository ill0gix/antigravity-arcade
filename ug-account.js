/* UltimateGames Shared Account Layer (100% compatible with Orb Wars AGOrbNet profiles) */
(function (global) {
  'use strict';

  const NKEY = 'orbwars_user';
  const DKEY = 'orbwars_disp';
  const UKEY = 'orbwars_uchg';
  const CKEY = 'orbwars_ch';
  const UCD = 18000000;
  const ONLINE_MS = 45000;
  const ADMIN_NAMES = new Set(['ultimategamesyt', 'ultimategamesyt2']);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const BAD_RE = /\b(fuck|shit|bitch|cunt|nigg|fagg|retard|slut|whore|porn|cock|dick|pussy|asshole|kys)\b/i;
  function isBad(s) {
    const raw = String(s || '');
    const flat = raw.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, '');
    return BAD_RE.test(raw) || BAD_RE.test(flat);
  }
  function safeName(raw, max) {
    const m = max || 20;
    const name = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, m);
    if (!name) return { err: 'Enter a name first.' };
    if (name.length < 2) return { err: 'Name must be at least 2 characters.' };
    if (isBad(name)) return { err: 'That name is not allowed.' };
    return { name };
  }

  async function sha256(s) {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (_) {
      let h = 5381;
      for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
      return 'x' + h;
    }
  }
  const hashCode = (uid, c) => sha256('ow:' + uid + ':' + c);
  const hashCodeG = c => sha256('owg:' + c);

  function badgeHtml(v, vip, adm) {
    if (v && typeof v === 'object') {
      adm = !!(v.isAdmin || v.adm || ADMIN_NAMES.has(nk(v.user || '')));
      vip = !!v.vip;
      v = !!(v.verified || v.ver);
    }
    const items = [];
    if (adm) items.push('<span class="ug-b-ic" title="Admin"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e53935"/><path fill="#fff" d="M10.65 5.4h2.7L17.6 18h-2.55l-.85-2.75H9.8L8.95 18H6.4l4.25-12.6zm-.15 7.65h3L12 8.2l-1.5 4.85z"/></svg></span>');
    if (vip) items.push('<span class="ug-b-ic" title="VIP" style="filter:drop-shadow(0 0 3px rgba(255,212,0,.55))"><svg viewBox="0 0 24 24"><polygon points="12,1.2 22.8,12 12,22.8 1.2,12" fill="#f5b800" stroke="#ffe885" stroke-width="1.4"/><polygon points="12,5.4 18.6,12 12,18.6 5.4,12" fill="#fff2a8" opacity=".45"/></svg></span>');
    if (v) items.push('<span class="ug-b-ic" title="Verified"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2d95ff"/><path fill="#fff" d="M9.5 16.5 5 12l1.45-1.45L9.5 13.6 17.55 5.55 19 7z"/></svg></span>');
    return items.length ? '<span class="ug-b-wrap">' + items.join('') + '</span>' : '';
  }

  function onlineDotHtml(isOn) {
    return isOn ? '<span class="ug-on-dot" title="Online"></span>' : '';
  }

  let db = null;
  let uid = '';
  let sid = '';
  let initPromise = null;
  let unsub = null;
  let unsubBan = null;
  let unsubDel = null;
  let hbTimer = null;
  const onlineMap = Object.create(null);
  const nameMap = Object.create(null);
  const listeners = new Set();

  const state = {
    ready: false,
    uid: '',
    user: '',
    disp: '',
    bio: '',
    tagline: '',
    uchg: 0,
    ch: '',
    gh: '',
    verified: false,
    vip: false,
    isAdmin: false,
    banned: false,
    bannedBy: '',
    bannedAt: 0,
    notice: '',
    roleT: 0,
    chatOn: true,
    stats: null,
    alltime: null
  };

  function isAdminAccount(p) {
    const x = p || state;
    return !!(x.isAdmin || ADMIN_NAMES.has(nk(x.user || '')));
  }

  function isOnline(checkUid, checkUser) {
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) return true;
    const now = Date.now();
    if (checkUid && onlineMap[checkUid] && now - (onlineMap[checkUid].t || 0) < ONLINE_MS) return true;
    const k = checkUser ? nk(checkUser) : '';
    if (k && nameMap[k] && now - (nameMap[k].t || 0) < ONLINE_MS) return true;
    return false;
  }

  function dedupeProfiles(list) {
    const byKey = new Map();
    for (const p of (list || [])) {
      if (!p || !p.user) continue;
      const k = nk(p.user);
      if (!k) continue;
      const prev = byKey.get(k);
      if (!prev) {
        byKey.set(k, Object.assign({}, p));
      } else {
        const merged = Object.assign({}, prev);
        const pNewer = (p.t || 0) >= (prev.t || 0);
        if (pNewer) {
          if (p.disp) merged.disp = p.disp;
          if (p.bio) merged.bio = p.bio;
          if (p.tagline) merged.tagline = p.tagline;
          merged.t = p.t || prev.t || 0;
        } else {
          if (!merged.disp && p.disp) merged.disp = p.disp;
          if (!merged.bio && p.bio) merged.bio = p.bio;
          if (!merged.tagline && p.tagline) merged.tagline = p.tagline;
        }
        // Prefer highest roleT (or union of granted badges)
        if ((p.roleT || 0) > (prev.roleT || 0)) {
          merged.verified = !!p.verified;
          merged.vip = !!p.vip;
          merged.isAdmin = !!p.isAdmin;
          merged.roleT = p.roleT;
        } else if ((p.roleT || 0) === (prev.roleT || 0)) {
          merged.verified = !!(prev.verified || p.verified);
          merged.vip = !!(prev.vip || p.vip);
          merged.isAdmin = !!(prev.isAdmin || p.isAdmin);
        }
        // Prefer canonical uid (matching names/<k>, or current uid, or richer stats)
        const nameOwner = nameMap[k] && nameMap[k].uid;
        if (p.uid === uid || (nameOwner && p.uid === nameOwner && prev.uid !== uid)) {
          merged.uid = p.uid;
        }
        if ((p.stats && (p.stats.games || 0)) > (merged.stats && (merged.stats.games || 0) || 0)) {
          merged.stats = p.stats;
        }
        if (!merged.gh && p.gh) merged.gh = p.gh;
        if (!merged.ch && p.ch) merged.ch = p.ch;
        byKey.set(k, merged);
      }
    }
    return [...byKey.values()];
  }

  function notify() {
    const snap = getState();
    listeners.forEach(fn => { try { fn(snap); } catch (e) { console.error(e); } });
  }

  function getState() {
    return Object.assign({}, state, {
      signedIn: !!state.user,
      admin: !!state.user && !state.banned && isAdminAccount(state),
      online: !!state.user && !state.banned
    });
  }

  function readKV(k) {
    try {
      const v = global.AGOrbNet && global.AGOrbNet.getKV(k);
      if (v) return v;
    } catch (_) {}
    try { return localStorage.getItem(k) || ''; } catch (_) { return ''; }
  }

  function writeKV(k, v) {
    try { localStorage.setItem(k, String(v)); } catch (_) {}
    try { if (global.AGOrbNet) global.AGOrbNet.setKV(k, String(v)); } catch (_) {}
  }

  function applyProfileData(x) {
    if (!x) return;
    if (x.user) state.user = x.user;
    state.disp = x.disp || state.disp || state.user;
    state.bio = x.bio != null ? x.bio : state.bio;
    state.tagline = x.tagline != null ? x.tagline : state.tagline;
    state.uchg = Math.max(state.uchg || 0, +x.uchg || 0);
    if (x.ch) state.ch = x.ch;
    if (x.gh) state.gh = x.gh;
    const rt = x.roleT || 0;
    if (rt >= (state.roleT || 0)) {
      state.verified = !!x.verified;
      state.vip = !!x.vip;
      state.isAdmin = !!x.isAdmin;
      state.roleT = rt;
    }
    if (x.banned !== undefined) {
      state.banned = !!x.banned;
      state.bannedBy = x.banned ? (x.bannedBy || state.bannedBy || '') : '';
      state.bannedAt = x.banned ? (x.bannedAt || state.bannedAt || 0) : 0;
    }
    if (x.chatOn !== undefined) state.chatOn = x.chatOn !== false;
    if (x.stats) state.stats = x.stats;
    if (x.alltime) state.alltime = x.alltime;
  }

  async function isUidBanned(checkUid, pd) {
    if (db && checkUid) {
      try {
        const bs = await db.doc('bans/' + checkUid).get();
        if (bs && bs.exists) {
          const bd = bs.data() || {};
          return bd.active !== false;
        }
      } catch (_) {}
    }
    return !!(pd && pd.banned);
  }

  function forgetDeviceAccount(targetUid, targetUser) {
    try {
      const k = targetUser ? nk(targetUser) : '';
      const list = listDeviceAccounts().filter(a => a && a.uid !== targetUid && (!k || nk(a.user) !== k));
      localStorage.setItem(DEV_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  async function handleAccountDeleted(delUid, delUser) {
    forgetDeviceAccount(delUid || uid, delUser || state.user);
    await signOut({
      skipRemember: true,
      skipPresenceClear: true,
      notice: 'Your account was deleted by an Admin. Create a new account to keep playing!'
    });
  }

  function beatPresence() {
    if (!db || !uid || !state.user || state.banned) return;
    const now = Date.now();
    const k = nk(state.user);
    onlineMap[uid] = { uid, user: state.user, t: now };
    nameMap[k] = { uid, name: state.user, t: now };
    db.doc('online/' + uid).set({ uid, user: state.user, t: now }).catch(() => {});
    db.doc('names/' + k).set({ uid, sid, name: state.user, t: now }).catch(() => {});
  }

  function startPresenceHB() {
    beatPresence();
    if (hbTimer) return;
    hbTimer = setInterval(() => {
      if (!document.hidden && state.user && !state.banned) beatPresence();
    }, 20000);
  }

  function watchProfile() {
    if (!db || !uid) return;
    if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
    if (unsubBan) { try { unsubBan(); } catch (_) {} unsubBan = null; }
    if (unsubDel) { try { unsubDel(); } catch (_) {} unsubDel = null; }
    const watchedUid = uid;
    unsub = db.doc('profiles/' + watchedUid).onSnapshot(s => {
      if (!s.exists) return;
      applyProfileData(s.data());
      notify();
    }, () => {});
    unsubBan = db.doc('bans/' + watchedUid).onSnapshot(s => {
      if (watchedUid !== uid) return;
      const d = s.exists ? (s.data() || {}) : null;
      const isB = !!(d && d.active !== false);
      if (isB) {
        state.banned = true;
        state.bannedBy = d.by || state.bannedBy || '';
        state.bannedAt = d.t || state.bannedAt || 0;
        notify();
      } else if (state.banned) {
        state.banned = false;
        state.bannedBy = '';
        state.bannedAt = 0;
        notify();
      }
    }, () => {});
    unsubDel = db.doc('deleted/' + watchedUid).onSnapshot(s => {
      if (watchedUid !== uid || !state.user) return;
      if (s.exists) {
        const d = s.data() || {};
        const delT = d.t || 0;
        if (!state.uchg || delT >= state.uchg - 1000) {
          handleAccountDeleted(watchedUid, state.user);
        }
      }
    }, () => {});
  }

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      if (!global.AGOrbNet) { state.ready = true; notify(); return getState(); }
      const r = await global.AGOrbNet.init();
      db = r.db;
      uid = r.uid;
      sid = r.uid + '_' + r.tabId;
      state.uid = uid;

      // Watch live presence collections
      try {
        db.collection('online').onSnapshot(snap => {
          snap.docs.forEach(d => { const v = d.data(); if (v && d.id) onlineMap[d.id] = v; });
          notify();
        }, () => {});
        db.collection('names').onSnapshot(snap => {
          snap.docs.forEach(d => { const v = d.data(); if (v && d.id) nameMap[d.id] = v; });
          notify();
        }, () => {});
      } catch (_) {}

      let u = readKV(NKEY);
      let d = readKV(DKEY);
      let c = +readKV(UKEY) || 0;
      let h = readKV(CKEY);
      let wasDeleted = false;

      try {
        let s = await db.doc('profiles/' + uid).get();
        if (!s.exists && u) {
          const ns = await db.doc('names/' + nk(u)).get();
          if (ns.exists && ns.data().uid) {
            const foundUid = ns.data().uid;
            const ps2 = await db.doc('profiles/' + foundUid).get();
            if (ps2.exists) {
              uid = foundUid;
              state.uid = uid;
              global.AGOrbNet.setUid(uid);
              sid = uid + '_' + global.AGOrbNet.getTabId();
              s = ps2;
            }
          }
        }
        // Check if this account was deleted by an Admin
        const ds = await db.doc('deleted/' + uid).get();
        if (ds.exists && u) {
          const delT = (ds.data() && ds.data().t) || 0;
          const profT = s.exists ? ((s.data() && s.data().t) || 0) : 0;
          if (!s.exists || delT >= Math.max(c, profT) - 1000) {
            wasDeleted = true;
          }
        }
        if (wasDeleted) {
          forgetDeviceAccount(uid, u);
          const newUid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
          uid = newUid;
          state.uid = newUid;
          global.AGOrbNet.setUid(newUid);
          sid = newUid + '_' + global.AGOrbNet.getTabId();
          [NKEY, DKEY, UKEY, CKEY].forEach(k => {
            try { localStorage.removeItem(k); } catch (_) {}
            try { if (global.AGOrbNet) global.AGOrbNet.setKV(k, ''); } catch (_) {}
          });
          u = ''; d = ''; c = 0; h = '';
          state.notice = 'Your account was deleted by an Admin. Create a new account to keep playing!';
        } else if (s.exists) {
          applyProfileData(s.data());
          u = state.user || u;
          d = state.disp || d || u;
          c = Math.max(c, state.uchg || 0);
          h = state.ch || h;
        }
        if (!wasDeleted && u) {
          const bs = await db.doc('bans/' + uid).get();
          if (bs.exists) {
            const bd = bs.data() || {};
            if (bd.active !== false) {
              state.banned = true;
              state.bannedBy = bd.by || state.bannedBy || '';
              state.bannedAt = bd.t || state.bannedAt || 0;
            } else {
              state.banned = false;
              state.bannedBy = '';
              state.bannedAt = 0;
            }
          }
        }
      } catch (_) {}

      state.user = u;
      state.disp = d || u;
      state.uchg = c;
      state.ch = h;
      if (u) {
        writeKV(NKEY, u);
        writeKV(DKEY, state.disp);
        writeKV(UKEY, String(state.uchg));
        if (state.ch) writeKV(CKEY, state.ch);
        rememberDeviceAccount();
        if (!state.banned) startPresenceHB();
      }
      watchProfile();
      state.ready = true;
      notify();
      return getState();
    })();
    return initPromise;
  }

  async function saveProfile(extra) {
    await init();
    if (!db || !uid || !state.user) return;
    if (extra) Object.assign(state, extra);
    writeKV(NKEY, state.user);
    writeKV(DKEY, state.disp || state.user);
    writeKV(UKEY, String(state.uchg || 0));
    if (state.ch) writeKV(CKEY, state.ch);

    let existing = {};
    try {
      const cur = await db.doc('profiles/' + uid).get();
      if (cur.exists) {
        existing = cur.data() || {};
        if ((existing.roleT || 0) > (state.roleT || 0)) {
          state.verified = !!existing.verified;
          state.vip = !!existing.vip;
          state.isAdmin = !!existing.isAdmin;
          state.roleT = existing.roleT || 0;
        }
      }
    } catch (_) {}

    const docData = Object.assign({}, existing, {
      uid,
      user: state.user,
      disp: state.disp || state.user,
      uchg: state.uchg || 0,
      ch: state.ch || '',
      gh: state.gh || '',
      bio: state.bio || '',
      tagline: state.tagline || '',
      verified: !!state.verified,
      vip: !!state.vip,
      isAdmin: !!state.isAdmin,
      roleT: state.roleT || 0,
      chatOn: state.chatOn !== false,
      t: Date.now()
    });
    await db.doc('profiles/' + uid).set(docData);
    notify();
  }

  async function findExistingByKey(key) {
    const matches = [];
    let primaryUid = '';
    try {
      const pre = await db.doc('names/' + key).get();
      if (pre.exists && pre.data().uid) primaryUid = pre.data().uid;
    } catch (_) {}
    try {
      const all = await db.collection('profiles').get();
      for (const doc of all.docs) {
        const pd = doc.data();
        if (pd && pd.user && nk(pd.user) === key) {
          matches.push(Object.assign({ uid: doc.id }, pd));
        }
      }
    } catch (_) {}
    if (!matches.length && primaryUid) {
      try {
        const ps = await db.doc('profiles/' + primaryUid).get();
        if (ps.exists) matches.push(Object.assign({ uid: primaryUid }, ps.data()));
      } catch (_) {}
    }
    if (!matches.length) return null;
    // Choose canonical doc (prefer primaryUid, or highest roleT, or latest t)
    matches.sort((a, b) => {
      if (a.uid === primaryUid) return -1;
      if (b.uid === primaryUid) return 1;
      return ((b.roleT || 0) - (a.roleT || 0)) || ((b.t || 0) - (a.t || 0));
    });
    return { primary: matches[0], duplicates: matches.slice(1) };
  }

  async function signInOrCreate(rawName, rawCode) {
    await init();
    state.notice = '';
    const sn = safeName(rawName, 20);
    if (sn.err) return sn.err;
    const name = sn.name;
    const key = nk(name);
    if (key.length < 2) return 'Pick a username with at least 2 letters or numbers.';
    const code = String(rawCode || '').trim();
    const chg = !!state.user && nk(state.user) !== key;
    if (state.user && state.banned) return 'This account has been banned by an Admin.';

    // 1. Check if an account with this username already exists (from names/ OR profiles/)
    const found = await findExistingByKey(key);
    if (found && (!state.user || found.primary.uid !== uid)) {
      const pd = found.primary;
      if (!/^[0-9]{1,8}$/.test(code)) return 'That username already exists. Enter its 1–8 digit secret code to sign in.';
      const ghTry = await hashCodeG(code);
      const chTry = await hashCode(pd.uid, code);
      const codeOk = (pd.gh && pd.gh === ghTry) || (pd.ch && pd.ch === chTry);
      if (!codeOk) return 'Wrong secret code for that account.';
      if (await isUidBanned(pd.uid, pd)) return 'This account has been banned by an Admin.';

      // Multi-device sign-in: adopt the EXACT SAME canonical uid (no duplicate account!)
      uid = pd.uid;
      state.uid = uid;
      global.AGOrbNet.setUid(uid);
      sid = uid + '_' + global.AGOrbNet.getTabId();
      state.user = pd.user || name;
      state.disp = pd.disp || state.user;
      state.bio = pd.bio || '';
      state.tagline = pd.tagline || '';
      state.uchg = +pd.uchg || 0;
      state.ch = pd.ch || chTry;
      state.gh = pd.gh || ghTry;
      state.verified = !!pd.verified;
      state.vip = !!pd.vip;
      state.isAdmin = !!pd.isAdmin;
      state.banned = false;
      state.bannedBy = '';
      state.bannedAt = 0;
      state.roleT = pd.roleT || 0;
      state.chatOn = pd.chatOn !== false;
      state.stats = pd.stats || null;
      state.alltime = pd.alltime || null;

      // Merge & clean up any legacy duplicate profiles for this username
      for (const dup of found.duplicates) {
        if ((dup.roleT || 0) > state.roleT) {
          state.verified = !!dup.verified; state.vip = !!dup.vip; state.isAdmin = !!dup.isAdmin; state.roleT = dup.roleT;
        }
        if (!state.bio && dup.bio) state.bio = dup.bio;
        if (dup.uid && dup.uid !== uid) {
          try { await db.doc('profiles/' + dup.uid).delete(); } catch (_) {}
        }
      }

      await db.doc('names/' + key).set({ uid, sid, name: state.user, t: Date.now() });
      await db.doc('codes/' + state.gh).set({ uid, t: Date.now() });
      await saveProfile();
      rememberDeviceAccount();
      startPresenceHB();
      try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
      watchProfile();
      return '';
    }

    // 2. Create brand-new account (deterministic canonical UID so two devices never create duplicates!) OR rename current account
    if (!state.user) {
      const canonUid = 'acc_' + key;
      uid = canonUid;
      state.uid = uid;
      global.AGOrbNet.setUid(uid);
      sid = uid + '_' + global.AGOrbNet.getTabId();
      try { await db.doc('deleted/' + uid).delete(); } catch (_) {}
    }

    let ph = '';
    if (chg || !state.user || !state.ch) {
      if (!/^[0-9]{1,8}$/.test(code)) return 'Secret code must be 1 to 8 digits.';
      ph = await hashCode(uid, code);
      if (state.user && state.ch && ph !== state.ch) return 'Wrong secret code.';
      if (!state.user || !state.ch) {
        const gh = await hashCodeG(code);
        try {
          const cref = db.doc('codes/' + gh);
          const cs = await cref.get();
          if (cs.exists && cs.data().uid !== uid) return 'That secret code is already used by another account. Pick a different code.';
          await cref.set({ uid, t: Date.now() });
          state.gh = gh;
        } catch (_) {
          return 'Could not reach the sync layer. Try again.';
        }
      }
    }

    if (chg && !isAdminAccount(state)) {
      const left = Math.max(0, (state.uchg || 0) + UCD - Date.now());
      if (left > 0) {
        const mins = Math.ceil(left / 60000);
        const hrs = Math.floor(mins / 60), rem = mins % 60;
        return 'You can change your username again in ' + (hrs ? hrs + 'h ' + rem + 'm' : rem + 'm') + '.';
      }
    }

    const oldUser = state.user;
    if (chg && isAdminAccount(state)) state.isAdmin = true;
    if (!oldUser || chg) state.uchg = Date.now();
    if (ph && !state.ch) state.ch = ph;
    state.user = name;
    state.banned = false;
    state.bannedBy = '';
    state.bannedAt = 0;
    if (!state.disp || state.disp === oldUser) state.disp = name;

    await db.doc('names/' + key).set({ uid, sid, name, t: Date.now() });
    await saveProfile();
    rememberDeviceAccount();
    startPresenceHB();
    try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
    if (chg && oldUser) {
      try { await db.doc('names/' + nk(oldUser)).delete(); } catch (_) {}
    }
    watchProfile();
    return '';
  }

  const DEV_KEY = 'ug_device_accounts_v1';
  function listDeviceAccounts() {
    try {
      const arr = JSON.parse(localStorage.getItem(DEV_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function rememberDeviceAccount() {
    if (!state.user || !uid) return;
    try {
      const list = listDeviceAccounts().filter(a => a && a.uid !== uid && nk(a.user) !== nk(state.user));
      list.unshift({
        uid,
        user: state.user,
        disp: state.disp || state.user,
        verified: !!state.verified,
        vip: !!state.vip,
        admin: isAdminAccount(state),
        t: Date.now()
      });
      localStorage.setItem(DEV_KEY, JSON.stringify(list.slice(0, 12)));
    } catch (_) {}
  }

  function scopedKey(baseKey, forUid) {
    let id = forUid || uid || state.uid || '';
    if (!id) {
      try { id = (global.AGOrbNet && global.AGOrbNet.getUid && global.AGOrbNet.getUid()) || localStorage.getItem('ag_orb_uid_v1') || ''; } catch (_) {}
    }
    if (!id) return baseKey;
    const sk = baseKey + '__' + id;
    try {
      if (localStorage.getItem(sk) === null) {
        const legacy = localStorage.getItem(baseKey);
        const ownerKey = baseKey + '__owner';
        const owner = localStorage.getItem(ownerKey);
        if (legacy !== null && (!owner || owner === id)) {
          localStorage.setItem(ownerKey, id);
          localStorage.setItem(sk, legacy);
        }
      }
    } catch (_) {}
    return sk;
  }

  async function updateProfileFields({ disp, bio, tagline, chatOn }) {
    await init();
    if (!state.user) return 'Sign in first.';
    if (state.banned) return 'This account has been banned by an Admin.';
    if (disp !== undefined) {
      const sn = safeName(disp, 20);
      if (sn.err) return sn.err;
      state.disp = sn.name;
    }
    if (bio !== undefined) {
      const b = String(bio || '').trim();
      if (b.length > 400) return 'Keep your bio under 400 characters.';
      if (b && isBad(b)) return 'That bio is not allowed.';
      state.bio = b;
    }
    if (tagline !== undefined) {
      const tg = String(tagline || '').trim().slice(0, 60);
      if (tg && isBad(tg)) return 'That status is not allowed.';
      state.tagline = tg;
    }
    if (chatOn !== undefined) state.chatOn = !!chatOn;
    await saveProfile();
    rememberDeviceAccount();
    return '';
  }

  async function signOut(opts) {
    opts = opts || {};
    await init();
    if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
    if (unsubBan) { try { unsubBan(); } catch (_) {} unsubBan = null; }
    if (unsubDel) { try { unsubDel(); } catch (_) {} unsubDel = null; }
    if (state.user && !opts.skipRemember) rememberDeviceAccount();
    if (db && state.user && !opts.skipPresenceClear) {
      try { await db.doc('online/' + uid).set({ uid, user: state.user, t: 0 }); } catch (_) {}
      try { await db.doc('names/' + nk(state.user)).set({ uid, sid: '', name: state.user, t: 0 }); } catch (_) {}
      delete onlineMap[uid];
      delete nameMap[nk(state.user)];
    }
    const newUid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    uid = newUid;
    if (global.AGOrbNet) {
      global.AGOrbNet.setUid(newUid);
      sid = newUid + '_' + global.AGOrbNet.getTabId();
    }
    [NKEY, DKEY, UKEY, CKEY].forEach(k => {
      try { localStorage.removeItem(k); } catch (_) {}
      try { if (global.AGOrbNet) global.AGOrbNet.setKV(k, ''); } catch (_) {}
    });
    try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
    Object.assign(state, {
      uid: newUid, user: '', disp: '', bio: '', tagline: '',
      uchg: 0, ch: '', gh: '', verified: false, vip: false, isAdmin: false,
      banned: false, bannedBy: '', bannedAt: 0, notice: opts.notice || '',
      roleT: 0, chatOn: true, stats: null, alltime: null
    });
    notify();
  }

  function clearNotice() {
    if (state.notice) {
      state.notice = '';
      notify();
    }
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // ---- Live-only Global Announcements across all of UltimateGames ----
  const PAGE_JOIN_TIME = Date.now();
  const GM_KEY = 'ug_gmseen_v1';
  let ugGmSeen = 0;
  try { ugGmSeen = Math.max(+localStorage.getItem(GM_KEY) || 0, +localStorage.getItem('orbwars_gmseen') || 0); } catch (_) {}
  let ugGmUn = null;
  let ugGmInit = false;
  let ugGmTimer = null;

  function ensureGlobalBanner() {
    if (document.getElementById('ug-gmsg')) return document.getElementById('ug-gmsg');
    if (!document.getElementById('ug-gmsg-css')) {
      const st = document.createElement('style');
      st.id = 'ug-gmsg-css';
      st.textContent = `
        @keyframes ugGmIn {
          0% { opacity: 0; transform: translate(-50%, -18px) scale(0.96); }
          100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        #ug-gmsg{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 16px);left:50%;
          transform:translateX(-50%);z-index:2147483646;
          max-width:min(580px,92vw);min-width:min(280px,84vw);
          padding:12px 20px 14px;border-radius:18px;
          background:linear-gradient(135deg, rgba(8,14,30,.96), rgba(14,22,46,.95));
          border:1.5px solid rgba(56,189,248,.75);
          backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
          font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          text-align:center;
          box-shadow:0 12px 42px rgba(0,0,0,.65), 0 0 28px rgba(56,189,248,.32), inset 0 1px 0 rgba(255,255,255,.14);
          display:none;pointer-events:none;word-break:break-word;
          transition:opacity .45s ease, transform .45s ease;
        }
        #ug-gmsg.show{display:block;opacity:1;animation:ugGmIn .36s cubic-bezier(.22,1,.36,1) both}
        #ug-gmsg.fade{opacity:0;transform:translate(-50%,-10px) scale(.98)}
        #ug-gmsg .ug-gm-tag{
          font-size:10px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;
          color:#7dd3fc;opacity:.85;margin-bottom:5px;
        }
        #ug-gmsg .ug-gm-line{font-size:15.5px;line-height:1.42}
        #ug-gmsg .ug-gm-who{
          color:#38bdf8;font-weight:800;
          text-shadow:0 0 12px rgba(56,189,248,.48);
          margin-right:6px;
        }
        #ug-gmsg .ug-gm-txt{color:#ffffff;font-weight:600}
        #ug-gmsg .ug-b-wrap{display:inline-flex;align-items:center;gap:3px;vertical-align:middle;margin-right:5px}
        #ug-gmsg .ug-b-ic{display:inline-flex;width:16px;height:16px}
        #ug-gmsg .ug-b-ic svg{width:100%;height:100%;display:block}
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    const el = document.createElement('div');
    el.id = 'ug-gmsg';
    el.setAttribute('role', 'status');
    (document.body || document.documentElement).appendChild(el);
    return el;
  }

  function playWorldBroadcastSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;

      // Synthetic stereo hall/world impulse response (2.4s smooth decay)
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 2.4);
      const ir = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const decay = Math.pow(1 - i / len, 2.8);
          data[i] = (Math.random() * 2 - 1) * decay;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(1400, now);

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.24, now);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.42, now);

      lpf.connect(dryGain);
      lpf.connect(conv);
      conv.connect(wetGain);
      dryGain.connect(ctx.destination);
      wetGain.connect(ctx.destination);

      const tone = (freq, start, dur, amp, type) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(amp, start + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        osc.connect(g);
        g.connect(lpf);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      };

      // Deep resonant two-note world-wide chime (D3/D4 -> G3/G4)
      tone(146.83, now, 1.05, 0.34, 'sine');
      tone(293.66, now, 0.95, 0.42, 'triangle');
      tone(440.00, now + 0.02, 0.75, 0.14, 'sine');

      tone(196.00, now + 0.24, 1.35, 0.36, 'sine');
      tone(392.00, now + 0.24, 1.25, 0.45, 'triangle');
      tone(587.33, now + 0.26, 1.00, 0.15, 'sine');

      setTimeout(() => { try { ctx.close(); } catch (_) {} }, 3800);
    } catch (_) {}
  }

  function showGlobalBanner(d) {
    if (!d || !d.text) return;
    const el = ensureGlobalBanner();
    el.classList.remove('fade', 'show');
    el.innerHTML =
      '<div class="ug-gm-tag">Global Announcement</div>' +
      '<div class="ug-gm-line">' +
        '<span class="ug-gm-who">' + badgeHtml(d.ver, d.vip, d.adm) + esc(d.by || 'Admin') + ':</span>' +
        '<span class="ug-gm-txt">' + esc(d.text) + '</span>' +
      '</div>';
    void el.offsetWidth;
    el.classList.add('show');
    playWorldBroadcastSound();
    clearTimeout(ugGmTimer);
    ugGmTimer = setTimeout(() => {
      el.classList.add('fade');
      setTimeout(() => { el.classList.remove('show', 'fade'); }, 460);
    }, 6500);
  }

  function watchGlobalAnnounce() {
    // Orb Wars renders its own #gmsg banner; avoid double-rendering there
    if (!db || ugGmUn || document.getElementById('gmsg')) return;
    ugGmInit = false;
    ugGmUn = db.doc('global/announce').onSnapshot(s => {
      const first = !ugGmInit;
      ugGmInit = true;
      if (!s.exists) return;
      const d = s.data();
      if (!d || !d.t || !d.text) return;
      // Never show old announcements that were already sent before this user joined!
      if (first) {
        if (d.t > ugGmSeen) {
          ugGmSeen = d.t;
          try { localStorage.setItem(GM_KEY, String(ugGmSeen)); localStorage.setItem('orbwars_gmseen', String(ugGmSeen)); } catch (_) {}
        }
        return;
      }
      if (d.t <= ugGmSeen) return;
      if (d.t < PAGE_JOIN_TIME - 5000 || Date.now() - d.t > 30000) {
        ugGmSeen = d.t;
        try { localStorage.setItem(GM_KEY, String(ugGmSeen)); localStorage.setItem('orbwars_gmseen', String(ugGmSeen)); } catch (_) {}
        return;
      }
      ugGmSeen = d.t;
      try { localStorage.setItem(GM_KEY, String(ugGmSeen)); localStorage.setItem('orbwars_gmseen', String(ugGmSeen)); } catch (_) {}
      showGlobalBanner(d);
    }, () => {});
  }

  // ---- Global Game Play Counts & Trending Stats (hour / day / week) ----
  const FILE_TO_GAME = {
    'orb-wars.html': 'orb-wars',
    'hotel-50.html': 'hotel-50',
    'portal-defenders-td.html': 'portal-defenders-td',
    'shape-siege.html': 'shape-siege',
    'grid-runner.html': 'grid-runner',
    'cubeworld.html': 'cubeworld',
    'chance-lab.html': 'chance-lab',
    'blockforge.html': 'blockforge',
    'chat.html': 'chat'
  };
  let playEvents = [];
  let playsWatched = false;
  const playListeners = new Set();

  function computePlayStats() {
    const now = Date.now();
    const HR = 3600000, DAY = 86400000, WK = 604800000;
    const stats = Object.create(null);
    for (const ev of playEvents) {
      if (!ev || !ev.g) continue;
      const g = ev.g;
      if (!stats[g]) stats[g] = { total: 0, hour: 0, day: 0, week: 0 };
      stats[g].total++;
      const age = now - (ev.t || 0);
      if (age >= -60000 && age <= HR) stats[g].hour++;
      if (age >= -60000 && age <= DAY) stats[g].day++;
      if (age >= -60000 && age <= WK) stats[g].week++;
    }
    return stats;
  }

  function notifyPlays() {
    const s = computePlayStats();
    playListeners.forEach(fn => { try { fn(s); } catch (_) {} });
  }

  function watchPlays() {
    if (!db || playsWatched) return;
    playsWatched = true;
    try {
      db.collection('play_events').onSnapshot(snap => {
        playEvents = snap.docs.map(d => d.data()).filter(x => x && x.g && x.t);
        notifyPlays();
      }, () => {});
    } catch (_) {}
  }

  async function recordPlay(gameId) {
    if (!gameId) return;
    await init();
    if (!db) return;
    const now = Date.now();
    const id = 'pe_' + gameId + '_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    try {
      await db.doc('play_events/' + id).set({ g: gameId, t: now, u: uid || '' });
    } catch (_) {}
  }

  function onPlaysChange(fn) {
    playListeners.add(fn);
    if (db) { watchPlays(); try { fn(computePlayStats()); } catch (_) {} }
    else init().then(() => { watchPlays(); try { fn(computePlayStats()); } catch (_) {} });
    return () => playListeners.delete(fn);
  }

  // Hook global announcements + auto play tracking right after init()
  const _origInit = init;
  init = function () {
    return _origInit().then(res => {
      watchGlobalAnnounce();
      watchPlays();
      try {
        const base = (window.location.pathname || '').split('/').pop().toLowerCase();
        const gid = FILE_TO_GAME[base];
        if (gid && !window._ugPlayRecorded) {
          window._ugPlayRecorded = true;
          recordPlay(gid);
        }
      } catch (_) {}
      return res;
    });
  };

  if (typeof document !== 'undefined') {
    const boot = () => { setTimeout(() => { init().catch(() => {}); }, 80); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  global.UGAccount = {
    init,
    getState,
    isAdminAccount,
    isBanned: () => !!state.banned,
    clearNotice,
    isOnline,
    onlineDotHtml,
    dedupeProfiles,
    signInOrCreate,
    updateProfileFields,
    signOut,
    onChange,
    recordPlay,
    getPlayStats: computePlayStats,
    onPlaysChange,
    showGlobalBanner,
    playWorldBroadcastSound,
    scopedKey,
    listDeviceAccounts,
    rememberDeviceAccount,
    badgeHtml,
    esc,
    nk,
    safeName,
    isBad,
    ADMIN_NAMES,
    ONLINE_MS,
    getDb: () => db
  };
})(window);
