/* UltimateGames Shared Account Layer (100% compatible with Orb Wars AGOrbNet profiles) */
(function (global) {
  'use strict';

  const NKEY = 'orbwars_user';
  const DKEY = 'orbwars_disp';
  const UKEY = 'orbwars_uchg';
  const CKEY = 'orbwars_ch';
  const UCD = 18000000;
  const ONLINE_MS = 90000;
  const ADMIN_NAMES = new Set(['ultimategames', 'ultimategames2']);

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
    if (adm) items.push('<span class="ug-b-ic" title="Admin"><svg width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e53935"/><path fill="#fff" d="M10.65 5.4h2.7L17.6 18h-2.55l-.85-2.75H9.8L8.95 18H6.4l4.25-12.6zm-.15 7.65h3L12 8.2l-1.5 4.85z"/></svg></span>');
    if (vip) items.push('<span class="ug-b-ic" title="VIP" style="filter:drop-shadow(0 0 3px rgba(255,212,0,.55))"><svg width="15" height="15" viewBox="0 0 24 24"><polygon points="12,1.2 22.8,12 12,22.8 1.2,12" fill="#f5b800" stroke="#ffe885" stroke-width="1.4"/><polygon points="12,5.4 18.6,12 12,18.6 5.4,12" fill="#fff2a8" opacity=".45"/></svg></span>');
    if (v) items.push('<span class="ug-b-ic" title="Verified"><svg width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2d95ff"/><path fill="#fff" d="M9.5 16.5 5 12l1.45-1.45L9.5 13.6 17.55 5.55 19 7z"/></svg></span>');
    return items.length ? '<span class="ug-b-wrap">' + items.join('') + '</span>' : '';
  }

  function onlineDotHtml(isOn) {
    return isOn ? '<span class="ug-on-dot" title="Online"></span>' : '';
  }

  function isSafeAvatar(url) {
    return typeof url === 'string' && /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(url) && url.length <= 45000;
  }

  function avatarHtml(avatarUrl, name, size, extraClass) {
    const sz = Math.max(16, (+size || 28) | 0);
    const cls = extraClass ? ' ' + esc(extraClass) : '';
    const initL = (String(name || '?').trim()[0] || '?').toUpperCase();
    if (isSafeAvatar(avatarUrl)) {
      return `<img class="ug-av-img${cls}" src="${avatarUrl}" alt="${esc(name || 'Avatar')}" style="width:${sz}px;height:${sz}px;border-radius:50%;object-fit:cover;display:inline-block;vertical-align:middle;flex-shrink:0;border:1.5px solid rgba(255,255,255,.22)">`;
    }
    const fs = Math.max(10, Math.round(sz * 0.46));
    return `<span class="ug-av-fb${cls}" style="width:${sz}px;height:${sz}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;background:linear-gradient(135deg,#00e5ff,#8b5cf6);color:#040814;font-weight:900;font-size:${fs}px;line-height:1">${esc(initL)}</span>`;
  }

  const AVATAR_PRESETS = [
    ['🎮', '#00e5ff', '#3b82f6'],
    ['⚡', '#facc15', '#f97316'],
    ['🔥', '#ef4444', '#f59e0b'],
    ['👾', '#a855f7', '#ec4899'],
    ['🐉', '#22c55e', '#06b6d4'],
    ['👑', '#fbbf24', '#d97706'],
    ['💎', '#38e8ff', '#39ff14'],
    ['🦊', '#fb923c', '#dc2626'],
    ['👽', '#4ade80', '#16a34a'],
    ['🤖', '#60a5fa', '#6366f1'],
    ['🚀', '#38bdf8', '#8b5cf6'],
    ['💀', '#94a3b8', '#334155']
  ];

  function makePresetAvatar(emoji, c1, c2) {
    try {
      const cv = document.createElement('canvas');
      cv.width = 128; cv.height = 128;
      const ctx = cv.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, c1 || '#00e5ff');
      g.addColorStop(1, c2 || '#8b5cf6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '66px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.fillText(emoji || '🎮', 64, 68);
      return cv.toDataURL('image/jpeg', 0.85);
    } catch (_) { return ''; }
  }

  function renderBitmapToAvatar(src, w, h) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b1224';
    ctx.fillRect(0, 0, 128, 128);
    const side = Math.min(w, h) || 1;
    const sx = (w - side) / 2;
    const sy = (h - side) / 2;
    ctx.drawImage(src, sx, sy, side, side, 0, 0, 128, 128);
    let url = cv.toDataURL('image/jpeg', 0.82);
    if (url.length > 22000) url = cv.toDataURL('image/jpeg', 0.65);
    if (url.length > 32000) url = cv.toDataURL('image/jpeg', 0.48);
    return url;
  }

  async function processAvatarFile(file) {
    if (!file) throw new Error('No file selected.');
    if (file.size && file.size > 25 * 1024 * 1024) throw new Error('File is too large (max 25 MB).');

    // Method 1: createImageBitmap (fast + auto-handles mobile EXIF camera rotation)
    if (typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(file);
        try {
          const out = renderBitmapToAvatar(bmp, bmp.width, bmp.height);
          if (isSafeAvatar(out)) return out;
        } finally {
          if (bmp.close) try { bmp.close(); } catch (_) {}
        }
      } catch (_) {}
    }

    // Method 2: Object URL -> <img> (works for SVG, GIF, WebP, BMP, PNG, JPG, mobile photos)
    const loadImg = (srcUrl) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = srcUrl;
    });

    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      const objUrl = URL.createObjectURL(file);
      try {
        const img = await loadImg(objUrl);
        const w = img.naturalWidth || img.width || 128;
        const h = img.naturalHeight || img.height || 128;
        const out = renderBitmapToAvatar(img, w, h);
        if (isSafeAvatar(out)) return out;
      } catch (_) {
      } finally {
        try { URL.revokeObjectURL(objUrl); } catch (_) {}
      }
    }

    // Method 3: FileReader DataURL fallback (older mobile WebViews / strict file managers)
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('Could not read file.'));
      fr.readAsDataURL(file);
    });
    const img = await loadImg(dataUrl);
    const w = img.naturalWidth || img.width || 128;
    const h = img.naturalHeight || img.height || 128;
    const out = renderBitmapToAvatar(img, w, h);
    if (!isSafeAvatar(out)) throw new Error('Unsupported image file.');
    return out;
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
  const avatarMap = Object.create(null);
  const listeners = new Set();

  function getAvatar(checkUid, checkUser) {
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) {
      if (isSafeAvatar(state.avatar)) return state.avatar;
    }
    if (checkUid && isSafeAvatar(avatarMap[checkUid])) return avatarMap[checkUid];
    const k = checkUser ? nk(checkUser) : '';
    if (k && isSafeAvatar(avatarMap['u:' + k])) return avatarMap['u:' + k];
    return '';
  }

  const state = {
    ready: false,
    uid: '',
    user: '',
    disp: '',
    avatar: '',
    bio: '',
    tagline: '',
    totalPlayMs: 0,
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

  const PAGE_TO_ACTIVITY = {
    '': 'UltimateGames Hub',
    'index.html': 'UltimateGames Hub',
    'orb-wars.html': 'Orb Wars',
    'hotel-50.html': 'Hotel 50',
    'grid-runner.html': 'Grid Runner',
    'beatbash.html': 'BeatBash',
    'chance-lab.html': 'Chance Lab',
    'blockforge.html': 'BlockForge',
    'cubeworld.html': 'CubeWorld',
    'portal-defenders-td.html': 'Portal Defenders TD',
    'shape-siege.html': 'Shape Siege',
    'chat.html': 'UltimateChat',
    'admin.html': 'Admin Panel',
    'studio.html': 'Creator Studio',
    'play-user-game.html': 'Playing User Game'
  };

  function getCurrentActivity() {
    try {
      const base = (window.location.pathname || '').split('/').pop().toLowerCase();
      return PAGE_TO_ACTIVITY[base] || 'UltimateGames';
    } catch (_) { return 'UltimateGames'; }
  }

  const MAX_ACTIVE_STEP_MS = 10000;
  function isPageActive() {
    if (typeof document === 'undefined') return true;
    return document.visibilityState === 'visible' && !document.hidden;
  }

  function getSessionInfo(forUid, opts) {
    const id = forUid || uid || state.uid || 'guest';
    const sk = 'ug_sess_v2__' + id;
    const now = Date.now();
    const curSavedTotal = Math.max(state.totalPlayMs || 0, readLocalTotalPlayMs(id));
    let activeMs = 0;
    let lastTick = 0;
    let baseTotal = -1;
    let loaded = false;
    const readRec = (storage) => {
      try {
        const raw = storage.getItem(sk);
        if (!raw) return null;
        const o = JSON.parse(raw);
        if (o && typeof o.activeMs === 'number' && o.activeMs >= 0) return o;
      } catch (_) {}
      return null;
    };
    const sObj = (typeof sessionStorage !== 'undefined') ? readRec(sessionStorage) : null;
    if (sObj) {
      activeMs = sObj.activeMs;
      lastTick = sObj.lastTick || now;
      if (typeof sObj.baseTotal === 'number' && sObj.baseTotal >= 0) baseTotal = sObj.baseTotal;
      loaded = true;
    } else {
      const lObj = (typeof localStorage !== 'undefined') ? readRec(localStorage) : null;
      // Preserve session across immediate page reloads/navigation (<= 20s gap), never across closed/sleeping device!
      if (lObj && (now - (lObj.lastSeen || lObj.lastTick || 0)) <= 20000) {
        activeMs = lObj.activeMs;
        lastTick = now; // Do NOT add the reload gap itself
        if (typeof lObj.baseTotal === 'number' && lObj.baseTotal >= 0) baseTotal = lObj.baseTotal;
        loaded = true;
      }
    }
    if (!loaded) {
      activeMs = 0;
      lastTick = now;
      baseTotal = curSavedTotal;
    } else if (baseTotal < 0) {
      baseTotal = Math.max(0, curSavedTotal - activeMs);
    }

    const skipAccum = opts && opts.resetTickOnly;
    if (!skipAccum && isPageActive() && lastTick > 0) {
      const dt = now - lastTick;
      // Only count time while page is actually open & visible; discard any sleep/lock/background gap > 10s
      if (dt > 0 && dt <= MAX_ACTIVE_STEP_MS) {
        activeMs += dt;
      }
    }
    lastTick = now;
    const rec = JSON.stringify({ activeMs, lastTick, baseTotal, lastSeen: now });
    try { sessionStorage.setItem(sk, rec); } catch (_) {}
    try { localStorage.setItem(sk, rec); } catch (_) {}
    return { activeMs, baseTotal, start: now - activeMs };
  }

  function getSessionStart(forUid) {
    return getSessionInfo(forUid).start;
  }

  function readLocalTotalPlayMs(forUid) {
    try {
      const v = +localStorage.getItem('ug_totplay_v1__' + (forUid || uid || '')) || 0;
      return v > 0 ? v : 0;
    } catch (_) { return 0; }
  }
  function writeLocalTotalPlayMs(forUid, ms) {
    try { localStorage.setItem('ug_totplay_v1__' + (forUid || uid || ''), String(Math.max(0, Math.round(ms || 0)))); } catch (_) {}
  }

  function freshTime(rec) {
    if (!rec) return 0;
    if (rec.t === 0) return 0;
    return (typeof rec._rxAt === 'number' && rec._rxAt > 0) ? rec._rxAt : (rec.t || 0);
  }

  function getPresence(checkUid, checkUser, profileObj) {
    const now = Date.now();
    const profMs = (profileObj && +profileObj.totalPlayMs) || 0;
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) {
      const si = getSessionInfo(uid);
      const sessMs = Math.max(0, si.activeMs);
      const liveTot = Math.max(si.baseTotal + sessMs, state.totalPlayMs || 0, readLocalTotalPlayMs(uid), profMs, sessMs);
      return {
        online: !state.banned && isPageActive(),
        game: getCurrentActivity(),
        sessionStart: now - sessMs,
        sessionMs: sessMs,
        totalPlayMs: liveTot,
        t: now
      };
    }
    let rec = (checkUid && onlineMap[checkUid]) || null;
    const k = checkUser ? nk(checkUser) : '';
    if ((!rec || now - freshTime(rec) >= ONLINE_MS) && k) {
      for (const v of Object.values(onlineMap)) {
        if (v && v.user && nk(v.user) === k) {
          if (!rec || freshTime(v) > freshTime(rec)) rec = v;
        }
      }
    }
    const isOn = isOnline(checkUid, checkUser) && (!rec || rec.active !== false);
    const refT = freshTime(rec);
    // Cap live interpolation to 20s since last heartbeat so closed/sleeping devices stop ticking immediately
    const liveSinceBeat = (isOn && refT > 0) ? Math.max(0, Math.min(20000, now - refT)) : 0;
    let sessMs = 0;
    if (isOn) {
      if (rec && typeof rec.sessionMs === 'number' && rec.sessionMs >= 0) {
        sessMs = rec.sessionMs + liveSinceBeat;
      } else if (rec && rec.sessionStart > 0) {
        sessMs = Math.max(0, (refT || now) - rec.sessionStart) + liveSinceBeat;
      }
    }
    const sessStart = isOn ? (now - sessMs) : 0;
    const recMs = (rec && +rec.totalPlayMs) || 0;
    const liveTot = Math.max(profMs, recMs + liveSinceBeat, sessMs);
    return {
      online: isOn,
      game: isOn ? ((rec && rec.game) || 'UltimateGames') : '',
      sessionStart: sessStart,
      sessionMs: sessMs,
      totalPlayMs: liveTot,
      t: refT
    };
  }

  function isAdminAccount(p) {
    const x = p || state;
    return !!(x.isAdmin || ADMIN_NAMES.has(nk(x.user || '')));
  }

  function isOnline(checkUid, checkUser) {
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) return true;
    const now = Date.now();
    if (checkUid && onlineMap[checkUid] && now - freshTime(onlineMap[checkUid]) < ONLINE_MS) return true;
    const k = checkUser ? nk(checkUser) : '';
    if (k) {
      if (nameMap[k] && now - freshTime(nameMap[k]) < ONLINE_MS) return true;
      for (const v of Object.values(onlineMap)) {
        if (v && v.user && nk(v.user) === k && now - freshTime(v) < ONLINE_MS) return true;
      }
    }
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

  let _notifyPending = false;
  function notify() {
    if (_notifyPending) return;
    _notifyPending = true;
    setTimeout(() => {
      _notifyPending = false;
      const snap = getState();
      listeners.forEach(fn => { try { fn(snap); } catch (e) { console.error(e); } });
    }, 0);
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
    if (x.avatar !== undefined) state.avatar = isSafeAvatar(x.avatar) ? x.avatar : '';
    state.bio = x.bio != null ? x.bio : state.bio;
    state.tagline = x.tagline != null ? x.tagline : state.tagline;
    state.totalPlayMs = Math.max(state.totalPlayMs || 0, +x.totalPlayMs || 0, readLocalTotalPlayMs(uid));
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

  let lastPlayTickAt = Date.now();
  let lastProfPlaySyncAt = 0;
  let activeTickTimer = null;

  function flushPlaytime(forceProfSync, opts) {
    if (!uid || !state.user || state.banned) return;
    const now = Date.now();
    const si = getSessionInfo(uid, opts);
    const sessMs = Math.max(0, si.activeMs);
    const computed = Math.max(si.baseTotal + sessMs, state.totalPlayMs || 0, readLocalTotalPlayMs(uid), sessMs);
    lastPlayTickAt = now;
    state.totalPlayMs = computed;
    writeLocalTotalPlayMs(uid, state.totalPlayMs);
    if (db && (forceProfSync || now - lastProfPlaySyncAt >= 30000)) {
      lastProfPlaySyncAt = now;
      db.doc('profiles/' + uid).update({ totalPlayMs: state.totalPlayMs, t: now }).catch(() => {});
    }
  }

  function beatPresence(forceInactive) {
    if (!db || !uid || !state.user || state.banned) return;
    const active = forceInactive ? false : isPageActive();
    flushPlaytime(false, active ? null : { resetTickOnly: true });
    const now = Date.now();
    const k = nk(state.user);
    const game = getCurrentActivity();
    const si = getSessionInfo(uid, { resetTickOnly: true });
    const sessionMs = Math.max(0, si.activeMs);
    const sessionStart = now - sessionMs;
    const rec = { uid, user: state.user, game, active, sessionStart, sessionMs, totalPlayMs: state.totalPlayMs || 0, t: active ? now : 0, _rxAt: active ? now : 0 };
    onlineMap[uid] = rec;
    nameMap[k] = { uid, name: state.user, t: now };
    db.doc('online/' + uid).set(rec).catch(() => {});
    db.doc('names/' + k).set({ uid, sid, name: state.user, t: now }).catch(() => {});
  }

  let hbWired = false;
  function startPresenceHB() {
    lastPlayTickAt = Date.now();
    if (isPageActive()) beatPresence();
    if (!hbWired) {
      hbWired = true;
      if (global.AGOrbNet && global.AGOrbNet.onHubConnect) {
        global.AGOrbNet.onHubConnect(() => {
          if (state.user && !state.banned && isPageActive()) beatPresence();
        });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!state.user || state.banned) return;
          if (document.hidden) {
            flushPlaytime(true);
            beatPresence(true);
          } else {
            // Returning from hidden/sleep: reset lastTick WITHOUT adding the hidden gap!
            getSessionInfo(uid, { resetTickOnly: true });
            lastPlayTickAt = Date.now();
            beatPresence(false);
          }
        });
      }
      if (typeof window !== 'undefined') {
        const onLeave = () => {
          if (state.user && !state.banned) {
            flushPlaytime(true);
            beatPresence(true);
          }
        };
        window.addEventListener('pagehide', onLeave);
        window.addEventListener('beforeunload', onLeave);
      }
    }
    if (!activeTickTimer) {
      activeTickTimer = setInterval(() => {
        if (state.user && !state.banned && isPageActive()) {
          getSessionInfo(uid);
        }
      }, 1000);
    }
    if (hbTimer) return;
    hbTimer = setInterval(() => {
      if (state.user && !state.banned && isPageActive()) beatPresence();
    }, 15000);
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
        db.collection('profiles').onSnapshot(snap => {
          snap.docs.forEach(d => {
            const v = d.data();
            if (!v || !d.id) return;
            const av = isSafeAvatar(v.avatar) ? v.avatar : '';
            avatarMap[d.id] = av;
            if (v.user) avatarMap['u:' + nk(v.user)] = av;
          });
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
      avatar: isSafeAvatar(state.avatar) ? state.avatar : '',
      uchg: state.uchg || 0,
      ch: state.ch || '',
      gh: state.gh || '',
      bio: state.bio || '',
      tagline: state.tagline || '',
      totalPlayMs: Math.max(+existing.totalPlayMs || 0, state.totalPlayMs || 0, readLocalTotalPlayMs(uid)),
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
    try {
      await Promise.race([
        init(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('init-timeout')), 4000))
      ]);
    } catch (_) {
      if (!db && global.AGOrbNet && global.AGOrbNet.db) {
        db = global.AGOrbNet.db;
        uid = global.AGOrbNet.getUid();
        sid = uid + '_' + global.AGOrbNet.getTabId();
        state.uid = uid;
        state.ready = true;
      }
    }
    if (!db) return 'Storage is still loading. Please tap Sign In again.';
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
    if (global.AGOrbNet && global.AGOrbNet.requestSync) global.AGOrbNet.requestSync();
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
        avatar: isSafeAvatar(state.avatar) ? state.avatar : '',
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

  async function updateProfileFields({ disp, bio, tagline, chatOn, avatar }) {
    await init();
    if (!state.user) return 'Sign in first.';
    if (state.banned) return 'This account has been banned by an Admin.';
    if (disp !== undefined) {
      const sn = safeName(disp, 20);
      if (sn.err) return sn.err;
      state.disp = sn.name;
    }
    if (avatar !== undefined) {
      if (avatar === '' || avatar === null) state.avatar = '';
      else if (isSafeAvatar(avatar)) state.avatar = avatar;
      else return 'Invalid profile picture format.';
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

  async function verifyAccountCode(rawCode) {
    await init();
    const code = String(rawCode || '').trim();
    if (!/^[0-9]{1,8}$/.test(code) || !state.user || !uid) return false;
    let ch = state.ch || '';
    let gh = state.gh || '';
    if ((!ch || !gh) && db) {
      try {
        const snap = await db.doc('profiles/' + uid).get();
        if (snap && snap.exists) {
          const pd = snap.data() || {};
          if (!ch && pd.ch) ch = pd.ch;
          if (!gh && pd.gh) gh = pd.gh;
        }
      } catch (_) {}
    }
    if (!ch && !gh) return false;
    const chTry = ch ? await hashCode(uid, code) : '';
    const ghTry = gh ? await hashCodeG(code) : '';
    return !!((ch && ch === chTry) || (gh && gh === ghTry));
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
      uid: newUid, user: '', disp: '', avatar: '', bio: '', tagline: '',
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
        '<span class="ug-gm-who">' + badgeHtml(d.ver, d.vip, d.adm) + avatarHtml(getAvatar(d.uid || '', d.by || ''), d.by || 'Admin', 20) + ' ' + esc(d.by || 'Admin') + ':</span>' +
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
    'beatbash.html': 'beatbash',
    'cubeworld.html': 'cubeworld',
    'chance-lab.html': 'chance-lab',
    'blockforge.html': 'blockforge'
  };
  let playEvents = [];
  let gameTimeDocs = [];
  let playsWatched = false;
  let gameTimeWatched = false;
  const playListeners = new Set();

  const GAME_TO_ACTIVITY = {};
  Object.keys(FILE_TO_GAME).forEach(f => {
    if (PAGE_TO_ACTIVITY[f]) GAME_TO_ACTIVITY[FILE_TO_GAME[f]] = PAGE_TO_ACTIVITY[f];
  });

  function getAnonId() {
    const k = 'ug_anon_id_v1';
    try {
      let v = localStorage.getItem(k);
      if (!v) {
        v = 'an_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(k, v);
      }
      return v;
    } catch (_) {
      return 'an_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function getLiveGamePlayers(gameId) {
    const targetAct = GAME_TO_ACTIVITY[gameId];
    if (!targetAct) return 0;
    const now = Date.now();
    const seen = new Set();
    Object.keys(onlineMap).forEach(k => {
      const rec = onlineMap[k];
      if (!rec || rec.active === false || !rec.t) return;
      const age = now - (rec._rxAt || rec.t || 0);
      if (age >= -60000 && age <= 75000 && rec.game === targetAct) {
        seen.add(rec.uid || k);
      }
    });
    return seen.size;
  }

  function computePlayStats() {
    const now = Date.now();
    const HR = 3600000, DAY = 86400000, WK = 604800000;
    const stats = Object.create(null);
    for (const ev of playEvents) {
      if (!ev || !ev.g) continue;
      const g = ev.g;
      if (!stats[g]) stats[g] = { total: 0, hour: 0, day: 0, week: 0, live: 0 };
      stats[g].total++;
      const age = now - (ev.t || 0);
      if (age >= -60000 && age <= HR) stats[g].hour++;
      if (age >= -60000 && age <= DAY) stats[g].day++;
      if (age >= -60000 && age <= WK) stats[g].week++;
    }
    Object.keys(GAME_TO_ACTIVITY).forEach(g => {
      const lv = getLiveGamePlayers(g);
      if (lv > 0) {
        if (!stats[g]) stats[g] = { total: 0, hour: 0, day: 0, week: 0, live: 0 };
        stats[g].live = lv;
      }
    });
    return stats;
  }

  function notifyPlays() {
    const s = computePlayStats();
    playListeners.forEach(fn => { try { fn(s); } catch (_) {} });
  }

  function watchPlays() {
    if (!db) return;
    if (!playsWatched) {
      playsWatched = true;
      try {
        db.collection('play_events').onSnapshot(snap => {
          playEvents = snap.docs.map(d => d.data()).filter(x => x && x.g && x.t);
          notifyPlays();
        }, () => {});
      } catch (_) {}
    }
    if (!gameTimeWatched) {
      gameTimeWatched = true;
      try {
        db.collection('game_time').onSnapshot(snap => {
          gameTimeDocs = snap.docs.map(d => d.data()).filter(x => x && x.g && typeof x.ms === 'number');
          notifyPlays();
        }, () => {});
      } catch (_) {}
    }
  }

  // Per-game active play-time tracker (1 lightweight doc per player per game per hour)
  let gtTimer = null;
  let gtFlushTimer = null;
  let gtLastTick = 0;
  let gtGameId = '';
  let gtHourKey = 0;
  let gtHourMs = 0;
  let gtDirty = false;
  let gtWired = false;

  function gtStorageKey(g, h) { return 'ug_gt_v1_' + g + '_' + h; }
  function loadLocalGtMs(g, h) {
    try { return Math.max(0, +localStorage.getItem(gtStorageKey(g, h)) || 0); } catch (_) { return 0; }
  }
  function saveLocalGtMs(g, h, ms) {
    try { localStorage.setItem(gtStorageKey(g, h), String(Math.round(ms))); } catch (_) {}
  }

  function flushGameTime() {
    if (!db || !gtGameId || gtHourMs <= 0) return;
    const now = Date.now();
    const actor = uid || getAnonId();
    const docId = 'gt_' + gtGameId + '_' + gtHourKey + '_' + actor;
    const rec = {
      g: gtGameId,
      h: gtHourKey,
      t: gtHourKey * 3600000,
      lastT: now,
      u: actor,
      ms: Math.round(gtHourMs)
    };
    gtDirty = false;
    db.doc('game_time/' + docId).set(rec).catch(() => {});
  }

  function startGameTimeTracker(gameId) {
    if (!gameId) return;
    gtGameId = gameId;
    const now = Date.now();
    gtHourKey = Math.floor(now / 3600000);
    gtHourMs = loadLocalGtMs(gtGameId, gtHourKey);
    gtLastTick = now;
    if (!gtTimer) {
      gtTimer = setInterval(() => {
        const t = Date.now();
        if (!isPageActive()) { gtLastTick = t; return; }
        const hNow = Math.floor(t / 3600000);
        if (hNow !== gtHourKey) {
          if (gtDirty) flushGameTime();
          gtHourKey = hNow;
          gtHourMs = loadLocalGtMs(gtGameId, gtHourKey);
        }
        const dt = Math.min(MAX_ACTIVE_STEP_MS, Math.max(0, t - gtLastTick));
        gtLastTick = t;
        if (dt > 0) {
          gtHourMs += dt;
          gtDirty = true;
          saveLocalGtMs(gtGameId, gtHourKey, gtHourMs);
        }
      }, 1000);
    }
    if (!gtFlushTimer) {
      gtFlushTimer = setInterval(() => {
        if (gtDirty) flushGameTime();
      }, 20000);
    }
    if (!gtWired && typeof window !== 'undefined') {
      gtWired = true;
      const onEnd = () => { if (gtDirty) flushGameTime(); };
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) onEnd();
        else gtLastTick = Date.now();
      });
      window.addEventListener('pagehide', onEnd);
      window.addEventListener('beforeunload', onEnd);
    }
  }

  function fmtBucketLabel(ts, bucketMs, showDate) {
    const d = new Date(ts);
    const hr = d.getHours();
    const mn = String(d.getMinutes()).padStart(2, '0');
    const ap = hr >= 12 ? 'p' : 'a';
    const h12 = (hr % 12) || 12;
    if (bucketMs < 3600000) return `${h12}:${mn}${ap}`;
    if (showDate) return `${d.getMonth() + 1}/${d.getDate()} ${h12}${ap}`;
    return `${h12}${ap}`;
  }

  function getGameSeries(gameId, rawHours) {
    const hours = Math.max(1, Math.min(168, Math.round(+rawHours || 50)));
    const now = Date.now();
    let bucketMs = 3600000;
    let count = hours;
    if (hours <= 1) { bucketMs = 5 * 60000; count = 12; }
    else if (hours <= 6) { bucketMs = 30 * 60000; count = 12; }
    else if (hours <= 50) { bucketMs = 3600000; count = hours; }
    else { bucketMs = 6 * 3600000; count = Math.ceil(hours / 6); }

    const endEdge = Math.floor(now / bucketMs) * bucketMs + bucketMs;
    const startEdge = endEdge - count * bucketMs;
    const showDate = hours > 24;
    const buckets = [];
    for (let i = 0; i < count; i++) {
      const tStart = startEdge + i * bucketMs;
      const tEnd = tStart + bucketMs;
      buckets.push({
        tStart,
        tEnd,
        label: fmtBucketLabel(tStart, bucketMs, showDate),
        playersSet: new Set(),
        players: 0,
        plays: 0,
        playTimeMs: 0,
        playTimeMin: 0
      });
    }

    let allTimePlays = 0;
    for (let idx = 0; idx < playEvents.length; idx++) {
      const ev = playEvents[idx];
      if (!ev || ev.g !== gameId) continue;
      allTimePlays++;
      const t = ev.t || 0;
      if (t < startEdge || t >= endEdge) continue;
      const bi = Math.floor((t - startEdge) / bucketMs);
      if (bi >= 0 && bi < count) {
        buckets[bi].plays++;
        buckets[bi].playersSet.add(ev.u || ('anon_' + idx));
      }
    }

    for (let idx = 0; idx < gameTimeDocs.length; idx++) {
      const gt = gameTimeDocs[idx];
      if (!gt || gt.g !== gameId || !(gt.ms > 0)) continue;
      const refT = bucketMs < 3600000 ? (gt.lastT || gt.t || 0) : (gt.t || 0);
      if (refT < startEdge || refT >= endEdge) continue;
      const bi = Math.floor((refT - startEdge) / bucketMs);
      if (bi >= 0 && bi < count) {
        buckets[bi].playTimeMs += gt.ms;
        if (gt.u) buckets[bi].playersSet.add(gt.u);
      }
    }

    const livePlayers = getLiveGamePlayers(gameId);
    if (livePlayers > 0 && count > 0) {
      const lastB = buckets[count - 1];
      const targetAct = GAME_TO_ACTIVITY[gameId];
      Object.keys(onlineMap).forEach(k => {
        const rec = onlineMap[k];
        if (!rec || rec.active === false || !rec.t) return;
        const age = now - (rec._rxAt || rec.t || 0);
        if (age >= -60000 && age <= 75000 && rec.game === targetAct) {
          lastB.playersSet.add(rec.uid || k);
        }
      });
    }

    let totalPlays = 0;
    let peakPlayers = 0;
    let totalPlayTimeMs = 0;
    const out = buckets.map(b => {
      const players = b.playersSet.size;
      const playTimeMin = Math.round((b.playTimeMs / 60000) * 10) / 10;
      totalPlays += b.plays;
      if (players > peakPlayers) peakPlayers = players;
      totalPlayTimeMs += b.playTimeMs;
      return {
        tStart: b.tStart,
        tEnd: b.tEnd,
        label: b.label,
        players,
        plays: b.plays,
        playTimeMin
      };
    });

    return {
      gameId,
      hours,
      bucketMs,
      buckets: out,
      totalPlays,
      peakPlayers: Math.max(peakPlayers, livePlayers),
      livePlayers,
      totalPlayTimeMin: Math.round((totalPlayTimeMs / 60000) * 10) / 10,
      allTimePlays
    };
  }

  async function recordPlay(gameId) {
    if (!gameId) return;
    await init();
    if (!db) return;
    const now = Date.now();
    const id = 'pe_' + gameId + '_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    try {
      await db.doc('play_events/' + id).set({ g: gameId, t: now, u: uid || getAnonId() });
    } catch (_) {}
    // Every 30 games played awards +1 GamePoint!
    if (state.user && !state.banned) {
      try {
        const pk = scopedKey('ug_gp_playcount_v1');
        const next = (+localStorage.getItem(pk) || 0) + 1;
        localStorage.setItem(pk, String(next));
        if (next % 30 === 0) {
          await awardGP(1, '30 games played bonus');
        }
      } catch (_) {}
    }
  }

  function onPlaysChange(fn) {
    playListeners.add(fn);
    if (db) { watchPlays(); try { fn(computePlayStats()); } catch (_) {} }
    else init().then(() => { watchPlays(); try { fn(computePlayStats()); } catch (_) {} });
    return () => playListeners.delete(fn);
  }

  // ---- GamePoints (GP) Main Currency Ledger, Top-Right HUD & Wallet/Send Modal ----
  const roundGP = x => Math.round(+x || 0);
  const fmtGP = n => roundGP(n).toLocaleString();
  let gpTxList = [];
  let gpWatched = false;
  const gpListeners = new Set();
  let gpToastTimer = null;

  function getGP(checkUid, checkUser) {
    const tUid = checkUid !== undefined ? checkUid : (state.user ? uid : '');
    const tKey = checkUser !== undefined ? nk(checkUser) : (state.user ? nk(state.user) : '');
    if (!tUid && !tKey) return 0;
    let total = 0;
    for (const tx of gpTxList) {
      if (!tx || typeof tx.delta !== 'number') continue;
      if ((tUid && tx.toUid && tx.toUid === tUid) || (tKey && tx.toKey && tx.toKey === tKey)) {
        total += tx.delta;
      }
    }
    return Math.max(0, roundGP(total));
  }

  function getRecentGP(limit) {
    if (!state.user) return [];
    const myKey = nk(state.user);
    return gpTxList
      .filter(tx => tx && ((tx.toUid && tx.toUid === uid) || (tx.toKey && tx.toKey === myKey)))
      .sort((a, b) => (b.t || 0) - (a.t || 0))
      .slice(0, limit || 15);
  }

  function notifyGP() {
    const bal = getGP();
    updateGPHud();
    gpListeners.forEach(fn => { try { fn(bal); } catch (_) {} });
  }

  function watchGP() {
    if (!db || gpWatched) return;
    gpWatched = true;
    try {
      db.collection('gp_tx').onSnapshot(snap => {
        gpTxList = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(x => x && typeof x.delta === 'number');
        notifyGP();
      }, () => {});
    } catch (_) {}
  }

  function showGPToast(delta, reason) {
    try {
      ensureGPHud();
      const el = document.getElementById('ug-gp-toast');
      if (!el) return;
      const d = roundGP(delta);
      const sign = d >= 0 ? '+' : '';
      el.innerHTML = `<b>${sign}${fmtGP(d)} GP</b>${reason ? ' · ' + esc(reason) : ''}`;
      el.classList.add('show');
      clearTimeout(gpToastTimer);
      gpToastTimer = setTimeout(() => el.classList.remove('show'), 3200);
    } catch (_) {}
  }

  async function writeGPTx(toUid, toUser, delta, reason, fromUser, fixedId) {
    const d = roundGP(delta);
    if (!db || !d) return;
    const now = Date.now();
    const id = fixedId || ('gp_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 8));
    const tx = {
      id,
      toUid: toUid || '',
      toKey: toUser ? nk(toUser) : '',
      toUser: toUser || '',
      delta: d,
      reason: String(reason || '').slice(0, 80),
      from: fromUser || '',
      t: now
    };
    await db.doc('gp_tx/' + id).set(tx);
    // Keep local array immediately fresh even before snapshot fires
    if (!gpTxList.some(x => x.id === id)) gpTxList.push(tx);
    notifyGP();
  }

  const LEVEL_PLAY_MILESTONES = [
    { plays: 100, gp: 1 },
    { plays: 500, gp: 5 },
    { plays: 1000, gp: 5 },
    { plays: 5000, gp: 10 },
    { plays: 10000, gp: 30 }
  ];

  async function checkLevelPlayMilestones(gameKey, levelDoc, playsCount) {
    await init();
    if (!db || !levelDoc || !levelDoc.id) return 0;
    if (levelDoc.status && levelDoc.status !== 'approved') return 0;
    const toUid = levelDoc.authorUid || '';
    const toUser = levelDoc.authorUser || '';
    const toKey = toUser ? nk(toUser) : '';
    if (!toUid && !toKey) return 0;
    const plays = Math.max(0, Math.floor(+(playsCount != null ? playsCount : levelDoc.plays) || 0));
    if (plays < 100) return 0;
    const gk = String(gameKey || 'lvl').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'lvl';
    const lid = String(levelDoc.id).replace(/[^a-z0-9_-]/gi, '');
    if (!lid) return 0;
    const gameLabel = gk === 'gr' ? 'Grid Runner' : (gk === 'bb' ? 'BeatBash' : 'Level');
    const lvlName = String(levelDoc.name || 'Level').slice(0, 28);
    const isMe = !!(state.user && ((toUid && toUid === uid) || (toKey && toKey === nk(state.user))));
    let awardedTotal = 0;
    for (const m of LEVEL_PLAY_MILESTONES) {
      if (plays < m.plays) continue;
      const txId = 'gp_lvl_' + gk + '_' + lid + '_' + m.plays;
      if (gpTxList.some(x => x && x.id === txId)) continue;
      const reason = `${gameLabel} "${lvlName}" hit ${m.plays.toLocaleString()} plays!`;
      try {
        await writeGPTx(toUid, toUser, m.gp, reason, '', txId);
        awardedTotal += m.gp;
        if (isMe) showGPToast(m.gp, reason);
      } catch (_) {}
    }
    return awardedTotal;
  }

  async function awardGP(amount, reason) {
    await init();
    const amt = roundGP(amount);
    if (!amt || amt <= 0 || !state.user || state.banned || !db) return false;
    try {
      await writeGPTx(uid, state.user, amt, reason || 'Reward', '');
      showGPToast(amt, reason || '');
      return true;
    } catch (_) { return false; }
  }

  async function adminGrantGP(targetUid, targetUser, rawAmount, reason) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const amt = roundGP(rawAmount);
    if (!amt || isNaN(amt)) return { err: 'Enter a non-zero GamePoints amount.' };
    try {
      await writeGPTx(targetUid || '', targetUser || '', amt, reason || ('Admin grant by @' + state.user), state.user);
      return { ok: true, amount: amt };
    } catch (_) { return { err: 'Could not save GamePoints grant.' }; }
  }

  async function sendGP(targetUid, targetUser, rawAmount) {
    await init();
    if (!state.user) return { err: 'Sign in first to send GamePoints.' };
    if (state.banned) return { err: 'Banned accounts cannot send GamePoints.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const tKey = nk(targetUser || '');
    if (!tKey) return { err: 'Pick a recipient account.' };
    if (tKey === nk(state.user) || (targetUid && targetUid === uid)) return { err: 'You cannot send GamePoints to yourself.' };
    const amt = roundGP(rawAmount);
    if (!amt || isNaN(amt) || amt <= 0) return { err: 'Enter a valid amount greater than 0.' };
    const bal = getGP();
    if (amt > bal) return { err: 'Not enough GamePoints (you have ' + fmtGP(bal) + ' GP).' };

    const tax = roundGP(amt * 0.10);
    const ug2Share = roundGP(tax * 0.25);
    const ug1Share = Math.max(0, tax - ug2Share);
    const net = Math.max(0, amt - tax);

    try {
      // 1. Deduct full amount from sender
      await writeGPTx(uid, state.user, -amt, 'Sent to @' + targetUser, state.user);
      // 2. Credit 90% to recipient
      await writeGPTx(targetUid || '', targetUser, net, 'Received from @' + state.user, state.user);
      // 3. Credit 7.5% (3/4 of 10% tax) to UltimateGames
      if (ug1Share > 0) {
        await writeGPTx('', 'ultimategames', ug1Share, 'Transfer tax from @' + state.user, state.user);
      }
      // 4. Credit 2.5% (1/4 of 10% tax) to UltimateGames2
      if (ug2Share > 0) {
        await writeGPTx('', 'ultimategames2', ug2Share, 'Transfer tax (1/4) from @' + state.user, state.user);
      }
      showGPToast(-amt, 'Sent ' + fmtGP(net) + ' GP to @' + targetUser);
      return { ok: true, net, tax, ug1Share, ug2Share };
    } catch (_) {
      return { err: 'Transfer failed. Try again.' };
    }
  }

  let _gpSvgSeq = 0;
  function gpIconHtml(size) {
    const sz = size || 17;
    const gid = 'uggp_' + (++_gpSvgSeq);
    return `<span class="ug-gp-ic" style="width:${sz}px;height:${sz}px"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#38e8ff"/><stop offset="52%" stop-color="#00ffc8"/><stop offset="100%" stop-color="#39ff14"/></linearGradient></defs><polygon points="12,1.2 21.8,9.2 12,22.8 2.2,9.2" fill="url(#${gid})" stroke="#d9fff5" stroke-width="1.15" stroke-linejoin="round"/><polygon points="12,1.2 16.5,9.2 12,14.2 7.5,9.2" fill="#ffffff" opacity="0.34"/><polyline points="2.6,9.2 12,14.2 21.4,9.2" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.9"/></svg></span>`;
  }

  function ensureGPHud() {
    if (typeof document === 'undefined' || !document.body) return;
    if (!document.getElementById('ug-gp-css')) {
      const st = document.createElement('style');
      st.id = 'ug-gp-css';
      st.textContent = `
        @keyframes ugGpGlow {
          0%, 100% { filter: drop-shadow(0 0 5px rgba(56,232,255,.85)) drop-shadow(0 0 10px rgba(57,255,20,.55)); }
          50% { filter: drop-shadow(0 0 8px rgba(0,255,200,.95)) drop-shadow(0 0 15px rgba(57,255,20,.85)); }
        }
        .ug-gp-ic{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;animation:ugGpGlow 2.4s ease-in-out infinite}
        .ug-gp-ic svg{width:100%;height:100%;display:block;overflow:visible}
        #ug-gp-hud{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 10px);right:12px;z-index:2147483645;
          display:inline-flex;align-items:center;gap:6px;
          padding:6px 13px;border-radius:999px;cursor:pointer;
          background:linear-gradient(135deg, rgba(6,16,32,.93), rgba(6,24,24,.92));
          border:1.5px solid rgba(0,255,198,.72);
          color:#c8fff4;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          font-size:13px;font-weight:900;letter-spacing:.01em;
          box-shadow:0 4px 18px rgba(0,0,0,.48), 0 0 16px rgba(56,232,255,.28), 0 0 22px rgba(57,255,20,.18);
          backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
          transition:transform .14s, box-shadow .14s;
        }
        #ug-gp-hud:hover{transform:translateY(-1px);box-shadow:0 6px 22px rgba(0,0,0,.55), 0 0 22px rgba(56,232,255,.5), 0 0 28px rgba(57,255,20,.35)}
        #ug-gp-val{
          background:linear-gradient(90deg, #5eeeff, #39ff14);
          -webkit-background-clip:text;background-clip:text;color:transparent;
        }
        #ug-gp-toast{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 52px);right:12px;z-index:2147483645;
          padding:7px 12px;border-radius:12px;pointer-events:none;
          background:rgba(6,18,32,.95);border:1px solid rgba(0,255,198,.72);
          color:#c8fff4;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          font-size:12.5px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.5), 0 0 14px rgba(57,255,20,.22);
          opacity:0;transform:translateY(-6px);transition:opacity .25s, transform .25s;
        }
        #ug-gp-toast.show{opacity:1;transform:translateY(0)}
        #ug-gp-modal{
          position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;
          padding:16px;background:rgba(3,6,16,.76);backdrop-filter:blur(10px);
          font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
        }
        #ug-gp-modal.open{display:flex}
        .ug-gp-card{
          width:min(440px,95vw);max-height:88vh;overflow-y:auto;border-radius:20px;padding:20px;
          background:rgba(8,15,32,.97);border:1.5px solid rgba(0,255,198,.55);color:#f1f5f9;
          box-shadow:0 18px 56px rgba(0,0,0,.7), 0 0 28px rgba(56,232,255,.22), 0 0 36px rgba(57,255,20,.14);
        }
        .ug-gp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
        .ug-gp-head h2{
          margin:0;font-size:20px;font-weight:900;display:inline-flex;align-items:center;gap:8px;
          background:linear-gradient(90deg, #5eeeff, #39ff14);
          -webkit-background-clip:text;background-clip:text;color:transparent;
        }
        .ug-gp-x{all:unset;cursor:pointer;font-size:22px;color:#94a3b8;padding:2px 8px;border-radius:8px}
        .ug-gp-x:hover{color:#fff;background:rgba(255,255,255,.1)}
        .ug-gp-bal{
          text-align:center;padding:14px;border-radius:14px;margin-bottom:14px;
          background:linear-gradient(135deg,rgba(56,232,255,.14),rgba(57,255,20,.12));
          border:1px solid rgba(0,255,198,.38);
        }
        .ug-gp-bal b{
          display:inline-flex;align-items:center;justify-content:center;gap:8px;
          font-size:30px;font-weight:900;
          background:linear-gradient(90deg, #5eeeff, #00ffc8, #39ff14);
          -webkit-background-clip:text;background-clip:text;color:transparent;
        }
        .ug-gp-bal span{display:block;font-size:12px;color:#cbd5e1;margin-top:2px}
        .ug-gp-lbl{display:block;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin:10px 0 4px}
        .ug-gp-in,.ug-gp-sel{
          width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;
          border:1px solid rgba(255,255,255,.18);background:#070c1c;color:#fff;font:inherit;font-size:14px;outline:none;
        }
        .ug-gp-in:focus,.ug-gp-sel:focus{border-color:#00ffc8}
        .ug-gp-tax{
          margin-top:8px;padding:9px 11px;border-radius:10px;font-size:12px;line-height:1.45;
          background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);color:#cbd5e1;
        }
        .ug-gp-btn{
          width:100%;margin-top:10px;padding:11px 14px;border:0;border-radius:11px;cursor:pointer;
          font:inherit;font-weight:900;font-size:14px;
          background:linear-gradient(90deg,#38e8ff,#39ff14);color:#031510;
        }
        .ug-gp-btn:hover{filter:brightness(1.08)}
        .ug-gp-btn:disabled{opacity:.45;cursor:not-allowed}
        .ug-gp-err{color:#fca5a5;font-size:12.5px;font-weight:700;margin-top:6px;min-height:16px}
        .ug-gp-ok{color:#86efac;font-size:12.5px;font-weight:700;margin-top:6px;min-height:16px}
        .ug-gp-hist{margin-top:12px;display:flex;flex-direction:column;gap:5px;max-height:170px;overflow-y:auto}
        .ug-gp-row{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.04)}
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    if (!document.getElementById('ug-gp-hud')) {
      const btn = document.createElement('button');
      btn.id = 'ug-gp-hud';
      btn.type = 'button';
      btn.title = 'GamePoints Wallet & Send';
      btn.innerHTML = gpIconHtml(18) + '<span id="ug-gp-val">0</span><span>GP</span>';
      btn.onclick = () => openGPModal();
      document.body.appendChild(btn);
    }
    if (!document.getElementById('ug-gp-toast')) {
      const t = document.createElement('div');
      t.id = 'ug-gp-toast';
      document.body.appendChild(t);
    }
    if (!document.getElementById('ug-gp-modal')) {
      const m = document.createElement('div');
      m.id = 'ug-gp-modal';
      m.innerHTML = '<div class="ug-gp-card" id="ug-gp-body"></div>';
      m.onclick = e => { if (e.target === m) m.classList.remove('open'); };
      document.body.appendChild(m);
    }
  }

  function updateGPHud() {
    ensureGPHud();
    const valEl = document.getElementById('ug-gp-val');
    if (valEl) valEl.textContent = state.user ? fmtGP(getGP()) : '0';
  }

  async function openGPModal(errMsg, okMsg) {
    ensureGPHud();
    const modal = document.getElementById('ug-gp-modal');
    const body = document.getElementById('ug-gp-body');
    if (!modal || !body) return;
    modal.classList.add('open');

    if (!state.user) {
      body.innerHTML = `
        <div class="ug-gp-head"><h2>${gpIconHtml(22)}<span>GamePoints</span></h2><button class="ug-gp-x" id="ug-gp-x" type="button">&times;</button></div>
        <p style="color:#cbd5e1;font-size:14px;line-height:1.5;margin:0 0 12px">Sign in to an UltimateGames account to earn, hold, and send GamePoints across all games!</p>
        <a href="./index.html" style="display:block;text-align:center;text-decoration:none" class="ug-gp-btn">Go to UltimateGames Sign In</a>
      `;
      document.getElementById('ug-gp-x').onclick = () => modal.classList.remove('open');
      return;
    }

    let others = [];
    try {
      const [ps, ds] = await Promise.all([
        db.collection('profiles').get(),
        db.collection('deleted').get().catch(() => ({ docs: [] }))
      ]);
      const delMap = new Map((ds.docs || []).map(d => [d.id, (d.data() && d.data().t) || 0]));
      others = dedupeProfiles(ps.docs.map(d => {
        const x = d.data() || {};
        const dt = delMap.get(d.id) || 0;
        if (x.deleted || (dt && dt >= (x.t || 0))) return null;
        return Object.assign({ uid: d.id }, x);
      }).filter(Boolean)).filter(p => p.user && p.uid !== uid && nk(p.user) !== nk(state.user))
        .sort((a, b) => (a.disp || a.user).toLowerCase().localeCompare((b.disp || b.user).toLowerCase()));
    } catch (_) {}

    const bal = getGP();
    const hist = getRecentGP(12);
    const optsHtml = others.length
      ? others.map(p => `<option value="${esc(p.uid)}|${esc(p.user)}">${esc(p.disp || p.user)} (@${esc(p.user)})</option>`).join('')
      : '<option value="">No other accounts found</option>';
    const histHtml = hist.length
      ? hist.map(h => `<div class="ug-gp-row"><span style="color:#cbd5e1">${esc(h.reason || 'GamePoints')}</span><b style="color:${h.delta >= 0 ? '#4ade80' : '#f87171'};white-space:nowrap">${h.delta >= 0 ? '+' : ''}${fmtGP(h.delta)} GP</b></div>`).join('')
      : '<div style="font-size:12px;color:#64748b;text-align:center;padding:8px">No GamePoints activity yet.</div>';

    body.innerHTML = `
      <div class="ug-gp-head"><h2>${gpIconHtml(22)}<span>GamePoints</span></h2><button class="ug-gp-x" id="ug-gp-x" type="button">&times;</button></div>
      <div class="ug-gp-bal">
        <b>${gpIconHtml(28)}<span>${fmtGP(bal)} GP</span></b>
        <span>@${esc(state.user)} · Main UltimateGames Currency</span>
      </div>
      <div style="font-size:12px;color:#94a3b8;line-height:1.45;margin-bottom:10px">
        <strong style="color:#e2e8f0">How to earn:</strong> Orb Wars online win (+1) · Chance Lab Godly (+5) or 500 Credits → 1 GP · Every 30 games played (+1) · Your Grid Runner / BeatBash level plays: 100 (+1), 500 (+5), 1,000 (+5), 5,000 (+10), 10,000 (+30).
      </div>
      <label class="ug-gp-lbl" for="ug-gp-to">Send GamePoints to Account</label>
      <select class="ug-gp-sel" id="ug-gp-to">${optsHtml}</select>
      <label class="ug-gp-lbl" for="ug-gp-amt">Amount (GP)</label>
      <input class="ug-gp-in" id="ug-gp-amt" type="number" min="1" step="1" placeholder="Enter amount to send">
      <div class="ug-gp-tax" id="ug-gp-tax">10% transfer tax applies (7.5% to @UltimateGames · 2.5% to @UltimateGames2).</div>
      <div class="ug-gp-err" id="ug-gp-err">${esc(errMsg || '')}</div>
      <div class="ug-gp-ok" id="ug-gp-ok">${esc(okMsg || '')}</div>
      <button class="ug-gp-btn" id="ug-gp-send" type="button"${others.length ? '' : ' disabled'}>Send GamePoints</button>
      <div class="ug-gp-lbl" style="margin-top:14px">Recent Activity</div>
      <div class="ug-gp-hist">${histHtml}</div>
    `;
    document.getElementById('ug-gp-x').onclick = () => modal.classList.remove('open');
    const amtEl = document.getElementById('ug-gp-amt');
    const taxEl = document.getElementById('ug-gp-tax');
    const updTax = () => {
      const a = roundGP(amtEl.value);
      if (!a || a <= 0) {
        taxEl.textContent = '10% transfer tax applies (7.5% to @UltimateGames · 2.5% to @UltimateGames2).';
        return;
      }
      const tax = roundGP(a * 0.10);
      const ug2 = roundGP(tax * 0.25);
      const ug1 = Math.max(0, tax - ug2);
      const net = Math.max(0, a - tax);
      taxEl.innerHTML = `Recipient receives <b style="color:#4ade80">${fmtGP(net)} GP</b> · 10% Tax (${fmtGP(tax)} GP): <b>${fmtGP(ug1)} GP</b> → @UltimateGames · <b>${fmtGP(ug2)} GP</b> → @UltimateGames2`;
    };
    amtEl.oninput = updTax;
    document.getElementById('ug-gp-send').onclick = async () => {
      const sel = (document.getElementById('ug-gp-to').value || '').split('|');
      const res = await sendGP(sel[0] || '', sel[1] || '', amtEl.value);
      if (res.err) openGPModal(res.err, '');
      else openGPModal('', `Sent ${fmtGP(res.net)} GP! (Tax: ${fmtGP(res.ug1Share)} GP → @UltimateGames, ${fmtGP(res.ug2Share)} GP → @UltimateGames2)`);
    };
  }

  function onGPChange(fn) {
    gpListeners.add(fn);
    if (db) { watchGP(); try { fn(getGP()); } catch (_) {} }
    else init().then(() => { watchGP(); try { fn(getGP()); } catch (_) {} });
    return () => gpListeners.delete(fn);
  }

  // ---- Private Message (DM) Notifications (excludes Global Chat & Global Announcements) ----
  let dmWatched = false;
  let dmWatchStartedAt = 0;
  let dmFirstSnap = true;
  const seenDmPaths = new Set();
  let dmNotifTimer = null;
  let dmPermWired = false;

  function wireBrowserNotifPermission() {
    if (dmPermWired || typeof window === 'undefined' || typeof Notification === 'undefined') return;
    dmPermWired = true;
    const ask = () => {
      try {
        if (Notification.permission === 'default') Notification.requestPermission().catch(() => {});
      } catch (_) {}
      window.removeEventListener('pointerdown', ask);
      window.removeEventListener('keydown', ask);
    };
    if (Notification.permission === 'default') {
      window.addEventListener('pointerdown', ask, { once: true, passive: true });
      window.addEventListener('keydown', ask, { once: true, passive: true });
    }
  }

  function playDmChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      const now = ac.currentTime;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      g.connect(ac.destination);
      const o1 = ac.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(660, now);
      o1.frequency.setValueAtTime(880, now + 0.09);
      o1.connect(g);
      o1.start(now);
      o1.stop(now + 0.44);
      setTimeout(() => { try { ac.close(); } catch (_) {} }, 600);
    } catch (_) {}
  }

  function ensureDmNotifUI() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (!document.getElementById('ug-dm-notif-css')) {
      const st = document.createElement('style');
      st.id = 'ug-dm-notif-css';
      st.textContent = `
        #ug-dm-notif{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 56px);right:12px;z-index:2147483646;
          width:min(340px, calc(100vw - 24px));
          padding:12px 14px;border-radius:16px;
          background:linear-gradient(135deg, rgba(10,18,36,.97), rgba(14,26,52,.96));
          border:1.5px solid rgba(56,189,248,.65);
          box-shadow:0 12px 34px rgba(0,0,0,.62), 0 0 22px rgba(56,189,248,.22);
          color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          cursor:pointer;display:none;
          backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
          transition:transform .2s ease, opacity .2s ease;
        }
        #ug-dm-notif.show{display:block;animation:ugDmPop .22s ease-out}
        @keyframes ugDmPop{from{opacity:0;transform:translateY(-10px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
        .ug-dm-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
        .ug-dm-app{font-size:11px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#38bdf8}
        .ug-dm-x{all:unset;cursor:pointer;color:#94a3b8;font-size:16px;line-height:1;padding:0 4px;border-radius:6px}
        .ug-dm-x:hover{color:#fff;background:rgba(255,255,255,.12)}
        .ug-dm-who{font-size:14px;font-weight:800;color:#fff;margin-bottom:3px;display:flex;align-items:center;gap:4px}
        .ug-dm-msg{font-size:13.5px;color:#e2e8f0;line-height:1.38;word-break:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    let box = document.getElementById('ug-dm-notif');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ug-dm-notif';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    return box;
  }

  function showDmNotification(senderUid, senderName, text, badges, senderAvatar) {
    const cleanName = String(senderName || 'Player').trim() || 'Player';
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    const targetUrl = './chat.html?dm=' + encodeURIComponent(senderUid || '') + '&name=' + encodeURIComponent(cleanName);

    playDmChime();

    // Browser / OS Notification ("UltimateGames" -> sender & message)
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const opts = {
          body: cleanName + ': ' + cleanText,
          tag: 'ug-dm-' + (senderUid || cleanName)
        };
        if (isSafeAvatar(senderAvatar)) opts.icon = senderAvatar;
        const n = new Notification('UltimateGames', opts);
        n.onclick = () => {
          try { window.focus(); } catch (_) {}
          window.location.href = targetUrl;
          n.close();
        };
      }
    } catch (_) {}

    // Always show sleek in-app notification too
    const box = ensureDmNotifUI();
    if (!box) return;
    const bHtml = badges ? badgeHtml(badges.v, badges.vip, badges.adm) : '';
    const avHtml = avatarHtml(senderAvatar, cleanName, 24);
    box.innerHTML = `
      <div class="ug-dm-top">
        <span class="ug-dm-app">UltimateGames</span>
        <button type="button" class="ug-dm-x" aria-label="Dismiss">&times;</button>
      </div>
      <div class="ug-dm-who">${bHtml}${avHtml}<span>${esc(cleanName)}</span></div>
      <div class="ug-dm-msg">${esc(cleanText)}</div>
    `;
    box.onclick = (e) => {
      if (e.target && e.target.closest && e.target.closest('.ug-dm-x')) {
        box.classList.remove('show');
        return;
      }
      window.location.href = targetUrl;
    };
    box.classList.add('show');
    clearTimeout(dmNotifTimer);
    dmNotifTimer = setTimeout(() => box.classList.remove('show'), 7000);
  }

  function watchDirectMessages() {
    if (!db || !db.onPrefix || dmWatched) return;
    dmWatched = true;
    dmWatchStartedAt = Date.now();
    dmFirstSnap = true;
    wireBrowserNotifPermission();
    try {
      db.onPrefix('dms/', docs => {
        if (dmFirstSnap) {
          docs.forEach(d => seenDmPaths.add(d.path));
          dmFirstSnap = false;
          return;
        }
        const myUid = uid || state.uid || '';
        const myKey = nk(state.user || '');
        for (const d of docs) {
          if (!d || !d.path || seenDmPaths.has(d.path)) continue;
          seenDmPaths.add(d.path);
          // Only match private DM message docs: dms/<cid>/msgs/<msgId>
          const parts = d.path.split('/');
          if (parts.length !== 4 || parts[0] !== 'dms' || parts[2] !== 'msgs') continue;
          const cid = parts[1];
          const msg = d.data;
          if (!msg || !msg.text) continue;
          if (!state.user || !myUid) continue;
          // Must belong to a conversation involving the signed-in user
          if (!(cid.startsWith(myUid + '_') || cid.endsWith('_' + myUid))) continue;
          // Never notify for messages sent by yourself
          if (msg.from === myUid || (msg.fromUser && nk(msg.fromUser) === myKey)) continue;
          // Only notify for live messages received after page load (allow 15s clock skew)
          if ((msg.t || 0) < dmWatchStartedAt - 15000) continue;

          const fromUid = msg.from || '';
          const badges = { v: !!msg.fromVer, vip: !!msg.fromVip, adm: !!msg.fromAdm };
          const directName = msg.fromName || msg.fromUser || '';
          if (fromUid) {
            db.doc('profiles/' + fromUid).get().then(ps => {
              const pd = ps && ps.exists ? ps.data() : null;
              const nm = directName || (pd && (pd.disp || pd.user)) || 'Player';
              const b2 = pd ? { v: !!pd.verified, vip: !!pd.vip, adm: isAdminAccount(pd) } : badges;
              showDmNotification(fromUid, nm, msg.text, b2, pd && pd.avatar);
            }).catch(() => showDmNotification(fromUid, directName || 'Player', msg.text, badges, ''));
          } else {
            showDmNotification('', directName || 'Player', msg.text, badges, '');
          }
        }
      });
    } catch (_) {}
  }

  // ---- Follow System (ug_follows) ----
  let followDocs = [];
  let followsWatched = false;
  const followListeners = new Set();

  function notifyFollows() {
    followListeners.forEach(fn => { try { fn(); } catch (_) {} });
  }

  function watchFollows() {
    if (!db || followsWatched) return;
    followsWatched = true;
    try {
      db.collection('ug_follows').onSnapshot(snap => {
        followDocs = snap.docs.map(d => d.data()).filter(x => x && !x._deleted && x.followerUid && x.targetUid);
        notifyFollows();
      }, () => {});
    } catch (_) {}
  }

  function isFollowing(targetUid, targetUser) {
    if (!state.user || !uid) return false;
    const tKey = targetUser ? nk(targetUser) : '';
    return followDocs.some(f => f.followerUid === uid && ((targetUid && f.targetUid === targetUid) || (tKey && f.targetUser && nk(f.targetUser) === tKey)));
  }

  function getFollowerCount(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    const seen = new Set();
    for (const f of followDocs) {
      if ((targetUid && f.targetUid === targetUid) || (tKey && f.targetUser && nk(f.targetUser) === tKey)) {
        seen.add(f.followerUid);
      }
    }
    return seen.size;
  }

  function getFollowingCount(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    const seen = new Set();
    for (const f of followDocs) {
      if ((targetUid && f.followerUid === targetUid) || (tKey && f.followerUser && nk(f.followerUser) === tKey)) {
        seen.add(f.targetUid);
      }
    }
    return seen.size;
  }

  async function toggleFollow(targetUid, targetUser) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to follow creators.' };
    if (state.banned) return { err: 'Banned accounts cannot follow.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const tUid = targetUid || '';
    const tUser = targetUser || '';
    const tKey = nk(tUser);
    if ((tUid && tUid === uid) || (tKey && tKey === nk(state.user))) return { err: 'You cannot follow yourself.' };
    const existing = followDocs.find(f => f.followerUid === uid && ((tUid && f.targetUid === tUid) || (tKey && f.targetUser && nk(f.targetUser) === tKey)));
    if (existing) {
      const id = existing.id || (uid + '__' + existing.targetUid);
      followDocs = followDocs.filter(f => f !== existing);
      notifyFollows();
      await db.doc('ug_follows/' + id).delete().catch(() => {});
      return { ok: true, following: false };
    }
    const useTargetUid = tUid || ('u_' + tKey);
    const id = uid + '__' + useTargetUid;
    const doc = { id, followerUid: uid, followerUser: state.user, targetUid: useTargetUid, targetUser: tUser, t: Date.now() };
    followDocs = [...followDocs.filter(f => f.id !== id), doc];
    notifyFollows();
    await db.doc('ug_follows/' + id).set(doc).catch(() => {});
    return { ok: true, following: true };
  }

  function onFollowsChange(fn) {
    followListeners.add(fn);
    if (db) { watchFollows(); try { fn(); } catch (_) {} }
    else init().then(() => { watchFollows(); try { fn(); } catch (_) {} });
    return () => followListeners.delete(fn);
  }

  // ---- User-Made Games (user_games) & Like/Dislike Votes (ug_votes) ----
  let userGameDocs = [];
  let userVoteDocs = [];
  let userGamesWatched = false;
  const userGameListeners = new Set();

  function notifyUserGames() {
    userGameListeners.forEach(fn => { try { fn(getUserGames()); } catch (_) {} });
  }

  function watchUserGames() {
    if (!db || userGamesWatched) return;
    userGamesWatched = true;
    try {
      db.collection('user_games').onSnapshot(snap => {
        userGameDocs = snap.docs
          .map(d => d.data())
          .filter(x => x && x.id && !x._deleted && x.status !== 'deleted')
          .sort((a, b) => (b.createdAt || b.t || 0) - (a.createdAt || a.t || 0));
        notifyUserGames();
      }, () => {});
    } catch (_) {}
    try {
      db.collection('ug_votes').onSnapshot(snap => {
        userVoteDocs = snap.docs
          .map(d => d.data())
          .filter(x => x && !x._deleted && x.gid && x.uid && (x.v === 1 || x.v === -1));
        notifyUserGames();
      }, () => {});
    } catch (_) {}
  }

  function getUserGames() {
    return userGameDocs.slice();
  }

  function getUserGameById(id) {
    return userGameDocs.find(g => g && g.id === id) || null;
  }

  function getUserGamesByAuthor(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    return userGameDocs.filter(g => (targetUid && g.authorUid === targetUid) || (tKey && g.authorUser && nk(g.authorUser) === tKey));
  }

  function getUserGameVoteStats(gid) {
    const g = getUserGameById(gid);
    let realLikes = 0, realDislikes = 0, myVote = 0;
    for (const v of userVoteDocs) {
      if (v.gid !== gid) continue;
      if (v.v === 1) realLikes++;
      else if (v.v === -1) realDislikes++;
      if (uid && v.uid === uid) myVote = v.v;
    }
    const addedLikes = Math.max(0, Math.round(+(g && g.addedLikes) || 0));
    const addedDislikes = Math.max(0, Math.round(+(g && g.addedDislikes) || 0));
    const likes = realLikes + addedLikes;
    const dislikes = realDislikes + addedDislikes;
    const total = likes + dislikes;
    const pct = total > 0 ? Math.round((likes / total) * 100) : null;
    return { likes, dislikes, realLikes, realDislikes, addedLikes, addedDislikes, total, pct, myVote };
  }

  async function saveUserGame(payload) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to create or edit games.' };
    if (state.banned) return { err: 'Banned accounts cannot publish games.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const name = String((payload && payload.name) || '').trim().slice(0, 42);
    const desc = String((payload && payload.desc) || '').trim().slice(0, 220);
    const html = String((payload && payload.html) || '');
    const icon = String((payload && payload.icon) || '').slice(0, 120000);
    const genre = String((payload && payload.genre) || 'User Game').trim().slice(0, 24) || 'User Game';
    if (name.length < 2) return { err: 'Enter a game name (at least 2 characters).' };
    if (html.trim().length < 10) return { err: 'Paste or write your game HTML/script first.' };
    if (html.length > 450000) return { err: 'HTML file is too large (max ~450 KB).' };
    const now = Date.now();
    const editId = payload && payload.id ? String(payload.id) : '';
    const existing = editId ? getUserGameById(editId) : null;
    if (existing) {
      const isOwner = existing.authorUid === uid || (existing.authorUser && nk(existing.authorUser) === nk(state.user));
      if (!isOwner && !isAdminAccount(state)) return { err: 'Only the creator or an Admin can edit this game.' };
      const updated = Object.assign({}, existing, {
        name, desc, genre, icon: icon || existing.icon || '', html,
        updatedAt: now, t: now
      });
      userGameDocs = userGameDocs.map(x => x.id === existing.id ? updated : x);
      notifyUserGames();
      await db.doc('user_games/' + existing.id).set(updated).catch(() => {});
      return { ok: true, game: updated };
    }
    const id = 'ug_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const doc = {
      id, name, desc, genre, icon, html,
      authorUid: uid,
      authorUser: state.user,
      authorDisp: state.disp || state.user,
      authorAvatar: state.avatar || '',
      authorVer: !!state.verified,
      authorVip: !!state.vip,
      authorAdm: !!isAdminAccount(state),
      rating: '',
      ratedBy: '',
      addedLikes: 0,
      addedDislikes: 0,
      createdAt: now,
      updatedAt: now,
      t: now
    };
    userGameDocs = [doc, ...userGameDocs];
    notifyUserGames();
    await db.doc('user_games/' + id).set(doc).catch(() => {});
    return { ok: true, game: doc };
  }

  async function deleteUserGame(id) {
    await init();
    if (!state.user || !uid || !db) return { err: 'Sign in first.' };
    const existing = getUserGameById(id);
    if (!existing) return { err: 'Game not found.' };
    const isOwner = existing.authorUid === uid || (existing.authorUser && nk(existing.authorUser) === nk(state.user));
    if (!isOwner && !isAdminAccount(state)) return { err: 'Only the creator or an Admin can delete this game.' };
    const delT = Math.max(Date.now(), (existing.t || 0) + 1);
    userGameDocs = userGameDocs.filter(x => x.id !== id);
    notifyUserGames();
    await db.doc('user_games/' + id).set({ id, status: 'deleted', _deleted: true, deletedBy: state.user, t: delT }).catch(() => {});
    return { ok: true };
  }

  async function voteUserGame(gid, dir) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to like or dislike games.' };
    if (state.banned) return { err: 'Banned accounts cannot vote.' };
    if (!db || !gid) return { err: 'Online connection unavailable.' };
    const v = dir >= 0 ? 1 : -1;
    const id = gid + '__' + uid;
    const existing = userVoteDocs.find(x => x.gid === gid && x.uid === uid);
    if (existing && existing.v === v) {
      userVoteDocs = userVoteDocs.filter(x => !(x.gid === gid && x.uid === uid));
      notifyUserGames();
      await db.doc('ug_votes/' + id).delete().catch(() => {});
      return { ok: true, myVote: 0 };
    }
    const doc = { id, gid, uid, v, t: Date.now() };
    userVoteDocs = [...userVoteDocs.filter(x => !(x.gid === gid && x.uid === uid)), doc];
    notifyUserGames();
    await db.doc('ug_votes/' + id).set(doc).catch(() => {});
    return { ok: true, myVote: v };
  }

  async function adminRateUserGame(gid, rating) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const existing = getUserGameById(gid);
    if (!existing) return { err: 'Game not found.' };
    const r = ['featured', 'epic', 'legendary', 'mythic'].includes(rating) ? rating : '';
    const next = Object.assign({}, existing, { rating: r, ratedBy: r ? state.user : '', t: Date.now() });
    userGameDocs = userGameDocs.map(x => x.id === gid ? next : x);
    notifyUserGames();
    await db.doc('user_games/' + gid).set(next).catch(() => {});
    return { ok: true, game: next };
  }

  async function adminAddUserGameVotes(gid, deltaLikes, deltaDislikes) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const existing = getUserGameById(gid);
    if (!existing) return { err: 'Game not found.' };
    const dl = Math.round(+deltaLikes || 0);
    const dd = Math.round(+deltaDislikes || 0);
    if (!dl && !dd) return { err: 'Enter a number of likes or dislikes to add or remove.' };
    const curL = Math.max(0, Math.round(+existing.addedLikes || 0));
    const curD = Math.max(0, Math.round(+existing.addedDislikes || 0));
    // Clamp at 0 so admins can only remove from Added Votes and never remove real player votes
    const nextL = Math.max(0, curL + dl);
    const nextD = Math.max(0, curD + dd);
    const next = Object.assign({}, existing, {
      addedLikes: nextL,
      addedDislikes: nextD,
      t: Date.now()
    });
    userGameDocs = userGameDocs.map(x => x.id === gid ? next : x);
    notifyUserGames();
    await db.doc('user_games/' + gid).set(next).catch(() => {});
    return { ok: true, game: next };
  }

  function onUserGamesChange(fn) {
    userGameListeners.add(fn);
    if (db) { watchUserGames(); try { fn(getUserGames()); } catch (_) {} }
    else init().then(() => { watchUserGames(); try { fn(getUserGames()); } catch (_) {} });
    return () => userGameListeners.delete(fn);
  }

  // ---- Per-Account User-Game Save Persistence (ug_game_saves) ----
  let userGameSaveDocs = {};
  let userGameSavesWatching = false;
  const userGameSaveListeners = new Set();
  const userGameSaveTimers = new Map();

  function saveUidKey() {
    return (state.signedIn && state.uid) ? state.uid : 'guest';
  }
  function saveLocalKey(gid) {
    return 'ug_ugame_save_v2_' + saveUidKey() + '_' + String(gid || '');
  }
  function notifyUserGameSaves(gid) {
    userGameSaveListeners.forEach(fn => { try { fn(gid); } catch (_) {} });
  }
  function watchUserGameSaves() {
    if (userGameSavesWatching || !db) return;
    userGameSavesWatching = true;
    try {
      db.collection('ug_game_saves').onSnapshot(snap => {
        const next = {};
        snap.docs.forEach(d => {
          const v = d.data();
          if (v && v.gid && v.uid) next[v.uid + '__' + v.gid] = v;
        });
        userGameSaveDocs = next;
        notifyUserGameSaves('');
      });
    } catch (_) {}
  }
  function normalizeSaveObj(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const ls = (raw.ls && typeof raw.ls === 'object') ? raw.ls : {};
    const ss = (raw.ss && typeof raw.ss === 'object') ? raw.ss : {};
    const ck = (raw.ck && typeof raw.ck === 'object') ? raw.ck : {};
    const hash = typeof raw.hash === 'string' ? raw.hash : '';
    const t = +raw.t || 0;
    return { ls, ss, ck, hash, t };
  }
  function getUserGameSave(gid) {
    const id = String(gid || '');
    if (!id) return { ls: {}, ss: {}, ck: {}, hash: '', t: 0, source: 'empty' };
    let localSave = null;
    try {
      const raw = localStorage.getItem(saveLocalKey(id));
      if (raw) localSave = normalizeSaveObj(JSON.parse(raw));
    } catch (_) {}
    // Fallback migration from legacy v1 localStorage-only key
    if (!localSave) {
      try {
        const legacy = localStorage.getItem('ug_ugame_ls_v1_' + id);
        if (legacy) {
          const parsed = JSON.parse(legacy);
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) {
            localSave = { ls: parsed, ss: {}, ck: {}, hash: '', t: 1 };
          }
        }
      } catch (_) {}
    }
    let cloudSave = null;
    if (state.signedIn && state.uid) {
      const doc = userGameSaveDocs[state.uid + '__' + id];
      if (doc && !doc._deleted) cloudSave = normalizeSaveObj(doc);
    }
    if (cloudSave && (!localSave || cloudSave.t > localSave.t)) {
      return Object.assign({}, cloudSave, { source: 'cloud' });
    }
    if (localSave) return Object.assign({}, localSave, { source: 'local' });
    return { ls: {}, ss: {}, ck: {}, hash: '', t: 0, source: 'empty' };
  }
  function saveUserGameProgress(gid, payload, immediate) {
    const id = String(gid || '');
    if (!id || !payload || typeof payload !== 'object') return false;
    const norm = normalizeSaveObj(Object.assign({}, payload, { t: Date.now() }));
    if (!norm) return false;
    let txt = '';
    try {
      txt = JSON.stringify(norm);
    } catch (_) { return false; }
    if (txt.length > 180000) return false;
    try { localStorage.setItem(saveLocalKey(id), txt); } catch (_) {}
    // Also mirror ls to legacy key for backwards compatibility
    try {
      const lsTxt = JSON.stringify(norm.ls || {});
      if (lsTxt.length <= 180000) localStorage.setItem('ug_ugame_ls_v1_' + id, lsTxt);
    } catch (_) {}

    if (state.signedIn && state.uid && db) {
      const uid = state.uid;
      const docId = uid + '__' + id;
      const doc = Object.assign({ id: docId, uid, gid: id }, norm);
      userGameSaveDocs[docId] = doc;
      const flush = () => {
        userGameSaveTimers.delete(docId);
        try { db.doc('ug_game_saves/' + docId).set(doc).catch(() => {}); } catch (_) {}
      };
      if (userGameSaveTimers.has(docId)) clearTimeout(userGameSaveTimers.get(docId));
      if (immediate) flush();
      else userGameSaveTimers.set(docId, setTimeout(flush, 900));
    }
    return true;
  }
  async function clearUserGameSave(gid) {
    const id = String(gid || '');
    if (!id) return;
    try { localStorage.removeItem(saveLocalKey(id)); } catch (_) {}
    try { localStorage.removeItem('ug_ugame_ls_v1_' + id); } catch (_) {}
    if (state.signedIn && state.uid) {
      const docId = state.uid + '__' + id;
      if (userGameSaveTimers.has(docId)) {
        clearTimeout(userGameSaveTimers.get(docId));
        userGameSaveTimers.delete(docId);
      }
      delete userGameSaveDocs[docId];
      if (db) await db.doc('ug_game_saves/' + docId).delete().catch(() => {});
    }
    notifyUserGameSaves(id);
  }
  function onUserGameSaveChange(fn) {
    userGameSaveListeners.add(fn);
    if (db) watchUserGameSaves();
    else init().then(() => watchUserGameSaves());
    return () => userGameSaveListeners.delete(fn);
  }

  // Hook global announcements + DM notifications + auto play tracking + GamePoints HUD right after init()
  const _origInit = init;
  init = function () {
    return _origInit().then(res => {
      watchGlobalAnnounce();
      watchDirectMessages();
      watchPlays();
      watchGP();
      watchFollows();
      watchUserGames();
      watchUserGameSaves();
      updateGPHud();
      try {
        const base = (window.location.pathname || '').split('/').pop().toLowerCase();
        const gid = FILE_TO_GAME[base];
        if (gid && !window._ugPlayRecorded) {
          window._ugPlayRecorded = true;
          recordPlay(gid);
          startGameTimeTracker(gid);
        }
      } catch (_) {}
      return res;
    });
  };

  const OPT_KEY = 'ug_opt_mode_v1';
  function isOptimized() {
    try { return localStorage.getItem(OPT_KEY) === '1'; } catch (_) { return false; }
  }
  function applyOptimizedAttr(on) {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (on) document.documentElement.setAttribute('data-ug-opt', '1');
    else document.documentElement.removeAttribute('data-ug-opt');
    try { window.dispatchEvent(new CustomEvent('ug-opt-change', { detail: { on: !!on } })); } catch (_) {}
  }
  function setOptimized(on) {
    const v = !!on;
    try { localStorage.setItem(OPT_KEY, v ? '1' : '0'); } catch (_) {}
    applyOptimizedAttr(v);
    return v;
  }
  function toggleOptimized() {
    return setOptimized(!isOptimized());
  }

  function installMobileOpt() {
    applyOptimizedAttr(isOptimized());
    if (typeof document === 'undefined' || document.getElementById('ug-mobile-opt')) return;
    try {
      const st = document.createElement('style');
      st.id = 'ug-mobile-opt';
      st.textContent = `
        html, body, button, a, input, select, textarea, label, [role="button"] {
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        html, body, body *:not(input):not(textarea):not([contenteditable="true"]) {
          -webkit-user-select: none;
          user-select: none;
          -webkit-touch-callout: none;
        }
        input, textarea, [contenteditable="true"] {
          -webkit-user-select: text;
          user-select: text;
          -webkit-touch-callout: default;
        }
        html[data-ug-opt="1"] .bg-orb,
        html[data-ug-opt="1"] .screen-rgb-glow,
        html[data-ug-opt="1"] #bg-fx,
        html[data-ug-opt="1"] #bg3d {
          display: none !important;
          animation: none !important;
        }
        html[data-ug-opt="1"] .bg-grid,
        html[data-ug-opt="1"] .screen-rgb-edge,
        html[data-ug-opt="1"] .brand-title,
        html[data-ug-opt="1"] .card,
        html[data-ug-opt="1"] .card::before,
        html[data-ug-opt="1"] .card::after,
        html[data-ug-opt="1"] .pill,
        html[data-ug-opt="1"] .ug-gp-ic {
          animation: none !important;
        }
        html[data-ug-opt="1"] .brand-title {
          filter: none !important;
        }
        html[data-ug-opt="1"] .card {
          content-visibility: auto;
          contain-intrinsic-size: 240px;
        }
        html[data-ug-opt="1"] .card,
        html[data-ug-opt="1"] .card-inner,
        html[data-ug-opt="1"] .ov,
        html[data-ug-opt="1"] #ug-modal,
        html[data-ug-opt="1"] #ug-gp-hud,
        html[data-ug-opt="1"] #ug-gp-modal,
        html[data-ug-opt="1"] .ug-gp-sheet,
        html[data-ug-opt="1"] .ug-sheet,
        html[data-ug-opt="1"] .ug-adm-banner,
        html[data-ug-opt="1"] .ug-dm-toast,
        html[data-ug-opt="1"] .header-bar,
        html[data-ug-opt="1"] .trend-card,
        html[data-ug-opt="1"] .topbar,
        html[data-ug-opt="1"] .pill,
        html[data-ug-opt="1"] .tab-btn,
        html[data-ug-opt="1"] .ug-acc-btn,
        html[data-ug-opt="1"] .search-wrap,
        html[data-ug-opt="1"] .modal,
        html[data-ug-opt="1"] .panel,
        html[data-ug-opt="1"] .hud {
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        html[data-ug-opt="1"] button,
        html[data-ug-opt="1"] a,
        html[data-ug-opt="1"] .card,
        html[data-ug-opt="1"] .ug-btn,
        html[data-ug-opt="1"] .ug-acc-btn,
        html[data-ug-opt="1"] .tab-btn,
        html[data-ug-opt="1"] .pill {
          transition-duration: 0.06s !important;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    } catch (_) {}

    // Prevent iOS Safari pinch/double-tap gesture zoom and long-press text magnifier on non-inputs
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    if (isTouch) {
      const stopGesture = (e) => { try { e.preventDefault(); } catch (_) {} };
      document.addEventListener('gesturestart', stopGesture, { passive: false });
      document.addEventListener('gesturechange', stopGesture, { passive: false });
      document.addEventListener('gestureend', stopGesture, { passive: false });
      document.addEventListener('contextmenu', (e) => {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
      }, { passive: false });
    }
  }

  // ---- Universal Fullscreen Zoomable Profile Picture Viewer ----
  let avViewerEl = null;
  function closeAvatarViewer() {
    if (!avViewerEl) return;
    avViewerEl.classList.remove('open');
    avViewerEl.setAttribute('aria-hidden', 'true');
  }

  function ensureAvatarViewer() {
    if (typeof document === 'undefined') return null;
    if (!document.getElementById('ug-av-viewer-style')) {
      const st = document.createElement('style');
      st.id = 'ug-av-viewer-style';
      st.textContent = `
        .ug-av-img, .pm-av-big img, .ug-av-big img, .ug-av-zoomable { cursor: zoom-in; }
        #ug-av-viewer {
          position: fixed; inset: 0; z-index: 2147483647;
          display: none; flex-direction: column;
          background: rgba(2, 5, 14, 0.96);
          color: #f4f7ff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          touch-action: none; user-select: none; -webkit-user-select: none;
        }
        #ug-av-viewer.open { display: flex; }
        #ug-av-viewer .ug-avv-top {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 10px;
          background: linear-gradient(180deg, rgba(6,10,22,.92), rgba(6,10,22,0));
          z-index: 2; flex-shrink: 0;
        }
        #ug-av-viewer .ug-avv-name {
          font-weight: 800; font-size: 15px; color: #f4f7ff;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;
        }
        #ug-av-viewer .ug-avv-pct {
          font-size: 12px; font-weight: 800; color: #7dd3fc;
          padding: 4px 9px; border-radius: 999px;
          background: rgba(56,189,248,.14); border: 1px solid rgba(56,189,248,.4);
        }
        #ug-av-viewer .ug-avv-x {
          width: 38px; height: 38px; border-radius: 50%;
          border: 1px solid rgba(255,255,255,.22); background: rgba(15,23,42,.85);
          color: #fff; font-size: 22px; line-height: 1; cursor: pointer;
          display: grid; place-items: center; flex-shrink: 0;
        }
        #ug-av-viewer .ug-avv-stage {
          flex: 1; min-height: 0; position: relative; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          touch-action: none; cursor: grab;
        }
        #ug-av-viewer .ug-avv-stage.grabbing { cursor: grabbing; }
        #ug-av-viewer .ug-avv-img {
          max-width: min(88vw, 520px); max-height: 70vh;
          width: min(82vw, 420px); height: min(82vw, 420px);
          object-fit: cover; border-radius: 22px;
          border: 2px solid rgba(56,189,248,.45);
          box-shadow: 0 20px 60px rgba(0,0,0,.75), 0 0 36px rgba(56,189,248,.22);
          transform-origin: center center; will-change: transform;
          pointer-events: none; -webkit-user-drag: none;
        }
        #ug-av-viewer .ug-avv-bar {
          display: flex; align-items: center; justify-content: center; gap: 10px;
          padding: 12px 16px calc(16px + env(safe-area-inset-bottom, 0px));
          z-index: 2; flex-shrink: 0;
        }
        #ug-av-viewer .ug-avv-btn {
          min-width: 46px; height: 42px; padding: 0 14px; border-radius: 12px;
          border: 1px solid rgba(56,189,248,.45); background: rgba(15,23,42,.92);
          color: #e0f2fe; font-weight: 800; font-size: 16px; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
        }
        #ug-av-viewer .ug-avv-btn:active { transform: scale(.94); }
        #ug-av-viewer .ug-avv-hint {
          position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
          font-size: 11px; color: rgba(203,213,225,.65); pointer-events: none; white-space: nowrap;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    if (avViewerEl && document.body && document.body.contains(avViewerEl)) return avViewerEl;
    avViewerEl = document.createElement('div');
    avViewerEl.id = 'ug-av-viewer';
    avViewerEl.setAttribute('role', 'dialog');
    avViewerEl.setAttribute('aria-modal', 'true');
    avViewerEl.setAttribute('aria-hidden', 'true');
    avViewerEl.innerHTML = `
      <div class="ug-avv-top">
        <div class="ug-avv-name" id="ug-avv-name">Profile Picture</div>
        <span class="ug-avv-pct" id="ug-avv-pct">100%</span>
        <button type="button" class="ug-avv-x" id="ug-avv-x" aria-label="Close">&times;</button>
      </div>
      <div class="ug-avv-stage" id="ug-avv-stage">
        <img class="ug-avv-img" id="ug-avv-img" alt="Profile picture">
        <div class="ug-avv-hint">Pinch, scroll, or double-tap to zoom</div>
      </div>
      <div class="ug-avv-bar">
        <button type="button" class="ug-avv-btn" id="ug-avv-out" aria-label="Zoom out">&minus;</button>
        <button type="button" class="ug-avv-btn" id="ug-avv-rst" style="font-size:13px">Reset</button>
        <button type="button" class="ug-avv-btn" id="ug-avv-in" aria-label="Zoom in">+</button>
      </div>
    `;
    document.body.appendChild(avViewerEl);

    const stage = avViewerEl.querySelector('#ug-avv-stage');
    const img = avViewerEl.querySelector('#ug-avv-img');
    const pctEl = avViewerEl.querySelector('#ug-avv-pct');
    let scale = 1, tx = 0, ty = 0;

    function clampPan() {
      if (scale <= 1) { tx = 0; ty = 0; return; }
      const maxX = Math.max(80, (img.offsetWidth * (scale - 1)) / 2 + 40);
      const maxY = Math.max(80, (img.offsetHeight * (scale - 1)) / 2 + 40);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }
    function applyTransform() {
      clampPan();
      img.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
      pctEl.textContent = Math.round(scale * 100) + '%';
    }
    function setZoom(nextScale) {
      scale = Math.max(1, Math.min(5, +nextScale || 1));
      applyTransform();
    }
    avViewerEl._resetZoom = () => { scale = 1; tx = 0; ty = 0; applyTransform(); };
    avViewerEl._setZoom = setZoom;
    avViewerEl._getZoom = () => scale;

    avViewerEl.querySelector('#ug-avv-x').onclick = closeAvatarViewer;
    avViewerEl.querySelector('#ug-avv-in').onclick = () => setZoom(scale + 0.5);
    avViewerEl.querySelector('#ug-avv-out').onclick = () => setZoom(scale - 0.5);
    avViewerEl.querySelector('#ug-avv-rst').onclick = () => avViewerEl._resetZoom();

    // Mouse wheel zoom
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      setZoom(scale + (e.deltaY < 0 ? 0.3 : -0.3));
    }, { passive: false });

    // Double-click zoom toggle on desktop
    stage.addEventListener('dblclick', (e) => {
      e.preventDefault();
      setZoom(scale > 1.2 ? 1 : 2.5);
    });

    // Mouse drag pan
    let dragging = false, dragMoved = false, sx = 0, sy = 0, stx = 0, sty = 0;
    stage.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      dragging = true; dragMoved = false; sx = e.clientX; sy = e.clientY; stx = tx; sty = ty;
      stage.classList.add('grabbing');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
      if (scale > 1) { tx = stx + dx; ty = sty + dy; applyTransform(); }
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('grabbing');
    });
    stage.addEventListener('click', (e) => {
      if (dragMoved) { dragMoved = false; return; }
      if (scale <= 1 && e.target === stage) {
        const r = img.getBoundingClientRect();
        const insideImg = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!insideImg) closeAvatarViewer();
      }
    });

    // Touch pinch-to-zoom, 1-finger pan, and double-tap zoom
    let pinchStartDist = 0, pinchStartScale = 1;
    let touchPanning = false, tsx = 0, tsy = 0, tstx = 0, tsty = 0, lastTapT = 0;
    const dist2 = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        touchPanning = false;
        pinchStartDist = dist2(e.touches[0], e.touches[1]) || 1;
        pinchStartScale = scale;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapT < 300) {
          e.preventDefault();
          lastTapT = 0;
          setZoom(scale > 1.2 ? 1 : 2.5);
          return;
        }
        lastTapT = now;
        touchPanning = true;
        tsx = e.touches[0].clientX; tsy = e.touches[0].clientY;
        tstx = tx; tsty = ty;
      }
    }, { passive: false });

    stage.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const d = dist2(e.touches[0], e.touches[1]);
        setZoom(pinchStartScale * (d / pinchStartDist));
      } else if (e.touches.length === 1 && touchPanning && scale > 1) {
        e.preventDefault();
        tx = tstx + (e.touches[0].clientX - tsx);
        ty = tsty + (e.touches[0].clientY - tsy);
        applyTransform();
      }
    }, { passive: false });

    stage.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) pinchStartDist = 0;
      if (e.touches.length === 0) touchPanning = false;
    });

    document.addEventListener('keydown', (e) => {
      if (!avViewerEl || !avViewerEl.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeAvatarViewer(); }
      else if (e.key === '+' || e.key === '=') setZoom(scale + 0.5);
      else if (e.key === '-' || e.key === '_') setZoom(scale - 0.5);
      else if (e.key === '0') avViewerEl._resetZoom();
    });

    return avViewerEl;
  }

  function openAvatarViewer(src, name) {
    if (!src || !isSafeAvatar(src)) return false;
    const el = ensureAvatarViewer();
    if (!el) return false;
    el.querySelector('#ug-avv-img').src = src;
    el.querySelector('#ug-avv-name').textContent = (name && name !== 'Avatar' && name !== 'Profile picture') ? name : 'Profile Picture';
    el._resetZoom();
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    return true;
  }

  // Delegated tap/click on any profile picture across UltimateGames
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const img = e.target && e.target.closest && e.target.closest('img.ug-av-img, .pm-av-big img, .ug-av-big img, img.ug-av-zoomable');
      if (!img) return;
      if (img.closest('#ug-av-viewer') || img.closest('#ug-acc-btn')) return;
      const src = img.getAttribute('src') || '';
      if (!isSafeAvatar(src)) return;
      e.preventDefault();
      e.stopPropagation();
      openAvatarViewer(src, img.getAttribute('alt') || 'Profile Picture');
    }, true);
  }

  onChange(() => updateGPHud());

  if (typeof document !== 'undefined') {
    installMobileOpt();
    const boot = () => { installMobileOpt(); ensureGPHud(); setTimeout(() => { init().catch(() => {}); }, 80); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  global.UGAccount = {
    init,
    isOptimized,
    setOptimized,
    toggleOptimized,
    openAvatarViewer,
    closeAvatarViewer,
    getState,
    isAdminAccount,
    isBanned: () => !!state.banned,
    clearNotice,
    isOnline,
    getPresence,
    getCurrentActivity,
    beatPresence,
    onlineDotHtml,
    avatarHtml,
    getAvatar,
    isSafeAvatar,
    processAvatarFile,
    makePresetAvatar,
    AVATAR_PRESETS,
    dedupeProfiles,
    signInOrCreate,
    verifyAccountCode,
    updateProfileFields,
    signOut,
    onChange,
    recordPlay,
    getPlayStats: computePlayStats,
    getGameSeries,
    getLiveGamePlayers,
    onPlaysChange,
    isFollowing,
    toggleFollow,
    getFollowerCount,
    getFollowingCount,
    onFollowsChange,
    getUserGames,
    getUserGameById,
    getUserGamesByAuthor,
    getUserGameVoteStats,
    saveUserGame,
    deleteUserGame,
    voteUserGame,
    adminRateUserGame,
    adminAddUserGameVotes,
    onUserGamesChange,
    getUserGameSave,
    saveUserGameProgress,
    clearUserGameSave,
    onUserGameSaveChange,
    getGP,
    fmtGP,
    gpIconHtml,
    awardGP,
    checkLevelPlayMilestones,
    LEVEL_PLAY_MILESTONES,
    adminGrantGP,
    sendGP,
    openGPModal,
    onGPChange,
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
