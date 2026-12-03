// Reemplazo de server.js: sincroniza panel y overlays con Firebase Realtime Database.
(function () {
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const db = firebase.database();
  const R = p => db.ref('overlay/' + p);

  const defaults = () => ({
    headline: {
      visible: false, tagVisible: true, tag: 'CUATRO CAÑADAS', tagDot: true, showTime: true, timeFmt: '24',
      liveVisible: true, liveText: 'EN VIVO', tagScale: 150, textAnim: 'push',
      title: 'TITULAR DE ÚLTIMA HORA', subtitle: 'Subtítulo o detalle de la noticia',
      logo: '', logoVisible: true, logoSide: 'tr', logoSize: 160, logoMargin: 30, logoAnim: 'none',
      design: 'cs',
      cs: {
        font: 'Oswald', fontCustom: '', titleSize: 72, titleColor: '#111111', uppercase: true,
        subSize: 34, subColor: '#5a5a5a',
        tagBg: '#dc2626', tagColor: '#ffffff', liveDot: '#ef4444',
        clockBg: '#1f1f1f', clockColor: '#ffffff',
        bottom: 40, anim: 'rise', animSec: 1.4,
        width: 1920, align: 'left', side: 0,
        tagPos: 'edge', tagMargin: 40,
        shine: true, shineSec: 5
      },
      style: {
        font: 'Oswald', fontCustom: '', titleSize: 64, subSize: 34,
        titleColor: '#ffffff', subColor: '#111111',
        bg: '#15803d', bgOpacity: 95, accent: '#ffcc00',
        tagBg: '#000000', tagColor: '#ffffff', dotColor: '#ef4444',
        align: 'left', bottom: 80, side: 60, width: 1300, radius: 6,
        subBg: '#e5e7eb', subBgOpacity: 95, clockBg: '#000000', clockColor: '#ffffff',
        uppercase: true, anim: 'slide'
      }
    },
    score: {
      visible: false, title: '', venue: '', period: '1ER TIEMPO',
      pens: { show: false, home: [], away: [] },
      final: { show: false, label: 'RESULTADO FINAL' },
      home: { name: 'LOCAL', short: 'LOC', logo: '', color: '#1d4ed8', score: 0 },
      away: { name: 'VISITANTE', short: 'VIS', logo: '', color: '#dc2626', score: 0 },
      style: {
        font: 'Oswald', fontCustom: '', bg: '#000000', bgOpacity: 50, textColor: '#ffffff',
        scoreBg: '#ffffff', scoreColor: '#111827', timeBg: '#fde047', timeBg2: '#d97706', timeGrad: 'v', timeColor: '#111827',
        showInfo: true, infoPos: 'below', infoBg: '#14532d', infoBg2: '#22c55e', infoColor: '#ffffff',
        widthAuto: true, widthPx: 1000,
        position: 'top-left', scale: 100, margin: 40,
        useShort: false, showClock: true, showPeriod: true, goalFlash: true,
        finalBg: '#000000', finalBgOpacity: 65, finalScale: 100,
        goalOpacity: 70, goalScale: 100
      }
    },
    clock: { running: false, base: 0, startedAt: 0, dir: 'up' },
    presets: []
  });

  function merge(a, b) {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }
  const clean = o => JSON.parse(JSON.stringify(o)); // quita undefined (Firebase no los acepta)
  const asArr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);

  // ----- estado local armado con 5 nodos: headline, score, clock, presets, logos
  const raw = {}, got = {};
  let offset = 0, ready = false, listeners = [], last = null;
  const lastLogo = { hl: '', home: '', away: '' };
  const NODES = ['headline', 'score', 'clock', 'presets', 'logos'];

  function compose() {
    const s = defaults();
    if (raw.headline) merge(s.headline, raw.headline);
    if (raw.score) merge(s.score, raw.score);
    if (raw.clock) merge(s.clock, raw.clock);
    s.presets = asArr(raw.presets);
    ['home', 'away'].forEach(k => { s.score.pens[k] = asArr(s.score.pens[k]); });
    const lg = raw.logos || {};
    s.headline.logo = lg.hl || ''; s.score.home.logo = lg.home || ''; s.score.away.logo = lg.away || '';
    lastLogo.hl = s.headline.logo; lastLogo.home = s.score.home.logo; lastLogo.away = s.score.away.logo;
    { const mp = { left: 'tl', right: 'tr' }; if (mp[s.headline.logoSide]) s.headline.logoSide = mp[s.headline.logoSide]; }
    // posición del logo: si todavía no se movió, usa el margen que ya tenías
    ['logoX', 'logoY'].forEach(k => { if (s.headline[k] == null) s.headline[k] = s.headline.logoMargin; });
    s.serverNow = Date.now() + offset;
    return s;
  }
  function emit() {
    if (!ready) return;
    last = compose();
    listeners.forEach(f => { try { f(JSON.parse(JSON.stringify(last))); } catch (e) { console.error(e); } });
  }
  // solo se conecta a los datos cuando alguien los pide (así overlay.html no descarga todo dos veces)
  let started = false;
  function start() {
    if (started) return; started = true;
    db.ref('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
    NODES.forEach(n => R(n).on('value', s => {
      raw[n] = s.val(); got[n] = true;
      if (!ready && NODES.every(x => got[x])) ready = true;
      emit();
    }, err => console.error('Firebase:', err)));
  }

  const isEmpty = () => !raw.headline && !raw.score;

  // ----- escritura
  function save(sec, obj) {
    obj = clean(obj);
    const ps = [];
    const put = (key, val) => { if ((val || '') !== lastLogo[key]) { lastLogo[key] = val || ''; ps.push(R('logos/' + key).set(val || '')); } };
    if (sec === 'headline') { put('hl', obj.logo); delete obj.logo; }
    if (sec === 'score') { put('home', obj.home.logo); put('away', obj.away.logo); delete obj.home.logo; delete obj.away.logo; }
    ps.push(R(sec).set(obj));
    return Promise.all(ps);
  }
  const clockNow = c => { let t = c.base; if (c.running) { const d = (Date.now() + offset - c.startedAt) / 1000; t += c.dir === 'down' ? -d : d; } return Math.max(0, t); };
  function clockAction(action, value) {
    const c = clean((last || compose()).clock), now = Date.now() + offset;
    if (action === 'start') { if (!c.running) { c.running = true; c.startedAt = now; } }
    else if (action === 'pause') { if (c.running) { c.base = clockNow(c); c.running = false; } }
    else if (action === 'reset') { c.base = 0; c.running = false; c.startedAt = now; }
    else if (action === 'set') { c.base = Math.max(0, +value || 0); c.startedAt = now; }
    else if (action === 'add') { c.base = Math.max(0, clockNow(c) + (+value || 0)); c.startedAt = now; }
    else if (action === 'dir') { c.base = clockNow(c); c.startedAt = now; c.dir = value === 'down' ? 'down' : 'up'; }
    return R('clock').set(c);
  }
  function resetDefaults(section) {
    const d = defaults(), s = clean((last || compose()));
    if (section === 'headline') {
      s.headline.style = d.headline.style; s.headline.cs = d.headline.cs;
      ['tagDot', 'showTime', 'timeFmt', 'logoVisible', 'logoSide', 'logoSize', 'logoMargin', 'logoAnim', 'liveVisible', 'tagScale', 'textAnim'].forEach(k => { s.headline[k] = d.headline[k]; });
      s.headline.logoX = s.headline.logoY = d.headline.logoMargin;
      return save('headline', s.headline);
    }
    if (section === 'score') { s.score.style = d.score.style; return save('score', s.score); }
  }
  // carga estado.json (el que ya tenías) en la base de datos
  async function importState(url) {
    const j = await (await fetch(url || 'estado.json', { cache: 'no-store' })).json();
    const s = defaults(); merge(s, j);
    s.clock.running = false;
    await save('headline', s.headline); await save('score', s.score);
    await R('clock').set(clean(s.clock)); await R('presets').set(clean(s.presets));
  }

  window.OV = {
    defaults, merge,
    now: () => Date.now() + offset,
    subscribe(f) { start(); listeners.push(f); if (ready) f(JSON.parse(JSON.stringify(last || compose()))); },
    isEmpty, isReady: () => ready,
    onConnection(f) { db.ref('.info/connected').on('value', s => f(!!s.val())); },
    save, clockAction, resetDefaults, importState,
    watch(path, f) { R(path).on('value', s => f(s.val())); },
    // biblioteca de equipos y partidos (solo la usa el panel; los overlays no la descargan)
    newId: () => db.ref().push().key,
    libSet: (path, val) => val == null ? R(path).remove() : R(path).set(clean(val)),
    setOutput: size => R('output').set({ size }),
    // sesión (solo el panel)
    onAuth(f) { firebase.auth().onAuthStateChanged(f); },
    login: (email, pw) => firebase.auth().signInWithEmailAndPassword(email, pw),
    logout: () => firebase.auth().signOut()
  };
})();
