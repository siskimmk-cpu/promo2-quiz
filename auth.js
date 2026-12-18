/* 2급 합격 · 로그인·승인·학습기록 동기화 (송무온과 같은 Supabase 서버, 명단은 quiz_members 따로)
   흐름: 로그인 화면 → quiz_me()로 상태 확인 → 승인됐으면 서버 기록을 내려받아 합친 뒤 app.js 실행
   관리자(송무온 관리자)는 설정 → 「사용자 관리」에서 승인·해제·임시 비밀번호·학습 현황 확인 */
(function () {
  'use strict';
  var CFG = { url: 'https://bvmlzmiaapwoaenrdmcs.supabase.co', key: 'sb_publishable_kok1GuiFLpTe9fSEV9KlkQ_L8gbSh5v' };
  var SITE = 'https://siskimmk-cpu.github.io/promo2-quiz/';
  var KEY = 'promo2-quiz-v3', OWNER = 'promo2-owner', AUTHC = 'promo2-auth', CHG = 'promo2-chg', LASTEMAIL = 'promo2-email';
  var st = { sb: null, user: null, me: null, timer: 0, syncing: false, lastSync: 0, err: '' };
  var rd = function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  var wr = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  var rm = function (k) { try { localStorage.removeItem(k); } catch (e) { } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ── 화면 ── */
  var gate = null;
  function screen(inner) {
    var sp = document.getElementById('splash'); if (sp) sp.remove();
    if (!gate) { gate = document.createElement('div'); gate.id = 'p2gate'; document.body.appendChild(gate); }
    gate.innerHTML = '<div class="p2g-in"><div class="p2g-brand"><img src="icon-192.png" alt=""><div><b>2급 합격</b><span>2급 승진자격시험 예상 기출문제</span></div></div>' + inner + '<p class="p2g-foot">관리자가 승인한 계정만 쓸 수 있어요 · 문의 김민기</p></div>';
    return gate;
  }
  function closeGate() { if (gate) { gate.classList.add('out'); var g = gate; gate = null; setTimeout(function () { g.remove(); }, 260); } }
  function msg(w, t, ok) { var m = $('#p2M', w); if (m) { m.textContent = t || ''; m.className = 'p2g-msg' + (ok ? ' ok' : ''); } }

  function showLogin(note, tab, returning) {
    tab = tab || 'in';
    var tabs = '<div class="p2g-tabs"><button type="button" data-t="in" class="' + (tab === 'in' ? 'on' : '') + '">로그인</button><button type="button" data-t="up" class="' + (tab === 'up' ? 'on' : '') + '">계정 만들기</button></div>';
    var body = tab === 'in'
      ? '<form id="p2F"><label>이메일<input id="p2E" type="email" autocomplete="username" inputmode="email" required value="' + esc(rd(LASTEMAIL, '')) + '"></label>' +
        '<label>비밀번호<input id="p2P" type="password" autocomplete="current-password" required></label>' +
        '<button class="p2g-btn pri" type="submit">로그인</button></form>' +
        '<p class="p2g-small">처음이면 <b>계정 만들기</b> → 관리자 승인 후 바로 쓸 수 있어요. 비밀번호를 잊었으면 관리자에게 임시 비밀번호를 요청하세요. 송무온 계정이 있으면 그 계정으로 로그인해도 돼요.</p>'
      : '<form id="p2U"><label>이름<input id="p2N" autocomplete="name" required maxlength="20" placeholder="예: 홍길동"></label>' +
        '<label>이메일<input id="p2E" type="email" autocomplete="username" inputmode="email" required></label>' +
        '<label>비밀번호 <small>10자 이상</small><input id="p2P" type="password" autocomplete="new-password" minlength="10" required></label>' +
        '<label>비밀번호 확인<input id="p2P2" type="password" autocomplete="new-password" minlength="10" required></label>' +
        '<button class="p2g-btn pri" type="submit">계정 만들기 (승인 요청)</button></form>' +
        '<p class="p2g-small">만들면 <b>승인 대기</b>가 돼요. 관리자가 승인하면 바로 쓸 수 있어요.</p>';
    var intro = '<section class="p2g-intro"><h2>2급 승진자격시험 대비 예상 기출문제</h2><p class="p2g-lead">2026. 12. 18.(금) 시험 공고 과목(자배법·손해사정이론·보험계약법·공제약관·상식)에 맞춘 객관식 문제은행이에요.</p>' +
      '<ul class="p2g-feat"><li><b>📅</b><span><b>매일 오전 9시 새 문제</b>시험 과목 안에서만 꾸준히 추가돼요</span></li><li><b>🔥</b><span><b>기출 빈출 쟁점</b>손해사정사 기출 10년 분석으로 자주 나온 쟁점부터</span></li><li><b>⏱️</b><span><b>실전 모의고사</b>50문항·90분, 과목별 점수와 목표 달성 예측</span></li><li><b>📝</b><span><b>오답노트·보기별 해설</b>틀린 문제는 1·3·7일 뒤 다시 나와요</span></li><li><b>🔄</b><span><b>PC·휴대폰 기록 연동</b>같은 계정이면 어디서든 이어서</span></li></ul>' +
      '<div class="p2g-steps"><b>처음 오셨나요?</b><ol><li><b>계정 만들기</b> — 이름·이메일·비밀번호(10자 이상)</li><li><b>승인 기다리기</b> — 관리자(김민기)가 확인 후 승인</li><li><b>다시 확인</b> 누르면 바로 시작</li></ol><p>송무온 계정이 있으면 그 계정으로 로그인하면 돼요. 휴대폰은 공유 → 「홈 화면에 추가」로 앱처럼 쓸 수 있어요.</p></div></section>';
    if (returning) intro = '<section class="p2g-intro p2g-ret"><h2>이제 계정으로 써요 🙌</h2><p class="p2g-lead">기존에 이 기기에서 푼 기록은 그대로 있어요. <b>계정을 만들면 그 기록이 내 계정으로 옮겨져</b> PC·휴대폰 어디서든 이어서 볼 수 있어요.</p><div class="p2g-steps"><b>3단계면 끝나요</b><ol><li><b>계정 만들기</b> — 이름·이메일·비밀번호(10자 이상)</li><li><b>승인 기다리기</b> — 관리자(김민기)가 확인 후 승인</li><li><b>다시 확인</b> 누르면 기존 기록 그대로 시작</li></ol><p>이미 계정이 있으면 위 「로그인」을 누르세요.</p></div></section>';
    var w = screen('<div class="p2g-grid">' + intro + '<div class="p2g-form"><h1>' + (tab === 'in' ? '로그인' : '계정 만들기') + '</h1>' + tabs + body + '<div class="p2g-msg" id="p2M"></div></div></div>');
    if (note) msg(w, note, /만들었|보냈|바꿨/.test(note));
    w.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { showLogin('', b.dataset.t, returning); }; });
    if (tab === 'in') $('#p2F', w).onsubmit = async function (e) {
      e.preventDefault(); msg(w, '확인 중…');
      var email = $('#p2E', w).value.trim().toLowerCase(), pw = $('#p2P', w).value;
      var r = await st.sb.auth.signInWithPassword({ email: email, password: pw });
      if (r.error) { msg(w, /Invalid login/i.test(r.error.message) ? '이메일 또는 비밀번호가 맞지 않아요.' : /not confirmed/i.test(r.error.message) ? '메일함에서 인증 링크를 먼저 눌러 주세요.' : '로그인하지 못했어요: ' + r.error.message); return; }
      wr(LASTEMAIL, email); afterLogin(r.data.session);
    };
    else $('#p2U', w).onsubmit = async function (e) {
      e.preventDefault();
      var name = $('#p2N', w).value.trim(), email = $('#p2E', w).value.trim().toLowerCase(), p1 = $('#p2P', w).value, p2 = $('#p2P2', w).value;
      if (p1.length < 10) { msg(w, '비밀번호는 10자 이상으로 해 주세요.'); return; }
      if (p1 !== p2) { msg(w, '비밀번호 두 칸이 서로 달라요.'); return; }
      msg(w, '만드는 중…');
      var r = await st.sb.auth.signUp({ email: email, password: p1, options: { data: { name: name, app: 'promo2' }, emailRedirectTo: SITE } });
      if (r.error) { msg(w, /already|registered/i.test(r.error.message) ? '이미 가입된 이메일이에요. 로그인해 보세요.' : '만들지 못했어요: ' + r.error.message); return; }
      var u = r.data && r.data.user;
      if (u && Array.isArray(u.identities) && !u.identities.length) { msg(w, '이미 가입된 이메일이에요. 로그인해 보세요.'); return; }
      wr(LASTEMAIL, email);
      if (r.data.session) { afterLogin(r.data.session); return; }
      showLogin('계정을 만들었어요. 메일함의 인증 링크를 누른 뒤 여기서 로그인하세요. 그다음 관리자 승인을 기다리면 돼요.', 'in');
    };
  }

  function showPending(status) {
    var nm = st.user && st.user.user_metadata && st.user.user_metadata.name;
    var rev = status === 'revoked';
    var w = screen('<div class="p2g-wait"><span>' + (rev ? '🔒' : '⏳') + '</span></div><h1>' + (rev ? '사용이 해제된 계정이에요' : '승인을 기다리고 있어요') + '</h1><p class="p2g-p">' + esc(nm ? nm + ' · ' : '') + esc(st.user ? st.user.email : '') + '</p>' +
      '<p class="p2g-p">' + (rev ? '다시 쓰려면 관리자(김민기)에게 문의하세요.' : '관리자(김민기)가 승인하면 바로 쓸 수 있어요. 승인 연락을 받으면 <b>다시 확인</b>을 누르세요.') + '</p>' +
      '<button class="p2g-btn pri" id="p2R">다시 확인</button><button class="p2g-btn" id="p2O">다른 계정으로 로그인</button><div class="p2g-msg" id="p2M"></div>');
    $('#p2R', w).onclick = async function () { msg(w, '확인 중…'); var g = await st.sb.auth.getSession(); if (g.data && g.data.session) afterLogin(g.data.session); else showLogin(); };
    $('#p2O', w).onclick = async function () { await st.sb.auth.signOut(); st.user = null; showLogin(); };
  }

  /* ── 로그인 후: 상태 확인 → 기록 합치기 → 앱 실행 ── */
  async function afterLogin(session) {
    st.user = session.user;
    screen('<div class="p2g-load"><i></i></div><h1>불러오는 중</h1><p class="p2g-p">내 학습 기록을 확인하고 있어요.</p>');
    var me;
    try { var r = await st.sb.rpc('quiz_me'); if (r.error) throw r.error; me = Array.isArray(r.data) ? r.data[0] : r.data; }
    catch (e) {
      var c = cachedAuth();
      if (c && c.uid === st.user.id && c.status === 'approved' && !navigator.onLine) { st.me = c; return enter(); }
      showLogin('서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요. (' + (e.message || e) + ')'); return;
    }
    if (!me || me.status !== 'approved') { rm(AUTHC); showPending(me && me.status); return; }
    st.me = { uid: st.user.id, email: st.user.email, status: 'approved', is_admin: !!me.is_admin, name: me.name || (st.user.user_metadata || {}).name || '' };
    wr(AUTHC, JSON.stringify(st.me));
    await pull();
    enter();
  }
  function cachedAuth() { try { return JSON.parse(rd(AUTHC, 'null')); } catch (e) { return null; } }
  /* 사용자별 문제 범위(관리자 지정): 이 기기에 저장해 두고 바로 쓰고, 서버 값이 바뀌었으면 저장 후 새로고침 */
  // 2026. 12. 10. 저장 키·값을 일반 설정처럼 보이게(개발자도구에서 범위 지정 여부가 바로 읽히지 않게). 옛 키는 옮기고 지운다.
  var SCOPEK = 'promo2-ux', SCOPEK0 = 'promo2-scope';
  function enc(t) { try { return btoa(unescape(encodeURIComponent(t))).split('').reverse().join(''); } catch (e) { return ''; } }
  function dec(t) { try { return t ? decodeURIComponent(escape(atob(t.split('').reverse().join('')))) : 'null'; } catch (e) { return 'null'; } }
  function normScope(v) { if (!v || typeof v !== 'object') return null; if (v.block) return { block: true }; var o = {}; if (Array.isArray(v.subj) && v.subj.length) o.subj = v.subj.slice().sort(); if (Array.isArray(v.src) && v.src.length) o.src = v.src.slice().sort(); if (Array.isArray(v.ids) && v.ids.length) { o = { ids: v.ids.slice().sort() }; } return (o.subj || o.src || o.ids) ? o : null; }
  function cachedScope() { try { var o = rd(SCOPEK0, ''); if (o) { rm(SCOPEK0); if (o !== 'null') wr(SCOPEK, enc(o)); } return normScope(JSON.parse(dec(rd(SCOPEK, '')))); } catch (e) { return null; } }
  /* 관리자가 「이용 중지」로 지정한 사용자: 앱 대신 중립적인 이용 불가 안내. 다시 확인하면 서버 값을 다시 읽음 */
  // 2026. 12. 18. 사용자 지시: 진급시험 종료 → 관리자 외 전원 이용 중지. 다시 열려면 CLOSED를 false로.
  var CLOSED = true;
  function closedScreen() {
    screen('<div class="p2g-err"><h1>서비스 종료</h1><p class="p2g-p">진급시험이 끝나 서비스를 종료했어요.<br>그동안 이용해 주셔서 고맙습니다.</p></div>');
  }
  function fakeError() {
    var w = screen('<div class="p2g-err"><h1>서비스 이용 불가</h1><p class="p2g-p">현재 이 계정은 서비스를 이용할 수 없어요.<br>문의는 관리자에게 해 주세요.</p><button class="p2g-btn pri" id="p2Re">다시 확인</button><div class="p2g-msg" id="p2M"></div></div>');
    $('#p2Re', w).onclick = function () { msg(w, '확인 중…', true); setTimeout(function () { syncScope(); msg(w, '아직 이용할 수 없어요.'); }, 1200); };
  }
  function syncScope() {
    st.sb.rpc('quiz_my_scope').then(function (r) {
      if (r.error) return; // 서버 SQL 적용 전이면 조용히 전체 범위
      var sv = normScope(r.data), a = JSON.stringify(sv), b = JSON.stringify(cachedScope());
      if (a === b) return;
      if (sv) wr(SCOPEK, enc(a)); else rm(SCOPEK);
      if (st.timer) { clearTimeout(st.timer); push(); }
      setTimeout(function () { location.reload(); }, 400);
    }).catch(function () { });
  }

  var entered = false;
  function enter() {
    if (entered) { closeGate(); return; } entered = true;
    if (/access_token|type=signup|type=recovery/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    closeGate(); window.P2A.me = st.me;
    window.P2SCOPE = cachedScope();
    syncScope();
    if (CLOSED && !(st.me && st.me.is_admin)) { closedScreen(); return; }
    if (window.P2SCOPE && window.P2SCOPE.block) { fakeError(); return; }
    var s = document.createElement('script'); s.src = 'app.js?v=' + (window.BUILD || ''); document.body.appendChild(s);
    hookSave();
    setTimeout(function () { var ov = document.getElementById('ov'); if (ov && !ov.hidden) { setTimeout(function () { guide(); }, 4000); } else guide(); }, 1400);
    startWatch();
  }

  /* ── 기록 동기화 ── */
  function parse(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function merge(a, b, aNewer) { // a=서버, b=이 기기
    if (!a) return b; if (!b) return a;
    // 크게 고친 문항(q.rev)의 옛 풀이 기록은 어느 기기에서 와도 되살리지 않는다
    var REV = {}; try { QUESTIONS.forEach(function (q) { if (q.rev) REV[q.id] = q.rev; }); } catch (e) { }
    var fresh = function (x) { var y = Object.assign({}, x), k, c = 0; y.ans = {}; for (k in (x.ans || {})) { if (REV[k] && (x.ans[k].rv || 0) < REV[k]) { c++; continue; } y.ans[k] = x.ans[k]; } if (!c) return x; y.srs = {}; for (k in (x.srs || {})) if (y.ans[k]) y.srs[k] = x.srs[k]; return y; };
    a = fresh(a); b = fresh(b);
    // '풀이 기록 초기화'(resetAt)가 더 늦은 쪽이 있으면, 그 시각 이전 기록은 다른 기기에서 되살리지 않는다
    var R = Math.max(a.resetAt || 0, b.resetAt || 0);
    if (R) { var cut = function (x) { if ((x.resetAt || 0) >= R) return x; var d0 = new Date(R + 9 * 36e5).toISOString().slice(0, 10), y = Object.assign({}, x), k;
      y.ans = {}; for (k in (x.ans || {})) if ((x.ans[k].t || 0) >= R) y.ans[k] = x.ans[k];
      y.srs = {}; for (k in (x.srs || {})) if (y.ans[k]) y.srs[k] = x.srs[k];
      y.starT = {}; for (k in (x.starT || {})) if (x.starT[k] >= R) y.starT[k] = x.starT[k];
      y.star = (x.star || []).filter(function (id) { return y.starT[id]; });
      y.log = {}; for (k in (x.log || {})) if (k >= d0) y.log[k] = x.log[k];
      y.hist = (x.hist || []).filter(function (h) { return (h.d || '') >= d0; }); y.best = {}; y.resetAt = R; return y; };
      a = cut(a); b = cut(b); }
    var N = aNewer ? a : b, O = aNewer ? b : a, out = Object.assign({}, O, N);
    var ans = Object.assign({}, a.ans || {}); Object.keys(b.ans || {}).forEach(function (id) { var x = ans[id], y = b.ans[id]; if (!x || (y.t || 0) > (x.t || 0)) ans[id] = y; }); out.ans = ans;
    // 복습(srs)은 그 문제의 최신 답안을 가진 쪽의 상태를 그대로 따른다(없으면 복습 완료로 보고 되살리지 않음)
    var srs = {}; Object.keys(ans).forEach(function (id) { var from = (b.ans || {})[id] === ans[id] ? b : a; if (from.srs && from.srs[id]) srs[id] = from.srs[id]; }); out.srs = srs;
    // 별표: 문제별 마지막 변경 시각(starT)이 더 늦은 쪽을 따른다 → 해제도 다른 기기에 전달. 시각 기록이 없는 옛 데이터만 합집합
    var sa = a.star || [], sb = b.star || [], ta = a.starT || {}, tb = b.starT || {}, starT = {}, star = [];
    [].concat(sa, sb, Object.keys(ta), Object.keys(tb)).forEach(function (id) {
      if (id in starT) return; var x = ta[id] || 0, y = tb[id] || 0; starT[id] = Math.max(x, y);
      var on = (x || y) ? (y > x ? sb.indexOf(id) >= 0 : x > y ? sa.indexOf(id) >= 0 : (sa.indexOf(id) >= 0 && sb.indexOf(id) >= 0) || (aNewer ? sa : sb).indexOf(id) >= 0) : (sa.indexOf(id) >= 0 || sb.indexOf(id) >= 0);
      if (on) star.push(id);
    });
    out.star = star; out.starT = starT;
    var log = Object.assign({}, a.log || {}); Object.keys(b.log || {}).forEach(function (d) { var x = log[d] || { n: 0, o: 0 }, y = b.log[d]; log[d] = { n: Math.max(x.n || 0, y.n || 0), o: Math.max(x.o || 0, y.o || 0) }; }); out.log = log;
    var best = Object.assign({}, a.best || {}); Object.keys(b.best || {}).forEach(function (k) { best[k] = Math.max(best[k] == null ? -1 : best[k], b.best[k]); }); out.best = best;
    var seen = {}, hist = []; [].concat(a.hist || [], b.hist || []).forEach(function (h) { var k = h.d + '|' + h.name + '|' + h.sc; if (!seen[k]) { seen[k] = 1; hist.push(h); } }); hist.sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; }); out.hist = hist.slice(-50);
    if (R) out.resetAt = R;
    ['badges', 'badgeSeen', 'daily', 'fk'].forEach(function (k) { if (a[k] || b[k]) out[k] = Object.assign({}, O[k] || {}, N[k] || {}); });
    return out;
  }
  function stats(d) {
    var REV = {}; try { QUESTIONS.forEach(function (q) { if (q.rev) REV[q.id] = q.rev; }); } catch (e) { }
    d = Object.assign({}, d, { ans: Object.keys(d.ans || {}).reduce(function (o, k) { if (!(REV[k] && (d.ans[k].rv || 0) < REV[k])) o[k] = d.ans[k]; return o; }, {}) });
    var ids = Object.keys(d.ans || {}), ok = ids.filter(function (i) { return d.ans[i].ok; }).length;
    var fi = ids.filter(function (i) { var a = d.ans[i]; return a.f === true || a.f === false || a.n === 1; }), fok = fi.filter(function (i) { var a = d.ans[i]; return a.f === true || (a.f === undefined && a.n === 1 && a.ok); }).length;
    var days = Object.keys(d.log || {}).sort(), last7 = days.filter(function (x) { return x >= new Date(Date.now() - 6 * 864e5 + 9 * 36e5).toISOString().slice(0, 10); });
    var h = d.hist || [], lastMock = h.length ? h[h.length - 1] : null, bestMock = h.reduce(function (m, x) { return Math.max(m, x.sc || 0); }, 0);
    return { done: ids.length, ok: ok, pct: ids.length ? Math.round(ok / ids.length * 100) : 0, days7: last7.length, today: ((d.log || {})[new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)] || { n: 0 }).n, mocks: h.length, lastMock: lastMock ? { sc: lastMock.sc, d: lastMock.d, name: lastMock.name } : null, bestMock: bestMock || null, wrong: ids.length - ok, stars: (d.star || []).length, total: relN(), subj: subjStats(d), live: d.sess && !d.sess.done ? { t: String(d.sess.title || '').slice(0, 30), i: (d.sess.i || 0) + 1, n: (d.sess.ids || []).length, mock: d.sess.mode === 'mock' } : null, pass: d.pass || 92, first: fi.length ? Math.round(fok / fi.length * 100) : null, firstN: fi.length };
  }
  function relN() { try { var day = new Date().toISOString().slice(0, 10); return QUESTIONS.filter(function (q) { return !q.rel || q.rel <= day; }).length; } catch (e) { return 0; } }
  function subjStats(d) {
    try {
      var map = {}; SUBJECTS.forEach(function (s) { s.secs.forEach(function (x) { map[x] = s.id; }); });
      var out = {}; QUESTIONS.forEach(function (q) { var a = (d.ans || {})[q.id]; if (!a) return; var k = map[q.sec]; out[k] = out[k] || [0, 0]; out[k][1]++; if (a.ok) out[k][0]++; });
      return out;
    } catch (e) { return {}; }
  }
  async function pull() {
    var owner = rd(OWNER, '');
    if (owner && owner !== st.user.id) { if (unsynced()) wr('promo2-stash-' + owner, rd(KEY, '')); rm(KEY); rm(CHG); rm(SYNCED); } // 다른 사람의 미저장 기록은 지우지 않고 따로 보관 // 이 기기에 다른 사람 기록이 있으면 지움(그 사람 기록은 서버에 있음)
    wr(OWNER, st.user.id);
    try {
      var r = await st.sb.from('quiz_progress').select('data,updated_at').eq('owner', st.user.id).maybeSingle();
      if (r.error) throw r.error;
      var local = parse(rd(KEY, 'null')), server = r.data ? r.data.data : null;
      var sAt = r.data ? Date.parse(r.data.updated_at) : 0, lAt = +rd(CHG, '0');
      if (entered) return; // 이미 앱이 열렸으면 덮어쓰지 않음(다음 실행 때 반영)
      if (server && Object.keys(server).length) {
        var m = merge(server, local, sAt >= lAt);
        realSet.call(localStorage, KEY, JSON.stringify(m));
        if (local && JSON.stringify(m) !== JSON.stringify(server)) queue(800);
      } else if (local) queue(800);
      if (!(local && server && JSON.stringify(local) !== JSON.stringify(server))) wr(SYNCED, rd(CHG, '0'));
      st.lastSync = Date.now();
    } catch (e) { st.err = e.message || String(e); }
  }
  // 서버 저장: 서버의 최신본을 읽어 문제별(답안 시각·별표 변경 시각)로 합친 뒤, 읽은 시점(updated_at)이 그대로일 때만 덮어쓴다.
  // 그 사이 다른 기기가 먼저 저장했으면(조건 불일치) 다시 읽어 합치고 재시도 → PC·휴대폰 동시 사용 시 서로의 기록을 지우지 않음.
  var SYNCED = 'promo2-synced';
  function push() {
    if (!st.user) return Promise.resolve(false);
    if (st.syncing) { st.again = true; return st.syncing; }
    st.syncing = (async function () {
      try {
        for (var attempt = 0; attempt < 5; attempt++) {
          var chg = rd(CHG, '0'), local = parse(rd(KEY, 'null')); if (!local) return true;
          var r = await st.sb.from('quiz_progress').select('data,updated_at').eq('owner', st.user.id).maybeSingle();
          if (r.error) throw r.error;
          var now = new Date().toISOString(), w;
          if (r.data) {
            var sAt = Date.parse(r.data.updated_at), lAt = +chg;
            var data = merge(r.data.data || {}, local, sAt >= lAt);
            w = await st.sb.from('quiz_progress').update({ data: data, stats: stats(data), updated_at: now }).eq('owner', st.user.id).eq('updated_at', r.data.updated_at).select('updated_at');
            if (w.error) throw w.error;
            if (!w.data || !w.data.length) continue; // 다른 기기가 먼저 저장 → 다시 읽어 합침
          } else {
            w = await st.sb.from('quiz_progress').insert({ owner: st.user.id, data: local, stats: stats(local), updated_at: now });
            if (w.error) { if (w.error.code === '23505') continue; throw w.error; }
          }
          wr(SYNCED, chg); st.err = ''; st.lastSync = Date.now();
          return true;
        }
        throw new Error('동시 저장이 계속 겹쳐 잠시 후 다시 시도해요');
      } catch (e) { st.err = e.message || String(e); queue(30000); return false; }
    })();
    var p = st.syncing;
    p.then(function () { st.syncing = null; if (st.again) { st.again = false; queue(1500); } });
    return p;
  }
  function unsynced() { return rd(KEY, null) && rd(CHG, '0') !== rd(SYNCED, '-'); }
  function queue(ms) { clearTimeout(st.timer); st.timer = setTimeout(push, ms == null ? 4000 : ms); }
  var realSet = Storage.prototype.setItem;
  function hookSave() {
    Storage.prototype.setItem = function (k, v) { realSet.call(this, k, v); if (this === localStorage && k === KEY) { realSet.call(this, CHG, String(Date.now())); queue(); } };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && st.timer) { clearTimeout(st.timer); push(); } });
    window.addEventListener('online', function () { queue(500); });
  }

  /* ── 설정 화면에 붙는 계정 영역 ── */
  function settingsHTML() {
    var me = st.me || {};
    var t = st.lastSync ? new Date(st.lastSync).toTimeString().slice(0, 5) : '';
    return '<div class="label">내 계정</div><div class="list">' +
      '<div class="row"><span class="tx"><span class="nm">' + esc(me.name || '이름 없음') + (me.is_admin ? ' <em class="p2-adm">관리자</em>' : '') + '</span><span class="meta">' + esc(me.email || '') + ' · ' + (st.err ? '동기화 오류 — 인터넷 연결을 확인하세요' : t ? '학습 기록 서버 저장 ' + t : '학습 기록이 서버에 저장돼요') + '</span></span></div>' +
      (me.is_admin ? '<button class="row" id="p2Adm"><span class="tx"><span class="nm">사용자 관리</span><span class="meta">가입 승인 · 해제 · 임시 비밀번호 · 학습 현황</span></span><span class="p2-pend" id="p2Pend"></span></button>' : '') +
      '<button class="row" id="p2Gd"><span class="tx"><span class="nm">사용설명서</span><span class="meta">업데이트 일정·쓰는 법·주의사항</span></span></button>' +
      '<button class="row" id="p2Pw"><span class="tx"><span class="nm">비밀번호 바꾸기</span></span></button>' +
      '<button class="row" id="p2Out"><span class="tx"><span class="nm">로그아웃</span><span class="meta">공용 PC면 꼭 로그아웃하세요 · 서버 저장을 확인한 뒤 이 기기의 기록을 지워요</span></span></button></div>';
  }
  function bindSettings(root) {
    var a = $('#p2Adm', root); if (a) { a.onclick = adminPanel; pendingCount().then(function (n) { var p = $('#p2Pend', root); if (p && n) p.textContent = '대기 ' + n; }); }
    var pw = $('#p2Pw', root); if (pw) pw.onclick = changePw;
    var gd = $('#p2Gd', root); if (gd) gd.onclick = function () { guide(true); };
    var o = $('#p2Out', root); if (o) o.onclick = logout;
  }
  async function logout() {
    var o = $('#p2Out'); if (o && o.dataset.arm !== '1') { o.dataset.arm = '1'; $('.nm', o).textContent = '한 번 더 누르면 로그아웃'; return; }
    clearTimeout(st.timer);
    if (o) $('.nm', o).textContent = '기록 저장 중…';
    if (st.syncing) await st.syncing;          // 이미 진행 중인 저장이 끝날 때까지 기다림
    var ok = !unsynced() || await push();       // 저장할 것이 남아 있으면 한 번 더 저장
    if (ok && !unsynced()) return finishLogout(true);
    // 저장 실패: 이 기기의 기록을 지우지 않고 안내
    var sh = sheet('<h2>기록을 서버에 저장하지 못했어요</h2><p class="p2g-p">인터넷 연결을 확인한 뒤 다시 시도해 주세요. 이 기기의 풀이 기록은 지우지 않고 그대로 두었어요.' + (st.err ? '<br><small>(' + esc(st.err) + ')</small>' : '') + '</p>' +
      '<button class="p2g-btn pri" id="p2Rt">다시 저장하고 로그아웃</button><button class="p2g-btn" id="p2Bk">백업 코드 만들기(설정 → 기록 백업하기)</button><button class="p2g-btn" id="p2Ks">기록은 이 기기에 남기고 로그아웃</button><div class="p2g-msg" id="p2M"></div>');
    $('#p2Rt', sh).onclick = async function () { msg(sh, '저장 중…', true); var r = await push(); if (r && !unsynced()) finishLogout(true); else msg(sh, '아직 저장되지 않았어요: ' + (st.err || '연결 확인'), false); };
    $('#p2Bk', sh).onclick = function () { sh.close(); var b = document.getElementById('bk'); if (b) b.click(); };
    $('#p2Ks', sh).onclick = function () { finishLogout(false); };
    if (o) { o.dataset.arm = ''; $('.nm', o).textContent = '로그아웃'; }
  }
  async function finishLogout(clear) {
    try { await st.sb.auth.signOut(); } catch (e) { }
    if (clear) { rm(KEY); rm(CHG); rm(SYNCED); rm(OWNER); }
    rm('promo2-scope'); rm('promo2-ux');
    // clear=false: 기록과 소유자 표시는 남겨, 같은 계정으로 다시 로그인하면 서버와 합쳐서 올린다
    rm(AUTHC); location.reload();
  }


  /* ── 시트(관리자·비밀번호) ── */
  function sheet(html, wide) {
    var o = document.createElement('div'); o.className = 'p2s-ov'; o.innerHTML = '<div class="p2s' + (wide ? ' wide' : '') + '" role="dialog"><button class="p2s-x" aria-label="닫기">✕</button>' + html + '</div>';
    document.body.appendChild(o); requestAnimationFrame(function () { o.classList.add('in'); });
    var close = function () { o.classList.remove('in'); setTimeout(function () { o.remove(); }, 220); };
    o.onclick = function (e) { if (e.target === o) close(); }; $('.p2s-x', o).onclick = close;
    o.close = close; return o;
  }
  function changePw() {
    var o = sheet('<h2>비밀번호 바꾸기</h2><form id="p2CF"><label>새 비밀번호 <small>10자 이상</small><input id="p2C1" type="password" autocomplete="new-password" minlength="10" required></label><label>한 번 더<input id="p2C2" type="password" autocomplete="new-password" minlength="10" required></label><button class="p2g-btn pri" type="submit">바꾸기</button></form><div class="p2g-msg" id="p2M"></div>');
    $('#p2CF', o).onsubmit = async function (e) {
      e.preventDefault(); var a = $('#p2C1', o).value, b = $('#p2C2', o).value;
      if (a.length < 10) return msg(o, '10자 이상으로 해 주세요.'); if (a !== b) return msg(o, '두 칸이 서로 달라요.');
      var r = await st.sb.auth.updateUser({ password: a }); msg(o, r.error ? '바꾸지 못했어요: ' + r.error.message : '비밀번호를 바꿨어요.', !r.error);
    };
  }
  async function pendingCount() { try { var r = await st.sb.rpc('quiz_admin_users'); if (r.error) return 0; return (r.data || []).filter(function (x) { return x.status === 'pending'; }).length; } catch (e) { return 0; } }
  var ago = function (t) { if (!t) return '없음'; var m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; };
  async function adminPanel() {
    var o = sheet('<h2>사용자 관리</h2><div id="p2AL" class="p2a-load">불러오는 중…</div><div class="p2g-msg" id="p2M"></div>', true);
    var L = $('#p2AL', o);
    async function load() {
      var r = await st.sb.rpc('quiz_admin_users');
      if (r.error) { L.textContent = '불러오지 못했어요: ' + r.error.message; return; }
      var rows = r.data || [], me = (st.user.email || '').toLowerCase();
      var sc = {}; try { var rs = await st.sb.rpc('quiz_admin_scopes'); if (!rs.error) (rs.data || []).forEach(function (x) { sc[x.email] = normScope(x.scope); }); else st.noScope = true; } catch (e) { st.noScope = true; }
      rows.forEach(function (x) { x.scope = sc[x.email] || null; });
      var P = rows.filter(function (x) { return x.status === 'pending'; }), A = rows.filter(function (x) { return x.status === 'approved'; }).sort(function (a, b) { return Date.parse(b.synced_at || 0) - Date.parse(a.synced_at || 0); }), R = rows.filter(function (x) { return x.status === 'revoked'; });
      var tot = A.reduce(function (s, x) { return s + ((x.stats || {}).done || 0); }, 0);
      var card = function (x) {
        var s = x.stats || {}, self = x.email === me;
        var act = x.status === 'pending' ? '<button class="p2a-b ok" data-ap="' + esc(x.email) + '">승인</button><button class="p2a-b" data-rj="' + esc(x.email) + '">거절</button>'
          : x.status === 'revoked' ? '<button class="p2a-b ok" data-ap="' + esc(x.email) + '">다시 승인</button>'
          : self ? '<button class="p2a-b" data-sc="' + esc(x.email) + '">범위</button><span class="p2a-tag">나</span>' : '<button class="p2a-b" data-sc="' + esc(x.email) + '">범위</button><button class="p2a-b" data-tp="' + esc(x.email) + '">임시 비밀번호</button><button class="p2a-b warn" data-rv="' + esc(x.email) + '">해제</button>';
        var SN = { F: '자배법', E: '손해사정', D: '보험계약법', Y: '공제약관', G: '상식' };
        var live = x.synced_at && Date.now() - Date.parse(x.synced_at) < 5 * 60000;
        var prog = s.total ? Math.min(100, Math.round((s.done || 0) / s.total * 100)) : 0;
        var subj = s.subj ? '<div class="p2a-sj">' + ['F', 'E', 'D', 'Y', 'G'].map(function (k) { var v = s.subj[k]; var r = v && v[1] ? Math.round(v[0] / v[1] * 100) : null; return '<span><em>' + SN[k] + '</em><i><b style="width:' + (r || 0) + '%" class="' + (r != null && r < 60 ? 'lo' : '') + '"></b></i><small>' + (r == null ? '–' : r + '%') + '</small></span>'; }).join('') + '</div>' : '';
        var stat = x.status === 'approved' ? (live ? '<div class="p2a-live"><i></i>최근 5분 내 활동' + (s.live ? ' · 마지막 기록: ' + (s.live.mock ? '모의고사 ' : '') + esc(s.live.t) + ' ' + s.live.i + '/' + s.live.n + '번' : '') + '</div>' : '') +
          '<div class="p2a-pg"><span>진도 ' + prog + '%</span><i><b style="width:' + prog + '%"></b></i><small>' + (s.done || 0) + '/' + (s.total || '–') + '</small></div>' +
          '<div class="p2a-st"><span><b>' + (s.today || 0) + '</b>오늘 푼 문제</span><span><b>' + (s.pct || 0) + '%</b>정답률(최종)</span><span><b>' + (s.first == null ? '–' : s.first + '%') + '</b>첫 풀이 정답률' + (s.firstN ? ' (' + s.firstN + '문항)' : '') + '</span><span><b>' + (s.days7 || 0) + '일</b>최근 7일</span><span><b>' + (s.lastMock ? s.lastMock.sc + '점' : '–') + '</b>최근 모의고사' + (s.bestMock ? ' (최고 ' + s.bestMock + ')' : '') + '</span></div>' + subj : '';
        return '<div class="p2a-r"><div class="p2a-h"><div><b>' + esc(x.name || '(이름 없음)') + '</b><small>' + esc(x.email) + '</small>' + (x.status === 'approved' ? '<small class="p2a-scope' + (x.scope ? ' on' : '') + '">문제 범위: ' + esc(scopeLabel(x.scope)) + '</small>' : '') + '</div><div class="p2a-act">' + act + '</div></div>' + stat +
          '<div class="p2a-m">' + (x.status === 'pending' ? '가입 ' + ago(x.created_at) : '마지막 학습 ' + ago(x.synced_at) + ' · 접속 ' + ago(x.last_seen || x.last_sign_in)) + '</div></div>';
      };
      st.adminRows = rows; L.className = '';
      L.innerHTML = '<p class="p2a-rt">15초마다 자동 새로고침 · ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' 기준</p><div class="p2a-sum"><span><b>' + A.length + '</b>사용 중</span><span><b>' + P.length + '</b>승인 대기</span><span><b>' + tot.toLocaleString() + '</b>전체 풀이</span></div>' +
        (P.length ? '<h3>승인 대기 ' + P.length + '</h3>' + P.map(card).join('') : '') +
        '<h3>사용 중 ' + A.length + '</h3>' + (A.length ? A.map(card).join('') : '<p class="p2a-e">아직 없어요.</p>') +
        (R.length ? '<h3>해제됨 ' + R.length + '</h3>' + R.map(card).join('') : '');
      L.querySelectorAll('button').forEach(function (b) { b.onclick = function () { act(b); }; });
    }
    var rt = setInterval(function () { if (!document.body.contains(o)) { clearInterval(rt); return; } if (L.querySelector('[data-arm="1"]') || document.activeElement && o.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; load(); }, 15000);
    async function act(b) {
      var r, M = function (t, ok) { msg(o, t, ok); };
      if (b.dataset.ap) { r = await st.sb.rpc('quiz_admin_set', { p_email: b.dataset.ap, p_status: 'approved' }); M(r.error ? '승인 실패: ' + r.error.message : b.dataset.ap + ' 승인했어요.', !r.error); }
      else if (b.dataset.rv || b.dataset.rj) {
        if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = '한 번 더'; return; }
        r = b.dataset.rv ? await st.sb.rpc('quiz_admin_set', { p_email: b.dataset.rv, p_status: 'revoked' }) : await st.sb.rpc('quiz_admin_reject', { p_email: b.dataset.rj });
        M(r.error ? '실패: ' + r.error.message : (b.dataset.rv ? b.dataset.rv + ' 사용을 해제했어요.' : b.dataset.rj + ' 가입을 거절했어요.'), !r.error);
      } else if (b.dataset.tp) { tempPw(b.dataset.tp); return; }
      else if (b.dataset.sc) { var row = (st.adminRows || []).filter(function (x) { return x.email === b.dataset.sc; })[0]; scopeSheet(b.dataset.sc, row ? row.name : '', row ? row.scope : null, load); return; }
      load();
    }
    load();
  }
  var SC_SUBJ = [['F', '자배법'], ['E', '손해사정이론'], ['D', '보험계약법'], ['Y', '공제약관'], ['G', '상식']];
  var SC_SRC = [['site', '사이트 문제', '매일 추가되는 문제은행'], ['user', '보내준 예상문제', '민기가 보내준 예상문제·교재 문제'], ['past', '사내 기출', '작년 기출 원본'], ['adj', '손해사정사 기출', '손해사정사 시험 기출 원문만(보내준 문제 중 368문제)']];
  function scopeLabel(v) {
    if (!v) return '전체';
    if (v.block) return '이용 중지';
    if (v.ids) return '직접 고른 문제 ' + v.ids.length + '개';
    var a = v.subj ? SC_SUBJ.filter(function (x) { return v.subj.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }).join('·') : '전 과목';
    var b = v.src ? SC_SRC.filter(function (x) { return v.src.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }).join('·') : '모든 문제';
    return a + ' / ' + b;
  }
  /* 직접 고르기용 문제 목록: 앱과 같은 숨김 기준(계산·해상·형식·off)으로 거른 전체 문제 */
  var PICK = null;
  function pickPool() {
    if (PICK) return PICK;
    var HIDE = /해상|운송보험|운송인|선박|적하|공동해손|선하증권/, CASE = /\d{2,4}(다|두|도|나|가합|가단)\d{2,}/;
    var fmt = function (q) { var o = q.opts || []; return !!(q.case || q.box || q.q.length > 80 || o.join('').length / 4 > 60 || o.some(function (x) { return x.length > 75; }) || CASE.test(q.q)); };
    var hid = function (q) { return !q.past && !q.user && (q.off || (q.tags || []).indexOf('계산') >= 0 || HIDE.test(q.q + (q.opts || []).join('')) || fmt(q)); };
    var all = [].concat(typeof QUESTIONS !== 'undefined' ? QUESTIONS : [], (window.PAST && window.PAST.qs) || [], (window.DRILL && window.DRILL.qs) || []);
    var sj = function (sec) { return sec === 'A' || sec === 'B' || sec === 'C' ? 'Y' : sec; };
    var adj = {}; ((window.DRILL && window.DRILL.sets) || []).filter(function (x) { return /회\(\d{4}\) 기출/.test(x.name); }).forEach(function (x) { x.ids.forEach(function (i) { adj[i] = 1; }); });
    PICK = all.filter(function (q) { return !hid(q); }).map(function (q) { return { id: q.id, s: sj(q.sec), src: q.past ? 'past' : q.user ? 'user' : 'site', adj: !!(adj[q.id] || (q.user && /제\s*\d+\s*회[^)]*기출/.test(q.q))), q: q.q }; });
    return PICK;
  }
  function scopeSheet(email, name, cur, done) {
    if (st.noScope) { sheet('<h2>문제 범위</h2><p class="p2g-p">서버에 범위 기능(SQL)이 아직 적용되지 않았어요. <b>tools/supabase_quiz_scope.sql</b>을 Supabase → SQL Editor에서 한 번 실행해 주세요.</p>'); return; }
    var on = function (list, k) { return !list || list.indexOf(k) >= 0; };
    var box = function (g, arr, list) { return arr.map(function (x) { return '<label class="p2sc"><input type="checkbox" data-g="' + g + '" value="' + x[0] + '"' + (on(list, x[0]) ? ' checked' : '') + '><span><b>' + x[1] + '</b>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</span></label>'; }).join(''); };
    var mode = cur && cur.block ? 'block' : cur && cur.ids ? 'pick' : 'grp';
    var sel = {}; ((cur && cur.ids) || []).forEach(function (id) { sel[id] = 1; });
    var f = { s: '', src: '', t: '', only: false };
    var SN = { F: '자배법', E: '손해사정', D: '보험계약법', Y: '공제약관', G: '상식' }, RN = { site: '사이트', user: '보내준', past: '사내 기출', adj: '손해사정사 기출' };
    var o = sheet('<h2>문제 범위</h2><p class="p2g-p">' + esc(name || '') + ' <small>' + esc(email) + '</small><br>고른 것만 이 사람 화면(연습·모의고사·통계·검색·예상문제지)에 나와요.</p>' +
      '<div class="p2sc-mode"><button type="button" data-m="grp">과목·종류로</button><button type="button" data-m="pick">문제 직접 고르기</button><button type="button" data-m="block">이용 중지</button></div>' + '<div id="p2ScB"><p class="p2g-p">이 사람이 앱을 열면 문제 대신 <b>「서비스 이용 불가 — 문의는 관리자에게」</b> 안내가 나와요. 풀이 기록은 그대로 두고, 「전체로 되돌리기」하면 다시 정상으로 열려요.</p></div>' +
      '<div id="p2ScG"><div class="label">과목</div><div class="p2sc-g">' + box('subj', SC_SUBJ, cur && cur.subj) + '</div>' +
      '<div class="label">문제 종류</div><div class="p2sc-g">' + box('src', SC_SRC, cur && cur.src) + '</div></div>' +
      '<div id="p2ScP"><div class="p2pk-f"><input id="p2PkT" type="search" placeholder="문제 검색 (예: 대차료, 고지의무)"><div class="p2pk-c" id="p2PkS"></div><div class="p2pk-c" id="p2PkR"></div></div>' +
      '<div class="p2pk-bar"><b id="p2PkN"></b><span><button type="button" id="p2PkAll">보이는 것 모두 선택</button><button type="button" id="p2PkNone">보이는 것 해제</button><button type="button" id="p2PkOnly">고른 것만 보기</button></span></div><div class="p2pk-l" id="p2PkL"></div></div>' +
      '<button class="p2g-btn pri" id="p2ScS">저장</button><button class="p2g-btn" id="p2ScA">전체로 되돌리기</button><div class="p2g-msg" id="p2M"></div>' +
      '<p class="p2g-small">저장하면 그 사람이 앱을 다시 열 때 바로 바뀌어요. 풀이 기록은 지워지지 않아요. 직접 고른 문제는 공개일(매일 오전 9시)이 지난 것부터 보여요.</p>', true);
    var chips = function (el, key, map) { el.innerHTML = '<button type="button" data-v="">전체</button>' + Object.keys(map).map(function (k) { return '<button type="button" data-v="' + k + '">' + map[k] + '</button>'; }).join(''); el.querySelectorAll('button').forEach(function (b) { b.onclick = function () { f[key] = b.dataset.v; draw(); }; }); };
    chips($('#p2PkS', o), 's', SN); chips($('#p2PkR', o), 'src', RN);
    function list() { var t = f.t.trim(); return pickPool().filter(function (x) { return (!f.s || x.s === f.s) && (!f.src || x.src === f.src || (f.src === 'adj' && x.adj)) && (!t || x.q.indexOf(t) >= 0 || x.id === t) && (!f.only || sel[x.id]); }); }
    function draw() {
      o.querySelectorAll('[data-m]').forEach(function (b) { b.classList.toggle('on', b.dataset.m === mode); });
      $('#p2ScG', o).hidden = mode !== 'grp'; $('#p2ScP', o).hidden = mode !== 'pick'; $('#p2ScB', o).hidden = mode !== 'block';
      if (mode !== 'pick') return;
      $('#p2PkS', o).querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === f.s); });
      $('#p2PkR', o).querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === f.src); });
      $('#p2PkOnly', o).classList.toggle('on', f.only);
      var L = list(), n = Object.keys(sel).length;
      $('#p2PkN', o).textContent = '고른 문제 ' + n + '개 · 목록 ' + L.length + '개';
      var show = L.slice(0, 300);
      $('#p2PkL', o).innerHTML = show.map(function (x) { return '<label class="p2pk"><input type="checkbox" value="' + esc(x.id) + '"' + (sel[x.id] ? ' checked' : '') + '><span><small>' + SN[x.s] + ' · ' + RN[x.src] + (x.adj && x.src !== 'adj' ? ' · 손해사정사 기출' : '') + '</small>' + esc(x.q) + '</span></label>'; }).join('') + (L.length > show.length ? '<p class="p2a-e">' + (L.length - show.length) + '개 더 있어요 — 검색이나 과목으로 좁혀 보세요. (「보이는 것 모두 선택」은 목록 전체에 적용돼요)</p>' : '') + (L.length ? '' : '<p class="p2a-e">맞는 문제가 없어요.</p>');
    }
    $('#p2PkL', o).addEventListener('change', function (e) { var i = e.target; if (!i.value) return; if (i.checked) sel[i.value] = 1; else delete sel[i.value]; $('#p2PkN', o).textContent = '고른 문제 ' + Object.keys(sel).length + '개 · 목록 ' + list().length + '개'; });
    var tt = 0; $('#p2PkT', o).oninput = function (e) { clearTimeout(tt); tt = setTimeout(function () { f.t = e.target.value; draw(); }, 200); };
    $('#p2PkAll', o).onclick = function () { list().forEach(function (x) { sel[x.id] = 1; }); draw(); };
    $('#p2PkNone', o).onclick = function () { list().forEach(function (x) { delete sel[x.id]; }); draw(); };
    $('#p2PkOnly', o).onclick = function () { f.only = !f.only; draw(); };
    o.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { mode = b.dataset.m; draw(); }; });
    draw();
    async function save(v) {
      msg(o, '저장 중…', true);
      var r = await st.sb.rpc('quiz_admin_set_scope', { p_email: email, p_scope: v });
      if (r.error) { msg(o, '저장 실패: ' + r.error.message); return; }
      msg(o, '저장했어요: ' + scopeLabel(v), true);
      if (email === (st.user.email || '').toLowerCase()) { if (v) wr(SCOPEK, enc(JSON.stringify(normScope(v) || v))); else rm(SCOPEK); setTimeout(function () { location.reload(); }, 700); return; }
      setTimeout(function () { o.close(); done && done(); }, 600);
    }
    $('#p2ScS', o).onclick = function () {
      if (mode === 'block') { if (email === (st.user.email || '').toLowerCase()) { msg(o, '내 계정에는 쓸 수 없어요.'); return; } save({ block: true }); return; }
      if (mode === 'pick') { var ids = Object.keys(sel); if (!ids.length) { msg(o, '문제를 하나 이상 골라 주세요.'); return; } save(normScope({ ids: ids })); return; }
      var pick = function (g, all) { var v = [].slice.call(o.querySelectorAll('input[data-g="' + g + '"]:checked')).map(function (i) { return i.value; }); return v.length === all.length ? null : v; };
      var sj = pick('subj', SC_SUBJ), sr = pick('src', SC_SRC);
      if ((sj && !sj.length) || (sr && !sr.length)) { msg(o, '과목과 문제 종류는 하나 이상 골라 주세요.'); return; }
      save(normScope({ subj: sj, src: sr }));
    };
    $('#p2ScA', o).onclick = function () { save(null); };
  }
  function tempPw(email) {
    var o = sheet('<h2>임시 비밀번호</h2><p class="p2g-p">' + esc(email) + '</p><form id="p2TF"><label>임시 비밀번호 <small>10자 이상</small><input id="p2T1" type="text" autocomplete="off" minlength="10" required></label><button class="p2g-btn pri" type="submit">정하기</button></form><div class="p2g-msg" id="p2M"></div><p class="p2g-small">본인에게 직접 알려 주고, 로그인 후 설정 → 「비밀번호 바꾸기」를 하게 하세요.</p>');
    $('#p2TF', o).onsubmit = async function (e) { e.preventDefault(); var i = $('#p2T1', o); var r = await st.sb.rpc('admin_set_password', { p_email: email, p_password: i.value }); i.value = ''; msg(o, r.error ? '실패: ' + r.error.message : '정했어요. 본인에게 알려 주세요.', !r.error); };
  }

  function legacy() { entered = true; var s = document.createElement('script'); s.src = 'app.js?v=' + (window.BUILD || ''); document.body.appendChild(s); }
  /* ── 관리자 전용: 새 가입 알림 ── */
  var SEEN = 'promo2-seen-pend', pill = null;
  function seenSet() { try { return JSON.parse(rd(SEEN, '[]')); } catch (e) { return []; } }
  async function watchPending(first) {
    if (!st.me || !st.me.is_admin || document.visibilityState === 'hidden' || document.querySelector('.p2s-ov')) return;
    var r; try { r = await st.sb.rpc('quiz_admin_users'); } catch (e) { return; } if (!r || r.error) return;
    var P = (r.data || []).filter(function (x) { return x.status === 'pending'; });
    var seen = seenSet(), fresh = P.filter(function (x) { return seen.indexOf(x.email) < 0; });
    setPill(P.length);
    if (fresh.length) {
      wr(SEEN, JSON.stringify(seen.concat(fresh.map(function (x) { return x.email; })).slice(-200)));
      try { if (navigator.vibrate) navigator.vibrate([20, 40, 20]); } catch (e) { }
      var o = sheet('<div class="p2n-hd"><span>🔔</span><div><h2>새 가입 요청 ' + fresh.length + '명</h2><p class="p2g-p">승인하면 바로 쓸 수 있어요.</p></div></div>' +
        fresh.map(function (x) { return '<div class="p2a-r"><div class="p2a-h"><div><b>' + esc(x.name || '(이름 없음)') + '</b><small>' + esc(x.email) + ' · ' + ago(x.created_at) + '</small></div><div class="p2a-act"><button class="p2a-b ok" data-ap="' + esc(x.email) + '">승인</button><button class="p2a-b" data-rj="' + esc(x.email) + '">거절</button></div></div></div>'; }).join('') +
        '<div class="p2g-msg" id="p2M"></div><button class="p2g-btn" id="p2All">사용자 관리 전체 보기</button>');
      o.querySelectorAll('[data-ap],[data-rj]').forEach(function (b) {
        b.onclick = async function () {
          if (b.dataset.rj && b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = '한 번 더'; return; }
          var rr = b.dataset.ap ? await st.sb.rpc('quiz_admin_set', { p_email: b.dataset.ap, p_status: 'approved' }) : await st.sb.rpc('quiz_admin_reject', { p_email: b.dataset.rj });
          msg(o, rr.error ? '실패: ' + rr.error.message : (b.dataset.ap ? b.dataset.ap + ' 승인했어요.' : b.dataset.rj + ' 가입을 거절했어요.'), !rr.error);
          if (!rr.error) { var row = b.closest('.p2a-r'); if (row) row.remove(); setPill(Math.max(0, (pill && +pill.dataset.n || 1) - 1)); }
        };
      });
      $('#p2All', o).onclick = function () { o.close(); setTimeout(adminPanel, 240); };
    }
  }
  function setPill(n) {
    if (!pill) { pill = document.createElement('button'); pill.className = 'p2-pill'; pill.onclick = adminPanel; document.body.appendChild(pill); }
    pill.dataset.n = n; pill.hidden = !n; pill.innerHTML = '🔔 승인 대기 <b>' + n + '</b>';
  }
  function startWatch() {
    if (!st.me || !st.me.is_admin) return;
    setTimeout(function () { watchPending(true); }, 2500);
    setInterval(watchPending, 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') watchPending(); });
  }

  /* ── 로그인 후 사용설명서 (내용이 바뀔 때마다 한 번) ── */
  var GUIDE_V = '2026-11-06c', GUIDE_K = 'promo2-guide';
  function guide(force) {
    if (!force && rd(GUIDE_K, '') === GUIDE_V) return false;
    var o = sheet('<div class="p2n-hd"><span style="background:var(--accent-soft)">📘</span><div><h2>사용설명서</h2><p class="p2g-p">' + esc((st.me && st.me.name) ? st.me.name + '님, ' : '') + '처음 한 번만 읽어 주세요.</p></div></div>' +
      '<div class="p2u"><h3>🗓️ 업데이트 일정</h3><ul>' +
      '<li><b>매일 오전 9시</b> 새 문제가 열려요. 홈의 「오늘 공개된 새 문제」에서 모아 풀 수 있어요.</li>' +
      '<li><b>오늘의 한 문제·실전 제1회·제2회</b>도 매일 오전 9시에 바뀌어요.</li>' +
      '<li>앱이 새 버전이면 다시 열 때 <b>자동으로 최신</b>으로 바뀌어요.</li></ul>' +
      '<h3>🧭 이렇게 쓰세요</h3><ul>' +
      '<li><b>홈</b> — 안 푼 문제 이어 풀기, 오늘의 복습, 기출 빈출 쟁점</li>' +
      '<li><b>연습</b> — 과목별 풀이, 문제 검색, <b>암기 카드</b>(핵심 숫자·기간·요건)</li>' +
      '<li><b>오답노트</b> — 틀린 문제·별표 문제. 틀리면 1일 뒤, 그 복습에서 맞히면 3일 뒤, 또 맞히면 7일 뒤 다시 나와요(복습일 전에 다시 맞혀도 단계는 그대로)</li>' +
      '<li><b>모의고사</b> — 실제와 같은 50문항(자배법·손해사정·보험계약법·공제약관 각 12, 상식 2)·90분, 답안지(OMR)로 빈 문항 확인</li>' +
      '<li><b>중간 점수</b> — 풀다가 1/4·절반·3/4 지점에서 지금까지 점수가 떠요. 위쪽 문항 번호(모의고사는 남은 시간)를 누르면 언제든 볼 수 있어요</li>' +
      '<li><b>목표 점수</b> — 실제 합격은 42명 중 상위 30% 상대평가예요. 앱의 「목표 달성 확률」은 예년 기준선인 <b>오답 4개 이하</b>를 맞힐 확률을 추정한 값이고, 다른 응시자 점수는 반영하지 않아요</li>' +
      '<li><b>리포트</b> — 과목별 정답률·목표 달성 예측·설정</li>' +
      '<li>PC에서는 <b>문제은행·인쇄(PDF)</b>와 키보드(1~5 선택, Enter 다음)를 쓸 수 있어요</li></ul>' +
      '<h3>⚠️ 주의사항</h3><ul>' +
      '<li>시험 공고 과목 기준으로 만든 <b>비공식 학습용 예상문제</b>예요. 실제 출제와 다를 수 있어요.</li>' +
      '<li>문제나 해설이 이상하면 문제 아래 <b>「이 문제 이상해요」</b>로 알려 주세요. 바로 고쳐요.</li>' +
      '<li>풀이 기록은 내 계정에 저장되고, <b>관리자는 학습 현황(푼 문제 수·정답률·모의고사 점수)</b>을 볼 수 있어요.</li>' +
      '<li>계정은 본인만 쓰고, 공용 PC에서는 설정 → <b>로그아웃</b> 해 주세요.</li>' +
      '<li>휴대폰은 공유 → 「홈 화면에 추가」로 앱처럼 쓰면 편해요.</li></ul>' +
      '<p class="p2u-c">문의 · 관리자 김민기 &nbsp;|&nbsp; 이 설명서는 설정 → 「사용설명서」에서 다시 볼 수 있어요.</p></div>' +
      '<button class="p2g-btn pri" id="p2GOk">확인했어요</button>');
    var done = function () { wr(GUIDE_K, GUIDE_V); };
    $('#p2GOk', o).onclick = function () { done(); o.close(); setTimeout(function () { watchPending(); }, 400); };
    $('.p2s-x', o).addEventListener('click', done);
    return true;
  }

  window.P2A = { settingsHTML: settingsHTML, bindSettings: bindSettings, me: null, sync: function () { return push(); } };

  /* ── 시작 ── */
  async function boot() {
    if (!window.supabase || !window.supabase.createClient) { screen('<h1>불러오지 못했어요</h1><p class="p2g-p">인터넷 연결을 확인하고 새로고침해 주세요.</p>'); return; }
    st.sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { storageKey: 'promo2-sb', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    var c = cachedAuth();
    var got = await st.sb.auth.getSession(), session = got.data && got.data.session;
    if (!session) {
      // 서버 준비 전(진급시험용 SQL 미적용)이면 예전처럼 로그인 없이 열기
      try { var pr = await st.sb.rpc('quiz_me'); var er = pr.error; if (er && (er.code === 'PGRST202' || /Could not find the function/i.test(er.message || ''))) { window.P2A = null; legacy(); return; } } catch (e) { }
      var had = rd(KEY, ''); if (had && !rd(LASTEMAIL, '')) { showLogin('', 'up', true); return; }
      showLogin(); return;
    }
    if (c && c.uid === session.user.id && c.status === 'approved') { // 빠른 시작: 지난번 승인 상태로 바로 열고 뒤에서 확인
      st.user = session.user; st.me = c;
      await Promise.race([pull(), new Promise(function (r) { setTimeout(r, 2500); })]);
      enter();
      st.sb.rpc('quiz_me').then(function (r) {
        var me = r.data && (Array.isArray(r.data) ? r.data[0] : r.data);
        if (!r.error && me && me.status !== 'approved') { rm(AUTHC); location.reload(); return; }
        if (!r.error && me) { st.me.is_admin = !!me.is_admin; st.me.name = me.name || st.me.name; wr(AUTHC, JSON.stringify(st.me)); }
      }).catch(function () { });
      return;
    }
    afterLogin(session);
    st.sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT' && entered) location.reload(); });
  }
  /* 새 버전 확인: 앱을 백그라운드에서 다시 열 때도 확인해서 최신으로 */
  var lastChk = 0;
  function checkVer() {
    if (!window.BUILD || location.protocol === 'file:' || Date.now() - lastChk < 60000) return; lastChk = Date.now();
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.v || j.v === window.BUILD) return;
      // 학습 중 새 버전은 앱이 답안과 타이머를 보존하고 안전한 시점에 반영한다.
      if (window.P2RequestVersion) { window.P2RequestVersion(j.v); return; }
      var k = 'promo2-reloaded-' + j.v; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { }
      if (st.timer) { clearTimeout(st.timer); push(); }
      setTimeout(function () { location.replace(location.pathname + '?v=' + j.v + location.hash); }, 300);
    }).catch(function () { });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkVer(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(function () { }); } catch (e) { } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
