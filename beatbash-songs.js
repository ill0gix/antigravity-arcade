(() => {
  'use strict';

  // ---- 10 Real No-Word Instrumental Songs (Studio MP3s, CC BY 3.0) ----
  const REAL_INSTRUMENTALS = [
    { id: 'lv1_monkeys',      name: 'Monkeys Spinning Monkeys', artist: 'Kevin MacLeod', bpm: 144, dur: 68, src: './audio/beatbash/lv1_monkeys.mp3',      kind: 'real' },
    { id: 'lv2_aitech',       name: 'Aitech',                   artist: 'Kevin MacLeod', bpm: 105, dur: 72, src: './audio/beatbash/lv2_aitech.mp3',       kind: 'real' },
    { id: 'lv3_bigrock',      name: 'Big Rock',                 artist: 'Kevin MacLeod', bpm: 108, dur: 76, src: './audio/beatbash/lv3_bigrock.mp3',      kind: 'real' },
    { id: 'lv4_dangerstorm',  name: 'Danger Storm',             artist: 'Kevin MacLeod', bpm: 100, dur: 80, src: './audio/beatbash/lv4_dangerstorm.mp3',  kind: 'real' },
    { id: 'lv5_crowdhammer',  name: 'Crowd Hammer',             artist: 'Kevin MacLeod', bpm: 158, dur: 84, src: './audio/beatbash/lv5_crowdhammer.mp3',  kind: 'real' },
    { id: 'inst6_cipher',     name: 'Cipher',                   artist: 'Kevin MacLeod', bpm: 122, dur: 70, src: './audio/beatbash/inst6_cipher.mp3',     kind: 'real' },
    { id: 'inst7_android',    name: 'Android Sock Hop',         artist: 'Kevin MacLeod', bpm: 128, dur: 70, src: './audio/beatbash/inst7_android.mp3',    kind: 'real' },
    { id: 'inst8_crypto',     name: 'Crypto',                   artist: 'Kevin MacLeod', bpm: 118, dur: 70, src: './audio/beatbash/inst8_crypto.mp3',     kind: 'real' },
    { id: 'inst9_aggressor',  name: 'Aggressor',                artist: 'Kevin MacLeod', bpm: 132, dur: 70, src: './audio/beatbash/inst9_aggressor.mp3',  kind: 'real' },
    { id: 'inst10_sugarplum', name: 'Sugar Plum Dark Mix',      artist: 'Kevin MacLeod', bpm: 130, dur: 70, src: './audio/beatbash/inst10_sugarplum.mp3', kind: 'real' },
    { id: 'lv6_verity',       name: 'Verity',                   artist: "Hey It's Me, It's Verity", bpm: 126, dur: 121, src: './audio/beatbash/lv6_verity.mp3?v=20261224c', kind: 'real' }
  ];

  // ---- 20 Classical Masterpieces (Rendered to Seekable WAV Blob via OfflineAudioContext) ----
  // Format: mel = array of [midi, beats] (0 = rest), bass = array of [midi, beats], inst = piano|strings|organ|celesta|brass
  const CLASSICAL_SONGS = [
    {
      id: 'cl_01_furelise', name: 'Für Elise', artist: 'Beethoven', bpm: 132, dur: 58, inst: 'piano',
      mel: [[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],[69,1.5],[60,.5],[64,.5],[69,.5],[71,1.5],[64,.5],[68,.5],[71,.5],[72,1.5],[64,.5],[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],[69,1.5],[60,.5],[64,.5],[69,.5],[71,1.5],[64,.5],[72,.5],[71,.5],[69,2]],
      bass: [[0,4],[45,.5],[52,.5],[57,1.5],[40,.5],[47,.5],[52,1.5],[45,.5],[52,.5],[57,2],[45,.5],[52,.5],[57,1.5],[40,.5],[47,.5],[52,1.5],[45,.5],[52,.5],[57,2]]
    },
    {
      id: 'cl_02_moonlight3', name: 'Moonlight Sonata (3rd Mvt)', artist: 'Beethoven', bpm: 164, dur: 58, inst: 'piano',
      mel: [[56,.5],[61,.5],[64,.5],[68,.5],[61,.5],[64,.5],[68,.5],[73,.5],[64,.5],[68,.5],[73,.5],[76,.5],[73,.5],[76,.5],[80,1],[78,.5],[75,.5],[73,.5],[71,.5],[68,.5],[66,.5],[63,.5],[61,.5],[68,1],[66,1],[64,1],[63,1]],
      bass: [[37,2],[37,2],[37,2],[37,2],[44,2],[42,2],[40,2],[39,2]]
    },
    {
      id: 'cl_03_sym5', name: 'Symphony No. 5', artist: 'Beethoven', bpm: 112, dur: 58, inst: 'strings',
      mel: [[0,.5],[67,.5],[67,.5],[67,.5],[63,2],[0,.5],[65,.5],[65,.5],[65,.5],[62,2],[0,.5],[67,.5],[67,.5],[67,.5],[63,.5],[72,.5],[72,.5],[72,.5],[75,2],[74,1],[72,1],[71,2]],
      bass: [[0,.5],[43,.5],[43,.5],[43,.5],[39,2],[0,.5],[41,.5],[41,.5],[41,.5],[38,2],[0,.5],[43,.5],[43,.5],[43,.5],[48,2],[48,2],[43,2],[43,2]]
    },
    {
      id: 'cl_04_ode', name: 'Ode to Joy', artist: 'Beethoven', bpm: 120, dur: 58, inst: 'strings',
      mel: [[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2],[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[62,1.5],[60,.5],[60,2]],
      bass: [[48,2],[55,2],[48,2],[55,2],[48,2],[53,2],[55,2],[43,2],[48,2],[55,2],[48,2],[55,2],[48,2],[53,2],[55,2],[48,2]]
    },
    {
      id: 'cl_05_turkish', name: 'Turkish March', artist: 'Mozart', bpm: 136, dur: 58, inst: 'piano',
      mel: [[71,.5],[69,.5],[68,.5],[69,.5],[72,1],[0,1],[74,.5],[72,.5],[71,.5],[72,.5],[76,1],[0,1],[77,.5],[76,.5],[75,.5],[76,.5],[83,.5],[81,.5],[80,.5],[81,.5],[83,.5],[81,.5],[80,.5],[81,.5],[84,1],[81,1],[79,1],[76,1]],
      bass: [[45,1],[52,1],[45,1],[52,1],[45,1],[52,1],[40,1],[47,1],[45,1],[52,1],[45,1],[52,1],[45,1],[48,1],[52,2]]
    },
    {
      id: 'cl_06_eine', name: 'Eine Kleine Nachtmusik', artist: 'Mozart', bpm: 140, dur: 58, inst: 'strings',
      mel: [[67,1.5],[62,.5],[67,1.5],[62,.5],[67,.5],[62,.5],[67,.5],[71,.5],[74,2],[72,1.5],[69,.5],[72,1.5],[69,.5],[72,.5],[69,.5],[66,.5],[69,.5],[62,2]],
      bass: [[43,2],[43,2],[43,1],[47,1],[50,2],[48,2],[45,2],[42,2],[38,2]]
    },
    {
      id: 'cl_07_toccata', name: 'Toccata & Fugue in D Minor', artist: 'Bach', bpm: 118, dur: 58, inst: 'organ',
      mel: [[69,.33],[67,.33],[69,1.34],[67,.5],[65,.5],[64,.5],[62,.5],[61,1],[62,2],[57,.33],[55,.33],[57,1.34],[52,.5],[53,.5],[49,.5],[50,2.5],[62,.5],[65,.5],[69,.5],[74,.5],[73,.5],[74,1.5]],
      bass: [[38,4],[33,4],[38,4],[34,2],[33,2]]
    },
    {
      id: 'cl_08_canon', name: 'Canon in D', artist: 'Pachelbel', bpm: 92, dur: 58, inst: 'strings',
      mel: [[78,2],[76,2],[74,2],[73,2],[71,2],[69,2],[71,2],[73,2],[74,1],[73,1],[74,1],[62,1],[61,1],[69,1],[64,1],[66,1],[62,1],[74,1],[73,1],[71,1],[73,1],[78,1],[79,1],[81,1]],
      bass: [[50,2],[45,2],[47,2],[42,2],[43,2],[38,2],[43,2],[45,2]]
    },
    {
      id: 'cl_09_bumblebee', name: 'Flight of the Bumblebee', artist: 'Rimsky-Korsakov', bpm: 168, dur: 58, inst: 'strings',
      mel: [[76,.5],[75,.5],[74,.5],[73,.5],[72,.5],[71,.5],[70,.5],[69,.5],[76,.5],[75,.5],[74,.5],[73,.5],[72,.5],[71,.5],[70,.5],[69,.5],[68,.5],[69,.5],[70,.5],[71,.5],[72,.5],[73,.5],[74,.5],[75,.5],[76,.5],[77,.5],[78,.5],[79,.5],[80,.5],[81,.5],[80,.5],[79,.5]],
      bass: [[45,1],[52,1],[45,1],[52,1],[45,1],[52,1],[45,1],[52,1],[40,1],[47,1],[45,1],[52,1],[40,1],[47,1],[45,2]]
    },
    {
      id: 'cl_10_mountain', name: 'In the Hall of the Mountain King', artist: 'Grieg', bpm: 138, dur: 58, inst: 'strings',
      mel: [[59,.5],[61,.5],[62,.5],[64,.5],[66,.5],[62,.5],[66,1],[65,.5],[61,.5],[65,1],[64,.5],[60,.5],[64,1],[59,.5],[61,.5],[62,.5],[64,.5],[66,.5],[62,.5],[66,.5],[71,.5],[69,.5],[66,.5],[62,.5],[66,.5],[69,2]],
      bass: [[47,1],[42,1],[47,1],[42,1],[46,1],[41,1],[45,1],[40,1],[47,1],[42,1],[47,1],[42,1],[47,2],[42,2]]
    },
    {
      id: 'cl_11_spring', name: 'Spring (The Four Seasons)', artist: 'Vivaldi', bpm: 124, dur: 58, inst: 'strings',
      mel: [[64,1],[68,1],[68,1],[68,1],[66,.5],[64,.5],[71,2.5],[71,.5],[69,.5],[68,1],[68,1],[68,1],[66,.5],[64,.5],[71,2.5],[71,.5],[69,.5],[68,1],[69,.5],[71,.5],[69,1],[68,1],[66,1],[64,2]],
      bass: [[40,2],[47,2],[40,2],[47,2],[40,2],[47,2],[45,2],[47,2],[40,2]]
    },
    {
      id: 'cl_12_winter', name: 'Winter (The Four Seasons)', artist: 'Vivaldi', bpm: 136, dur: 58, inst: 'strings',
      mel: [[65,.5],[65,.5],[65,.5],[65,.5],[64,.5],[64,.5],[64,.5],[64,.5],[65,.5],[65,.5],[65,.5],[65,.5],[67,.5],[67,.5],[67,.5],[67,.5],[68,1],[72,1],[70,1],[68,1],[67,1],[65,1],[64,2]],
      bass: [[41,2],[48,2],[41,2],[43,2],[44,2],[46,2],[48,2],[41,2]]
    },
    {
      id: 'cl_13_valkyries', name: 'Ride of the Valkyries', artist: 'Wagner', bpm: 146, dur: 58, inst: 'brass',
      mel: [[59,1],[66,1.5],[62,.5],[66,2],[62,1],[69,1.5],[66,.5],[69,2],[66,1],[71,1.5],[66,.5],[71,2],[69,1],[66,1],[62,2]],
      bass: [[47,2],[42,2],[47,2],[42,2],[47,2],[50,2],[47,2],[42,2]]
    },
    {
      id: 'cl_14_swanlake', name: 'Swan Lake Theme', artist: 'Tchaikovsky', bpm: 102, dur: 58, inst: 'strings',
      mel: [[76,2],[69,.5],[71,.5],[72,.5],[74,.5],[76,1.5],[72,.5],[76,1.5],[72,.5],[76,1.5],[72,.5],[69,1],[72,1],[69,1],[64,1],[69,2]],
      bass: [[45,2],[52,2],[48,2],[45,2],[41,2],[40,2],[45,4]]
    },
    {
      id: 'cl_15_sugarplum', name: 'Dance of the Sugar Plum Fairy', artist: 'Tchaikovsky', bpm: 118, dur: 58, inst: 'celesta',
      mel: [[0,1],[79,.5],[76,.5],[79,1],[78,1],[75,1],[76,1],[74,.5],[74,.5],[74,1],[73,.5],[73,.5],[73,1],[72,.5],[72,.5],[72,1],[71,.5],[76,.5],[72,.5],[76,.5],[71,2]],
      bass: [[40,2],[47,2],[40,2],[47,2],[45,2],[40,2],[47,2],[40,2]]
    },
    {
      id: 'cl_16_1812', name: '1812 Overture Finale', artist: 'Tchaikovsky', bpm: 138, dur: 58, inst: 'brass',
      mel: [[72,1],[72,1],[74,1],[76,1],[76,1.5],[74,.5],[72,1],[67,1],[69,1],[71,1],[72,2],[76,1],[77,1],[79,2],[77,1],[76,1],[74,1],[72,1],[74,2],[72,2]],
      bass: [[48,2],[43,2],[48,2],[43,2],[45,2],[43,2],[48,2],[41,2],[43,2],[48,2]]
    },
    {
      id: 'cl_17_hungarian', name: 'Hungarian Dance No. 5', artist: 'Brahms', bpm: 136, dur: 58, inst: 'strings',
      mel: [[62,1.5],[67,.5],[70,1.5],[67,.5],[66,1.5],[67,.5],[69,1],[67,1],[65,1],[63,1],[62,2],[67,1.5],[70,.5],[74,1.5],[70,.5],[69,1],[67,1],[66,1],[67,2]],
      bass: [[43,1],[50,1],[43,1],[50,1],[38,1],[45,1],[43,1],[50,1],[48,1],[43,1],[38,2],[43,1],[50,1],[43,1],[50,1],[38,2],[43,2]]
    },
    {
      id: 'cl_18_williamtell', name: 'William Tell Overture', artist: 'Rossini', bpm: 156, dur: 58, inst: 'brass',
      mel: [[64,.5],[64,.5],[64,1],[64,.5],[64,.5],[64,1],[64,.5],[64,.5],[69,1],[71,1],[73,1],[64,.5],[64,.5],[64,1],[64,.5],[64,.5],[69,1],[73,1],[71,.5],[68,.5],[64,2]],
      bass: [[45,1],[52,1],[45,1],[52,1],[45,1],[52,1],[40,1],[47,1],[45,1],[52,1],[45,1],[52,1],[40,2],[45,2]]
    },
    {
      id: 'cl_19_clair', name: 'Clair de Lune', artist: 'Debussy', bpm: 84, dur: 58, inst: 'piano',
      mel: [[0,1],[77,1.5],[73,1.5],[70,1],[73,1],[70,1],[68,1.5],[70,1.5],[68,1],[65,2],[73,1.5],[70,1.5],[68,1],[70,1],[68,1],[65,1.5],[68,1.5],[65,2]],
      bass: [[49,3],[53,3],[44,3],[49,3],[46,3],[51,3],[44,3],[49,3]]
    },
    {
      id: 'cl_20_nocturne', name: 'Nocturne Op. 9 No. 2', artist: 'Chopin', bpm: 90, dur: 58, inst: 'piano',
      mel: [[58,1],[67,2],[65,.5],[67,.5],[65,1],[63,2],[58,1],[72,2],[70,1],[67,2],[63,1],[68,2],[67,.5],[65,.5],[63,1],[62,1],[63,2]],
      bass: [[39,1],[51,1],[55,1],[39,1],[51,1],[55,1],[44,1],[51,1],[56,1],[46,1],[53,1],[58,1],[39,3]]
    }
  ];

  // ---- Synthesize any Classical Song to a real seekable WAV Blob URL ----
  const classicalUrlCache = new Map();

  function midiToHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function encodeWavBlob(audioBuffer) {
    const ch = audioBuffer.getChannelData(0);
    const sr = audioBuffer.sampleRate;
    const len = ch.length;
    const buf = new ArrayBuffer(44 + len * 2);
    const v = new DataView(buf);
    const ws = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true);
    ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    ws(36, 'data'); v.setUint32(40, len * 2, true);
    let o = 44;
    for (let i = 0; i < len; i++) {
      let s = Math.max(-1, Math.min(1, ch[i]));
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  async function renderClassicalUrl(song) {
    if (classicalUrlCache.has(song.id)) return classicalUrlCache.get(song.id);
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return '';
    const sr = 22050;
    const dur = song.dur || 58;
    const ctx = new OAC(1, Math.floor(sr * dur), sr);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.75, 0);
    master.gain.setValueAtTime(0.75, Math.max(1, dur - 3));
    master.gain.linearRampToValueAtTime(0.001, dur);
    master.connect(ctx.destination);

    // Subtle lush delay/reverb tail for realistic acoustic warmth
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.14;
    const fb = ctx.createGain(); fb.gain.value = 0.24;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    delay.connect(fb); fb.connect(delay);
    delay.connect(wet); wet.connect(master);

    const spb = 60 / song.bpm;

    function playVoice(midi, t0, d, vol, isBass, inst) {
      if (!midi || t0 >= dur - 0.1) return;
      const f = midiToHz(midi);
      const end = Math.min(dur, t0 + d + (inst === 'piano' || inst === 'celesta' ? 0.35 : 0.15));
      const g = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';

      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();

      if (inst === 'piano') {
        o1.type = 'triangle'; o2.type = 'sine';
        o1.frequency.value = f; o2.frequency.value = f * 2;
        flt.frequency.setValueAtTime(Math.min(5000, f * 5), t0);
        flt.frequency.exponentialRampToValueAtTime(Math.max(400, f * 1.4), end);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(vol * 0.28, t0 + Math.min(d, 0.45));
        g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else if (inst === 'strings') {
        o1.type = 'sawtooth'; o2.type = 'triangle';
        o1.frequency.value = f; o2.frequency.value = f * 1.003;
        flt.frequency.value = isBass ? 650 : 2100;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol * 0.85, t0 + Math.min(0.07, d * 0.35));
        g.gain.setValueAtTime(vol * 0.72, Math.max(t0 + 0.08, end - 0.12));
        g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else if (inst === 'organ') {
        o1.type = 'sawtooth'; o2.type = 'square';
        o1.frequency.value = f; o2.frequency.value = f * 2;
        flt.frequency.value = isBass ? 500 : 1800;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol * 0.65, t0 + 0.02);
        g.gain.setValueAtTime(vol * 0.6, Math.max(t0 + 0.03, end - 0.08));
        g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else if (inst === 'celesta') {
        o1.type = 'sine'; o2.type = 'triangle';
        o1.frequency.value = f; o2.frequency.value = f * 3;
        flt.frequency.value = 4200;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol * 0.9, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, end);
      } else { // brass
        o1.type = 'sawtooth'; o2.type = 'sawtooth';
        o1.frequency.value = f; o2.frequency.value = f * 1.004;
        flt.frequency.setValueAtTime(isBass ? 450 : 1600, t0);
        flt.frequency.linearRampToValueAtTime(isBass ? 700 : 2800, t0 + 0.08);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol * 0.78, t0 + 0.03);
        g.gain.setValueAtTime(vol * 0.65, Math.max(t0 + 0.04, end - 0.08));
        g.gain.exponentialRampToValueAtTime(0.0001, end);
      }

      const g2 = ctx.createGain(); g2.gain.value = inst === 'celesta' ? 0.22 : 0.35;
      o1.connect(flt); o2.connect(g2); g2.connect(flt);
      flt.connect(g); g.connect(master); g.connect(delay);
      o1.start(t0); o2.start(t0);
      o1.stop(end + 0.02); o2.stop(end + 0.02);
    }

    // Schedule melody loop with subtle musical octave/dynamic variation across sections
    let t = 0.25, pass = 0;
    while (t < dur - 0.5) {
      const octShift = (pass % 4 === 2) ? 12 : 0;
      const dyn = (pass % 4 === 1) ? 0.9 : (pass % 4 === 2 ? 1.05 : 1.0);
      for (const [m, b] of song.mel) {
        if (t >= dur - 0.4) break;
        const d = b * spb;
        if (m > 0) playVoice(m + (m + octShift <= 92 ? octShift : 0), t, d * 0.94, 0.28 * dyn, false, song.inst);
        t += d;
      }
      pass++;
    }

    // Schedule bass accompaniment
    t = 0.25;
    while (t < dur - 0.5) {
      for (const [m, b] of song.bass) {
        if (t >= dur - 0.4) break;
        const d = b * spb;
        if (m > 0) playVoice(m, t, d * 0.92, 0.20, true, song.inst);
        t += d;
      }
    }

    const rendered = await ctx.startRendering();
    const blob = encodeWavBlob(rendered);
    const url = URL.createObjectURL(blob);
    classicalUrlCache.set(song.id, url);
    return url;
  }

  // ---- IndexedDB Storage for User-Uploaded Audio Files ----
  const IDB_NAME = 'ug_beatbash_audio_v1';
  function openAudioDB() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains('files')) {
            req.result.createObjectStore('files');
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (e) { reject(e); }
    });
  }
  async function saveUserAudio(key, blob) {
    try {
      const db = await openAudioDB();
      await new Promise((res, rej) => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put(blob, key);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    } catch (_) {}
  }
  async function loadUserAudio(key) {
    try {
      const db = await openAudioDB();
      return await new Promise((res, rej) => {
        const tx = db.transaction('files', 'readonly');
        const r = tx.objectStore('files').get(key);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
    } catch (_) { return null; }
  }
  async function deleteUserAudio(key) {
    try {
      const db = await openAudioDB();
      await new Promise(res => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').delete(key);
        tx.oncomplete = () => res();
        tx.onerror = () => res();
      });
    } catch (_) {}
  }

  const userBlobUrlCache = new Map();
  async function resolveSongSrc(songMeta) {
    if (!songMeta) return '';
    if (songMeta.kind === 'real') return songMeta.src;
    if (songMeta.kind === 'classical') {
      const cl = CLASSICAL_SONGS.find(c => c.id === songMeta.id);
      return cl ? await renderClassicalUrl(cl) : '';
    }
    if (songMeta.kind === 'file') {
      if (songMeta.blobUrl) return songMeta.blobUrl;
      if (userBlobUrlCache.has(songMeta.id)) return userBlobUrlCache.get(songMeta.id);
      const blob = await loadUserAudio(songMeta.id);
      if (blob) {
        const u = URL.createObjectURL(blob);
        userBlobUrlCache.set(songMeta.id, u);
        return u;
      }
      return '';
    }
    return songMeta.src || '';
  }

  window.BeatBashSongs = {
    REAL_INSTRUMENTALS,
    CLASSICAL_SONGS,
    resolveSongSrc,
    saveUserAudio,
    loadUserAudio,
    deleteUserAudio,
    setUserBlobUrl: (id, url) => userBlobUrlCache.set(id, url)
  };
})();
