/* 올케어 화면 사전 — 영어 낱말을 길게 누르면 바로 뜻(문법 파이널·다른 화면에 붙여 쓰는 모듈)
   같은 폴더의 lex.json(tools/lex.py가 만든 G·P·I·F·IRR + 12-13 C·X)을 처음에 한 번 받아 둔다.
   C = 시험범위 어구 [지문, 영어 어구, 해석], X = 원형 → [[C 번호, 본문 꼴]] — 사전 창 「시험범위」(그 낱말이 나온 어구 + 해석).
   지문 키: 가장 가까운 [data-pk] → 문장 카드 [data-sid] 앞부분(문법 파이널 01-3 → 01) → 주소 #p-지문 → '' 순.
   길게 누르기(480ms) 뒤에 오는 클릭은 막는다(짧게 누르기 = 원래 기능, 예: 문법 설명). */
(function () {
  'use strict';
  let LEX = null, loading = null;
  const VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';   // <script src="dict.js?v=1209"> → lex.json?v=1209 (사전을 고치면 v를 바꿔 새로 받게)
  const load = () => loading || (loading = fetch('lex.json' + (VER ? '?' + VER : ''), {cache: 'force-cache'}).then(r => r.ok ? r.json() : null).then(j => (LEX = j)).catch(() => null));
  setTimeout(load, 1200);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const css = `.adict{position:fixed;z-index:9999;background:var(--card,#fff);color:var(--ink,#1b1d21);border:2px solid #1F4E79;border-radius:12px;padding:9px 12px 8px;box-shadow:0 6px 18px rgba(0,0,0,.22);width:min(360px,calc(100vw - 16px));font:14.5px/1.5 var(--kr,"Nanum Gothic",sans-serif);max-height:60vh;overflow:auto;text-align:left}
.adict .dh{display:flex;align-items:baseline;gap:6px;margin-bottom:3px}
.adict .dh b{font-family:var(--en,"Times New Roman",serif);font-size:19px}
.adict .dh .lm{font-family:var(--en,"Times New Roman",serif);font-size:14px;color:var(--mute,#71767e)}
.adict .dh .sp{flex:1}
.adict .dh button{font:inherit;font-size:15px;color:var(--mute,#71767e);padding:0 4px;align-self:center;background:none;border:0;cursor:pointer}
.adict .dh button.say{color:#1F4E79;font-size:13px;border:1.5px solid #1F4E79;border-radius:999px;padding:0 7px}
.adict .dr{display:flex;gap:7px;align-items:baseline;margin:3px 0}
.adict .dt{flex:none;font:800 11.5px var(--kr,sans-serif);color:#A3122A;border:1.5px solid #A3122A;border-radius:6px;padding:0 5px;white-space:nowrap}
.adict .dt.g{color:var(--ink2,#454a52);border-color:var(--line,#d9dce1)}
.adict .dt.i{color:#9A6B00;border-color:#9A6B00}
.adict .ds{font-size:13.5px;color:var(--ink2,#454a52);margin:1px 0 1px 2px}
.adict .ds .q,.adict i{font-family:var(--en,"Times New Roman",serif);font-style:italic}
.adict .nm{color:var(--mute,#71767e)}
.adict .dt.x{color:#4E2A84;border-color:#4E2A84}
.adict .xn{font-size:12.5px;color:var(--mute,#71767e)}
.adict .dx{margin:3px 0 5px 4px;font-size:14px;line-height:1.45}
.adict .dx .xp{font:800 10.5px var(--kr,sans-serif);color:#4E2A84;border:1px solid #CFC3E3;border-radius:5px;padding:0 4px;margin-right:5px;white-space:nowrap}
.adict .dx.here .xp{color:#fff;background:#4E2A84;border-color:#4E2A84}
.adict .dx .xe{font-family:var(--en,"Times New Roman",serif)}
.adict .dx .xe b{color:#A3122A}
.adict .dx .xk{display:block;color:var(--ink2,#454a52);font-size:12.5px;margin-left:2px}
.adict .dxm{font-size:12.5px;color:#4E2A84;font-weight:800;cursor:pointer;margin:2px 0 5px 4px}
.adict .dl{margin-top:6px;padding-top:5px;border-top:1px dashed var(--line,#d9dce1);font-size:12px;color:var(--mute,#71767e);display:flex;gap:10px;align-items:center}
.adict .dl a{font-weight:800;text-decoration:none}
.adict .dl a.nv{color:#03A94D}.adict .dl a.dm{color:#1F5FA8}
@media (hover:none){.en,.sen,.e{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}}`;
  const st0 = document.createElement('style'); st0.textContent = css; document.head.appendChild(st0);

  function wordAt(x, y) {
    let node, off;
    if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (!r) return null; node = r.startContainer; off = r.startOffset; }
    else if (document.caretPositionFromPoint) { const r = document.caretPositionFromPoint(x, y); if (!r) return null; node = r.offsetNode; off = r.offset; }
    if (!node || node.nodeType !== 3) return null;
    const t = node.textContent, W = /[A-Za-z'’-]/;
    let a = off, b = off;
    while (a > 0 && W.test(t[a - 1])) a--;
    while (b < t.length && W.test(t[b])) b++;
    // 문법 파이널은 낱말 하나가 span 하나 — 붙임표·아포스트로피로 이어진 옆 span까지 잇는다
    let w = t.slice(a, b);
    const el = node.parentElement;
    if (el && el.classList.contains('w')) {
      let p = el.previousSibling, n = el.nextSibling;
      while (p && /^['’-]$/.test(p.textContent) && p.previousSibling && /^[A-Za-z]/.test(p.previousSibling.textContent || '')) { w = p.previousSibling.textContent + p.textContent + w; p = p.previousSibling.previousSibling; }
      while (n && /^['’-]$/.test(n.textContent) && n.nextSibling && /^[A-Za-z]/.test(n.nextSibling.textContent || '')) { w = w + n.textContent + n.nextSibling.textContent; n = n.nextSibling.nextSibling; }
    }
    w = w.replace(/^['’-]+|['’-]+$/g, '').replace(/’/g, "'");
    return w ? {w, node} : null;
  }
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&');
  function wrx(x) {
    const lx = x.toLowerCase();
    if (lx === 'be') return '(?:be|is|are|was|were|been|being|am)';
    if (lx === 'a' || lx === 'an') return '(?:a|an|another|one|the|this|that)';
    const b = reEsc(x); let r;
    if (/e$/.test(x)) r = b.slice(0, -1) + '(?:e|es|ed|ing|er|est)';
    else if (/[^aeiou]y$/.test(x)) r = b.slice(0, -1) + '(?:y|ies|ied|ying|ier|iest)';
    else r = b + (/[bdgklmnprt]$/.test(x) ? '(?:' + reEsc(x.slice(-1)) + ')?' : '') + '(?:s|es|ed|d|ing|er|est)?';
    const irr = (LEX && LEX.IRR || {})[lx];
    return irr ? '(?:' + r + '|' + irr + ')' : r;
  }
  function prx(part) {
    let ws = part.split(/\s+/).filter(w => w && !/^(a|an|the)$/i.test(w)); if (!ws.length) ws = part.split(/\s+/);
    const J = '\\s+(?:\\w+\\s+){0,3}?';
    if (ws.length > 1 && ws[0].toLowerCase() === 'be') return '(?:' + wrx('be') + J + ')?' + ws.slice(1).map(wrx).join(J);
    return ws.map(wrx).join(J);
  }
  const IRX = new Map();
  function idiomRx(parts) { const k = parts.join('|'); if (!IRX.has(k)) { try { IRX.set(k, new RegExp('\\b' + parts.map(p => '(?:' + prx(p) + ')').join('\\b(?:\\W+\\w+){0,12}?\\W+') + '\\b', 'gi')); } catch (e) { IRX.set(k, null); } } return IRX.get(k); }
  function pkOf(node) {
    const el = node && node.parentElement;
    const a = el && el.closest('[data-pk]'); if (a) return a.dataset.pk;
    const sc = el && el.closest('[data-sid]'); if (sc && sc.dataset.sid.includes('-')) return sc.dataset.sid.split('-')[0];   // 문법 파이널 문장 카드 01-3 · T1-2
    const m = /^#p-([^&]+)/.exec(location.hash); if (m) return decodeURIComponent(m[1]);
    return '';
  }
  function info(word, pk, node) {
    const o = {lm: '', ctx: null, gen: '', idi: [], parts: null, neg: false, key: '', lmx: ''};
    if (!LEX) return o;
    let raw = word.toLowerCase();
    const NEG = {"won't": 'will', "can't": 'can', "shan't": 'shall'};
    if (/n't$/.test(raw)) o.neg = true;
    if (NEG[raw]) raw = NEG[raw];
    const key = LEX.G[raw] ? raw : raw.replace(/'s$/, '').replace(/'.*$/, '');
    const lm = LEX.F[key] || key;
    if (lm !== key) o.lm = lm;
    o.key = key; o.lmx = lm;
    const P = LEX.P[pk] || {};
    const inPassage = !!(node && node.parentElement && node.parentElement.closest('.en, .sen'));
    o.ctx = P[key] || (inPassage ? P[lm] : null) || null;
    o.gen = (key !== lm && LEX.G[key]) || LEX.G[lm] || LEX.G[key] || '';
    if (!o.ctx && !o.gen && /-/.test(key)) o.parts = key.split('-').filter(Boolean).map(p => [p, LEX.G[LEX.F[p] || p] || LEX.G[p] || '']).filter(x => x[1]);
    const box = node && node.parentElement && (node.parentElement.closest('.en, .sen, .e, p, li, .cl') || node.parentElement);
    const text = box ? box.textContent : '';
    const wre = new RegExp('\\b' + reEsc(word) + '\\b', 'i');
    const own = parts => parts.join(' ').split(/\s+/).some(x => x && new RegExp('^(?:' + wrx(x) + ')$', 'i').test(word));
    for (const [ph, m, parts] of (LEX.I[pk] || [])) {
      if (o.idi.length >= 3) break;
      if (!own(parts)) continue;
      const rx = idiomRx(parts); if (!rx) continue;
      rx.lastIndex = 0; let mt;
      while ((mt = rx.exec(text))) { if (wre.test(mt[0])) { o.idi.push([ph, m]); break; } if (rx.lastIndex === mt.index) rx.lastIndex++; }
    }
    return o;
  }
  // 사전 창 「시험범위」: 시험 범위 지문에서 이 낱말(활용형 포함)이 나온 어구 + 해석 — 이 글 먼저, 그다음 지문 순서, 4곳 넘으면 접기
  const plab = k => /^T\d$/.test(k) ? '교' + '①②③④⑤'[+k.slice(1) - 1] : k;
  let ORD = null;
  function rangeRows(o, pk) {
    const X = (LEX && LEX.X) || {}, C = (LEX && LEX.C) || [];
    const xr = X[o.lmx] || X[o.key] || [];
    if (!xr.length) return '';
    if (!ORD) { ORD = []; for (const c of C) if (!ORD.includes(c[0])) ORD.push(c[0]); }
    const its = xr.map(([ci, f]) => C[ci] ? [C[ci][0], C[ci][1], C[ci][2], f] : null).filter(Boolean)
      .sort((a, b) => (a[0] === pk ? 0 : 1) - (b[0] === pk ? 0 : 1) || ORD.indexOf(a[0]) - ORD.indexOf(b[0]));
    const bold = (en, f) => esc(en).replace(new RegExp(`\\b(${reEsc(f)})\\b`, 'g'), '<b>$1</b>');
    const one = it => `<div class="dx${it[0] === pk ? ' here' : ''}"><span class="xp">${it[0] === pk ? '이 글' : esc(plab(it[0]))}</span><span class="xe">${bold(it[1], it[3])}</span><span class="xk">${esc(it[2])}</span></div>`;
    const N = 4;
    return `<div class="dr"><span class="dt x">시험범위</span><span class="xn">${its.length}곳</span></div>` + its.slice(0, N).map(one).join('')
      + (its.length > N ? `<div class="dxm" data-more="1">+ ${its.length - N}곳 더 보기</div><div class="dxh" hidden>${its.slice(N).map(one).join('')}</div>` : '');
  }
  function say(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.speak(u); } catch (e) {} }
  function close() { const d = document.getElementById('adict'); if (d) d.remove(); }
  async function open(hit, x, y) {
    close();
    const w = hit.w;
    if (!/^[A-Za-z](?:[A-Za-z'-]*[A-Za-z])?$/.test(w)) return;
    if (!LEX) await load();
    const pk = pkOf(hit.node);
    const o = info(w, pk, hit.node);
    const q = encodeURIComponent((o.lm || w).toLowerCase());
    const syn = (L, s) => L && L.length ? `<div class="ds">${s} ${L.map(([e, m]) => `<span class="q">${esc(e)}</span> ${esc(m)}`).join(' · ')}</div>` : '';
    let h = `<div class="dh"><b>${esc(w)}</b>${o.lm ? `<span class="lm">← ${esc(o.lm)}</span>` : ''}<span class="sp"></span><button class="say" aria-label="발음 듣기">▶ 발음</button><button class="x" aria-label="닫기">✕</button></div>`;
    if (o.ctx) h += `<div class="dr"><span class="dt">이 글에서</span><span>${esc(o.ctx[0])}</span></div>` + syn(o.ctx[1], '=') + syn(o.ctx[2], '↔');
    const xsec = LEX ? rangeRows(o, pk) : '';
    if (o.ctx) h += xsec;
    let gen = o.gen;
    if (o.ctx && gen) gen = gen.split(' / ').filter(x => x.trim() && x.trim() !== o.ctx[0].trim()).join(' / ');
    if (gen) h += `<div class="dr"><span class="dt g">${o.ctx ? '사전' : '뜻'}</span><span>${esc(gen)}${o.neg ? ' <b>+ not(부정)</b>' : ''}</span></div>`;
    for (const [p, m] of (o.parts || [])) h += `<div class="dr"><span class="dt g"><i>${esc(p)}</i></span><span>${esc(m)}</span></div>`;
    for (const [p, m] of o.idi) h += `<div class="dr"><span class="dt i">숙어</span><span><i>${esc(p)}</i> ${esc(m)}</span></div>`;
    if (!o.ctx) h += xsec;
    if (!LEX) h += `<div class="dr nm">사전을 불러오지 못했어요. 아래 사전에서 찾아보세요.</div>`;
    else if (!o.ctx && !gen && !(o.parts || []).length && !o.idi.length && !xsec) h += `<div class="dr nm">이 낱말은 화면 사전에 없어요. 아래 사전에서 찾아보세요.</div>`;
    h += `<div class="dl">더 보기 <a class="nv" href="https://en.dict.naver.com/#/search?query=${q}" target="_blank" rel="noopener">네이버 사전</a><a class="dm" href="https://dic.daum.net/search.do?q=${q}&dic=eng" target="_blank" rel="noopener">다음 사전</a></div>`;
    const d = document.createElement('div'); d.className = 'adict'; d.id = 'adict'; d.innerHTML = h;
    document.body.appendChild(d);
    const r = d.getBoundingClientRect();
    d.style.left = Math.max(8, Math.min(x - r.width / 2, innerWidth - r.width - 8)) + 'px';
    d.style.top = (y - r.height - 18 > 8 ? y - r.height - 18 : Math.min(y + 24, innerHeight - r.height - 8)) + 'px';
    d.querySelector('.x').onclick = close;
    d.querySelector('.say').onclick = () => say(w);
    d.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setTimeout(close, 300)));
    const mb = d.querySelector('[data-more]'); if (mb) mb.onclick = () => { mb.remove(); const hx = d.querySelector('.dxh'); if (hx) hx.hidden = false; };
  }
  let lp = null, fired = 0;
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#adict')) close();
    if (e.button > 0 || e.target.closest('button,a,input,textarea,select,summary,#adict')) return;
    const x = e.clientX, y = e.clientY, typ = e.pointerType;
    if (lp) clearTimeout(lp.t);
    lp = {x, y, typ, t: setTimeout(() => { const h = wordAt(x, y); if (h) { fired = Date.now(); open(h, x, y); } }, 480)};
  }, true);
  const cancel = e => { if (lp && (e.type !== 'pointermove' || Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10)) clearTimeout(lp.t); };
  ['pointerup', 'pointercancel', 'pointermove'].forEach(t => document.addEventListener(t, cancel, true));
  document.addEventListener('contextmenu', e => { if (lp && lp.typ === 'touch') e.preventDefault(); }, true);
  // 길게 누른 뒤 손을 뗄 때 생기는 클릭은 원래 기능(문법 설명 등)으로 보내지 않는다
  document.addEventListener('click', e => { if (fired && Date.now() - fired < 1500 && !e.target.closest('#adict')) { e.stopPropagation(); e.preventDefault(); fired = 0; } }, true);
  window.AllcareDict = {open, info, load};
})();
