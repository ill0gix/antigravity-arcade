/* UltimateGames Shared Account Layer (100% compatible with Orb Wars AGOrbNet profiles) */
(function (global) {
  'use strict';

  const NKEY = 'orbwars_user';
  const DKEY = 'orbwars_disp';
  const UKEY = 'orbwars_uchg';
  const CKEY = 'orbwars_ch';
  const UCD = 18000000;
  const ADMIN_NAMES = new Set(['ultimategamesyt', 'ultimategamesyt2']);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const BAD_RE = /\b(fuck|shit|bitch|cunt|nigg|fagg|retard|slut|whore|porn|cock|dick|pussy|asshole|kys)\b/i;
  function isBad(s) {
    const raw = String(s || '');
    const flat = raw.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, '');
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

  let db = null;
  let uid = '';
  let sid = '';
  let initPromise = null;
  let unsub = null;
  const listeners = new Set();

  const state = {
    ready: false,
    uid: '',
    user: '',
    disp: '',
    bio: '',
    tagline: '',
    avatarColor: '#00e5ff',
    uchg: 0,
    ch: '',
    gh: '',
    verified: false,
    vip: false,
    isAdmin: false,
    roleT: 0,
    chatOn: true,
    stats: null,
    alltime: null
  };

  function isAdminAccount(p) {
    const x = p || state;
    return !!(x.isAdmin || ADMIN_NAMES.has(nk(x.user || '')));
  }

  function notify() {
    const snap = getState();
    listeners.forEach(fn => { try { fn(snap); } catch (e) { console.error(e); } });
  }

  function getState() {
    return Object.assign({}, state, {
      signedIn: !!state.user,
      admin: !!state.user && isAdminAccount(state)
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
    state.avatarColor = x.avatarColor || state.avatarColor || '#00e5ff';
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
    if (x.chatOn !== undefined) state.chatOn = x.chatOn !== false;
    if (x.stats) state.stats = x.stats;
    if (x.alltime) state.alltime = x.alltime;
  }

  function watchProfile() {
    if (!db || !uid) return;
    if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
    unsub = db.doc('profiles/' + uid).onSnapshot(s => {
      if (!s.exists) return;
      applyProfileData(s.data());
      notify();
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

      let u = readKV(NKEY);
      let d = readKV(DKEY);
      let c = +readKV(UKEY) || 0;
      let h = readKV(CKEY);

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
        if (s.exists) {
          applyProfileData(s.data());
          u = state.user || u;
          d = state.disp || d || u;
          c = Math.max(c, state.uchg || 0);
          h = state.ch || h;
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
      avatarColor: state.avatarColor || '#00e5ff',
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

  async function signInOrCreate(rawName, rawCode) {
    await init();
    const sn = safeName(rawName, 20);
    if (sn.err) return sn.err;
    const name = sn.name;
    const key = nk(name);
    if (key.length < 2) return 'Pick a username with at least 2 letters or numbers.';
    const code = String(rawCode || '').trim();
    const chg = !!state.user && nk(state.user) !== key;

    let existingName = null;
    try {
      const pre = await db.doc('names/' + key).get();
      if (pre.exists) {
        existingName = pre.data();
        if ((existingName.uid !== uid || (existingName.sid && existingName.sid !== sid)) && Date.now() - (existingName.t || 0) < 75000) {
          return 'This account is currently active on another device.';
        }
      }
    } catch (_) {}

    // Sign into existing saved account
    if (existingName && existingName.uid && existingName.uid !== uid) {
      if (!/^[0-9]{1,8}$/.test(code)) return 'That username belongs to a saved account. Enter its 1–8 digit code to sign in.';
      const ghTry = await hashCodeG(code);
      try {
        const pSnap = await db.doc('profiles/' + existingName.uid).get();
        if (pSnap.exists) {
          const pd = pSnap.data();
          if (pd.gh && pd.gh === ghTry) {
            uid = existingName.uid;
            state.uid = uid;
            global.AGOrbNet.setUid(uid);
            sid = uid + '_' + global.AGOrbNet.getTabId();
            state.user = pd.user || name;
            state.disp = pd.disp || state.user;
            state.bio = pd.bio || '';
            state.tagline = pd.tagline || '';
            state.avatarColor = pd.avatarColor || '#00e5ff';
            state.uchg = +pd.uchg || 0;
            state.ch = pd.ch || await hashCode(uid, code);
            state.gh = pd.gh;
            state.verified = !!pd.verified;
            state.vip = !!pd.vip;
            state.isAdmin = !!pd.isAdmin;
            state.roleT = pd.roleT || 0;
            state.chatOn = pd.chatOn !== false;
            state.stats = pd.stats || null;
            state.alltime = pd.alltime || null;
            await db.doc('names/' + key).set({ uid, sid, name: state.user, t: Date.now() });
            await saveProfile();
            rememberDeviceAccount();
            try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
            watchProfile();
            return '';
          }
          return 'Wrong secret code for that account.';
        }
      } catch (_) {}
    }

    // Create new account or rename existing signed-in account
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
          if (cs.exists && cs.data().uid !== uid) return 'That code is already used by another account. Pick a different code.';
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
    if (!state.disp || state.disp === oldUser) state.disp = name;

    await db.doc('names/' + key).set({ uid, sid, name, t: Date.now() });
    await saveProfile();
    rememberDeviceAccount();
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
        avatarColor: state.avatarColor || '#00e5ff',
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

  async function updateProfileFields({ disp, bio, tagline, avatarColor, chatOn }) {
    await init();
    if (!state.user) return 'Sign in first.';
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
    if (avatarColor !== undefined) state.avatarColor = avatarColor;
    if (chatOn !== undefined) state.chatOn = !!chatOn;
    await saveProfile();
    rememberDeviceAccount();
    return '';
  }

  async function signOut() {
    await init();
    if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
    if (state.user) rememberDeviceAccount();
    // Release active heartbeat timestamp so user can sign back in immediately
    if (db && state.user) {
      try { await db.doc('names/' + nk(state.user)).set({ uid, sid: '', name: state.user, t: 0 }); } catch (_) {}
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
      uid: newUid, user: '', disp: '', bio: '', tagline: '', avatarColor: '#00e5ff',
      uchg: 0, ch: '', gh: '', verified: false, vip: false, isAdmin: false, roleT: 0,
      chatOn: true, stats: null, alltime: null
    });
    notify();
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  global.UGAccount = {
    init,
    getState,
    isAdminAccount,
    signInOrCreate,
    updateProfileFields,
    signOut,
    onChange,
    scopedKey,
    listDeviceAccounts,
    rememberDeviceAccount,
    badgeHtml,
    esc,
    nk,
    safeName,
    isBad,
    ADMIN_NAMES,
    getDb: () => db
  };
})(window);
