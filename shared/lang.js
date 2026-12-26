/* Thai / English, switched live. Every game is written in English; Lang([[en, th], ...]) in its head gives the Thai.
   Text is translated where it is shown (page text, labels, canvas text), so game code and saves stay in English.
   {0} {1} in an entry stand for whatever the game puts there. */
(() => {
  const KEY = 'thira-lang', ATTR = ['aria-label', 'title', 'placeholder', 'alt'], LET = /[A-Za-z]{2}/;
  let lang = 'en', exact = new Map(), low = new Map(), tpl = [], frag = null, cache = new Map(), ready = false, name = '';
  try { if (localStorage.getItem(KEY) === 'th') lang = 'th'; } catch (e) {}
  /* a link can choose: ?lang=th or ?lang=en, and the choice stays */
  const ask = new URLSearchParams(location.search).get('lang');
  if (ask === 'th' || ask === 'en') { lang = ask; try { localStorage.setItem(KEY, ask); } catch (e) {} }
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const misses = new Set();
  function load(list) {
    const fr = [];
    if (list[0] && list[0][0] === list[0][1]) name = list[0][0].replace(/\s+/g, '').toLowerCase();
    for (const [en, th] of list) {
      const k = en.replace(/\s+/g, ' ');
      if (/\{\d\}/.test(k)) {
        const ids = [], solid = k.replace(/\{\d\}/g, '').replace(/[^A-Za-z]/g, '').length;
        const src = k.split(/(\{\d\})/).map((p) => (/^\{\d\}$/.test(p) ? (ids.push(p), solid > 2 ? '(.*?)' : '([\\d.,:+\\-−/%]*)') : esc(p).replace(/ /g, '\\s+'))).join('');
        tpl.push([new RegExp('^' + src + '$', 's'), th, ids, solid]);
      } else {
        if (!exact.has(k)) exact.set(k, th);
        if (!low.has(k.toLowerCase())) low.set(k.toLowerCase(), th);
        if (k.trim().length > 1) fr.push(k);
      }
    }
    tpl.sort((a, b) => b[3] - a[3]);
    fr.sort((a, b) => b.length - a.length);
    const L = '(?<![A-Za-z])', R = '(?![A-Za-z])';
    frag = fr.length ? new RegExp(fr.map((k) => (/^[A-Za-z]/.test(k) ? L : '') + esc(k) + (/[A-Za-z]$/.test(k) ? R : '')).join('|'), 'g') : null;
    cache.clear();
  }
  function core(s, deep) {
    if (!LET.test(s) && !exact.has(s)) return s;
    if (exact.has(s)) return exact.get(s);
    if (deep < 5) for (const [re, th, ids] of tpl) {
      const m = re.exec(s);
      if (m) return th.replace(/\{\d\}/g, (h) => { const i = ids.indexOf(h); return i < 0 ? '' : trim(m[i + 1], deep + 1); });
    }
    if (low.has(s.toLowerCase())) return low.get(s.toLowerCase());
    const out = frag ? s.replace(frag, (k) => exact.get(k)) : s;
    if (/[a-z]{3}/.test(out)) misses.size < 400 && misses.add(s);
    return out;
  }
  function trim(s, deep) {
    if (exact.has(s)) return exact.get(s);
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    return m[1] + core(m[2].replace(/\s+/g, ' '), deep) + m[3];
  }
  function tr(s) {
    if (lang === 'en' || typeof s !== 'string' || !s) return s;
    let v = cache.get(s);
    if (v === undefined) { if (cache.size > 3000) cache.clear(); cache.set(s, (v = trim(s, 0))); }
    return v;
  }

  /* page text: remember the English of every node, show the translation */
  const src = new WeakMap(), skip = (e) => !e || /^(SCRIPT|STYLE|TEXTAREA)$/i.test(e.tagName) || (e.closest && (e.closest('[data-nolang]') || name && named(e)));
  /* the title of the game keeps its own name, also when it is set on two lines */
  const flat = (s) => s.replace(/\s+/g, '').toLowerCase(), named = (e) => { const h = e.closest('h1'); return h && flat(h.textContent) === name; };
  function text(n) {
    const o = src.get(n), d = n.data;
    if (!o || (d !== o[1] && d !== o[0])) { if (lang === 'en' || skip(n.parentElement)) return void src.delete(n); src.set(n, [d, d]); }
    const e = src.get(n), v = tr(e[0]);
    e[1] = v;
    if (n.data !== v) n.data = v;
  }
  function attrs(el) {
    if (el.dataset && el.dataset.nolang !== undefined) return;
    for (const a of ATTR) {
      if (!el.hasAttribute(a)) continue;
      const d = el.getAttribute(a), all = src.get(el) || {}, o = all[a];
      if (!o || (d !== o[1] && d !== o[0])) { if (lang === 'en') { delete all[a]; continue; } all[a] = [d, d]; src.set(el, all); }
      const e = all[a], v = tr(e[0]);
      e[1] = v;
      if (d !== v) el.setAttribute(a, v);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || skip(root)) return;
    attrs(root);
    const w = document.createTreeWalker(root, 5, { acceptNode: (n) => (n.nodeType === 1 && (/^(SCRIPT|STYLE|TEXTAREA)$/i.test(n.tagName) || n.dataset && n.dataset.nolang !== undefined) ? 2 : 1) });
    while (w.nextNode()) w.currentNode.nodeType === 3 ? text(w.currentNode) : attrs(w.currentNode);
  }
  const eye = new MutationObserver((l) => {
    if (lang === 'en') return;
    for (const m of l) m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'characterData' ? text(m.target) : attrs(m.target);
  });

  /* canvas text and dialogs */
  for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) if (C)
    for (const f of ['fillText', 'strokeText', 'measureText']) {
      const o = C.prototype[f];
      C.prototype[f] = function (s, ...a) { return o.call(this, lang === 'en' ? s : tr(typeof s === 'number' ? s : String(s)), ...a); };
    }
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f]; window[f] = (s, ...a) => o.call(window, tr(s), ...a); }

  /* the button */
  const btns = new Set();
  const label = (b) => { b.textContent = lang === 'en' ? 'ไทย' : 'EN'; b.lang = lang === 'en' ? 'th' : 'en'; b.title = b.ariaLabel = lang === 'en' ? 'เปลี่ยนเป็นภาษาไทย' : 'Switch to English'; };
  function button(css) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.nolang = ''; b.className = 'langbtn'; b.style.cssText = css || '';
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'touchend', 'keydown']) b.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    b.onclick = (e) => { e.stopPropagation(); set(lang === 'en' ? 'th' : 'en'); b.blur(); };
    label(b); btns.add(b);
    return b;
  }
  function set(l) {
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    cache.clear();
    document.documentElement.lang = l;
    if (document.body) walk(document.body);
    btns.forEach((b) => (b.isConnected ? label(b) : btns.delete(b)));
    dispatchEvent(new Event('langchange'));
    /* games that paint text once repaint when the window changes size, or when their fonts arrive */
    const again = () => dispatchEvent(new Event('resize'));
    again();
    if (document.fonts) document.fonts.ready.then(again);
  }
  function home(h) {
    if (h.dataset.lang) return;
    h.dataset.lang = 1;
    const s = getComputedStyle(h), fix = /fixed|absolute/.test(s.position), b = button();
    if (fix) {
      h.after(b);
      const put = () => { if (!h.isConnected) return; const p = b.style; p.position = s.position; p.zIndex = s.zIndex; p.bottom = 'auto'; if (!h.offsetWidth) { p.left = 'auto'; p.right = '16px'; p.top = '14px'; return; } p.left = h.offsetLeft + h.offsetWidth + 8 + 'px'; p.top = h.offsetTop + (h.offsetHeight - b.offsetHeight) / 2 + 'px'; p.right = 'auto'; };
      put(); new ResizeObserver(put).observe(h); addEventListener('resize', put);
    } else {
      const w = document.createElement('span');
      w.style.cssText = 'display:inline-flex;align-items:center;gap:8px;pointer-events:auto;align-self:' + s.alignSelf + ';justify-self:' + s.justifySelf;
      h.before(w); w.append(h, b);
    }
  }
  function place() {
    const css = document.createElement('style');
    css.textContent = '.langbtn{all:unset;box-sizing:border-box;cursor:pointer;pointer-events:auto;font:600 13px/1 system-ui,"Leelawadee UI",Tahoma,sans-serif!important;padding:7px 10px;border-radius:99px;background:rgba(10,14,22,.62);color:#fff;flex:none;white-space:nowrap;letter-spacing:0;text-shadow:none;text-transform:none;user-select:none;-webkit-user-select:none}.langbtn:hover{background:rgba(10,14,22,.85)}.langbtn:focus-visible{outline:2px solid #fff;outline-offset:2px}';
    document.head.append(css);
    const go = () => {
      document.querySelectorAll('a[href="../../"]').forEach(home);
      document.querySelectorAll('[data-langslot]').forEach((e) => { if (!e.firstElementChild) e.append(button()); });
    };
    const cfg = Lang.at || [];
    for (const [sel, css2] of cfg) document.querySelectorAll(sel).forEach((e) => {
      /* no style given: a panel, where the button follows the last one already there */
      const l = !css2 && [...e.querySelectorAll('button')].pop();
      l ? l.after(button('align-self:center;justify-self:center;width:max-content;margin:0 10px;vertical-align:middle')) : e.append(button(css2));
    });
    go();
    if (Lang.live) new MutationObserver(go).observe(document.body, { childList: true, subtree: true });
  }
  function start() {
    if (ready) return;
    ready = true;
    document.documentElement.lang = lang;
    eye.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    if (lang === 'th') walk(document.body);
    place();
  }
  const Lang = (window.Lang = (list, opt = {}) => { load(list); Object.assign(Lang, opt); });
  Object.assign(Lang, { tr, set, misses });
  Object.defineProperty(Lang, 'now', { get: () => lang });
  /* watch from the first piece of page, so nothing flashes in English */
  const early = new MutationObserver(() => { if (document.body) { early.disconnect(); if (lang === 'th') { eye.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); walk(document.body); } } });
  early.observe(document.documentElement, { childList: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
