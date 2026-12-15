(function(){
const KEY='promo2-quiz-v3';
const EXAM={date:'2026-12-18', label:'2026. 12. 18.(금) 11:00', min:90, n:50};
/* 매일 오전 9시(KST) 공개: rel 날짜가 오늘(UTC 기준 = KST 9시 경계)보다 뒤면 숨김 */
const ALL0=QUESTIONS.concat((typeof window!=='undefined'&&window.PAST&&window.PAST.qs)||[]); // 기출 원본(past.js)도 연습·통계에 포함
const DRILLX=(typeof window!=='undefined'&&window.DRILL)||null; if(DRILLX) DRILLX.qs.forEach(q=>ALL0.push(q)); // 보내준 예상문제(drill.js, user:1)
// 2026. 11. 27. 사용자별 문제 범위: 관리자가 사용자 관리에서 지정(auth.js → window.P2SCOPE = {subj:[F,E,D,Y,G], src:[site,user,past]}). 없으면 전부.
let SCOPE=(typeof window!=='undefined'&&window.P2SCOPE)||null; try{ if(typeof window!=='undefined') delete window.P2SCOPE; }catch(_){} // 읽은 뒤 전역에서 지움(콘솔에서 바로 안 보이게)
const srcOf=q=>q.past?'past':q.user?'user':'site';
// 손해사정사 시험 기출 원문: 보내준 문제 중 「제N회(연도) 기출」 세트 + 발문에 (제N회 기출) 표시가 있는 문제
const ADJ=new Set(); if(DRILLX){ (DRILLX.sets||[]).filter(x=>/회\(\d{4}\) 기출/.test(x.name)).forEach(x=>x.ids.forEach(i=>ADJ.add(i))); DRILLX.qs.filter(q=>/제\s*\d+\s*회[^)]*기출/.test(q.q)).forEach(q=>ADJ.add(q.id)); }
const SCOPE_IDS=SCOPE&&Array.isArray(SCOPE.ids)?new Set(SCOPE.ids):null; // 관리자가 직접 고른 문제만
const inScope=q=>{ if(!SCOPE) return true; if(SCOPE_IDS) return SCOPE_IDS.has(q.id); const sj=(SUBJECTS.find(x=>x.secs.includes(q.sec))||{}).id;
  return (!Array.isArray(SCOPE.subj)||SCOPE.subj.includes(sj))&&(!Array.isArray(SCOPE.src)||SCOPE.src.includes(srcOf(q))||(SCOPE.src.includes('adj')&&ADJ.has(q.id))); };
if(SCOPE&&!ALL0.some(inScope)) SCOPE=null; // 범위에 맞는 문제가 하나도 없으면 전체로
const ALL_QUESTIONS=SCOPE?ALL0.filter(inScope):ALL0;
if(SCOPE){ for(let i=SUBJECTS.length-1;i>=0;i--){ const sub=SUBJECTS[i]; if(!ALL_QUESTIONS.some(q=>sub.secs.includes(q.sec))) SUBJECTS.splice(i,1); } SUBJECTS.forEach(sub=>{ sub.n=Math.min(sub.n,ALL_QUESTIONS.filter(q=>sub.secs.includes(q.sec)).length); }); if(SUBJECTS.length){ EXAM.n=SUBJECTS.reduce((a,x)=>a+x.n,0); EXAM.min=Math.max(10,Math.round(90*EXAM.n/50)); } } // 범위 밖(문제 0개) 과목은 목록·모의고사·통계에서도 뺀다
let REL_DAY='', activeQuestions=[], HOT_IDS=[], FRESH_IDS=[];
// 진행 중인 시험은 공개 목록이 바뀌어도 같은 문항과 답안을 유지한다.
const byId=Object.fromEntries(ALL_QUESTIONS.map(q=>[q.id,q]));
if(SCOPE&&DRILLX){ DRILLX.sets=DRILLX.sets.map(x=>Object.assign({},x,{ids:x.ids.filter(id=>byId[id])})).filter(x=>x.ids.length); } // 연습 문제집 세트도 범위 안 문항만
const PASTX=(()=>{ const p=(typeof window!=='undefined'&&window.PAST)||null; if(!p||!SCOPE) return p; // 사내 기출: 범위 밖 문항·빈 회차는 뺀다
  const f=a=>(a||[]).filter(id=>byId[id]); const sets=(p.sets||[]).map(x=>Object.assign({},x,{ids:f(x.ids)})).filter(x=>x.ids.length); return sets.length?Object.assign({},p,{sets,uniqA:f(p.uniqA),uniqL:f(p.uniqL)}):null; })();
const YESX=(()=>{ const y=(typeof window!=='undefined'&&window.YESANG)||null; if(!y||!SCOPE) return y; // 예상문제지(yesang.js): 과목별 세트 — 범위 밖 문항·빈 세트는 뺀다
  const sets=y.sets.map(x=>Object.assign({},x,{ids:x.ids.filter(id=>byId[id])})).filter(x=>x.ids.length); return sets.length?Object.assign({},y,{sets}):null; })();
const G8X=(()=>{ const g=(typeof window!=='undefined'&&window.G8)||null; if(!g) return null; const ids=g.ids.filter(id=>byId[id]); return ids.length?Object.assign({},g,{ids}):null; })(); // 기출문제(경상환자 8주초과 관련): 범위 밖이면 숨김
// 2026. 12. 10. 범위 지정 사용자는 PDF(전체 문항) 버튼을 숨긴다 — 범위가 다르다는 게 드러나지 않게
// 2026. 11. 18. 개정: 실제 시험은 간결한 기본 문제 — 계산 문항·해상/운송보험 문항은 연습·모의고사·통계에서 뺀다(기록은 보존)
const HIDE_RE=/해상|운송보험|운송인|선박|적하|공동해손|선하증권/;
// 기출 형식(발문 한 줄·짧은 보기·사례/<보기> 없음·판례 번호 없는 발문)에 맞지 않는 문항도 고쳐 쓰기 전까지 숨긴다(tools/fmtcheck.js와 같은 기준)
const CASE_NO=/\d{2,4}(다|두|도|나|가합|가단)\d{2,}/;
const offFormat=q=>!!(q.case||q.box||q.q.length>80||(q.opts||[]).join('').length/4>60||(q.opts||[]).some(o=>o.length>75)||CASE_NO.test(q.q));
// 2026. 11. 24.: 사용자가 보내 준 예상문제(user:1, drill.js)는 숨김 규칙 예외로 전부 노출
const isHidden=q=>!q.past&&!q.user&&(q.off||(q.tags||[]).includes('계산')||HIDE_RE.test(q.q+(q.opts||[]).join(''))||offFormat(q));
function refreshRelease(){
  const day=dayKey9(); if(day===REL_DAY) return false;
  REL_DAY=day;
  activeQuestions=ALL_QUESTIONS.filter(q=>!q.drill&&!isHidden(q)&&(!q.rel||q.rel<=day));
  HOT_IDS=activeQuestions.filter(q=>q.hot&&q.hot.y/q.hot.of>=0.6).map(q=>q.id);
  FRESH_IDS=activeQuestions.filter(q=>q.rel===day).map(q=>q.id);
  return true;
}
refreshRelease();
const secOf=Object.fromEntries(SECTIONS.map(s=>[s.id,s]));
const subjOf=Object.fromEntries(SUBJECTS.map(s=>[s.id,s]));
const subjOfSec=s=>SUBJECTS.find(x=>x.secs.includes(s));
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const app=$('#app'), dock=$('#dock'), dockIn=$('#dockIn');
const isHard=q=>q.level==='고난도';
const isOk=(q,p)=>p===q.ans;
// 보기 순서를 섞어도 되는 문항(숫자 오름차순·개수형·괄호·합답형은 제외)
const canShuffle=q=>q.style!=='수능형'&&!(q.tags||[]).some(t=>['계산','괄호','개수형','핵심숫자'].includes(t))&&!q.box;

let store={ans:{},star:[],sess:null,best:{},round:1,log:{},srs:{},hist:[],goal:20,trk:{},pass:92};
const today=()=>{const d=new Date(Date.now()+9*3600000);return d.toISOString().slice(0,10);};
const DAY=86400000, STEPS=[1,3,7];
store.cfg=Object.assign({theme:'system',sound:true,vib:true},store.cfg||{});
function applyTheme(){ document.documentElement.dataset.fs=store.cfg.fs||'m'; const t=store.cfg.theme; if(t==='system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme=t; }
applyTheme();
let actx=null;
function sfx(ok){ if(!store.cfg.sound) return; try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume(); const now=actx.currentTime;
  const notes=ok==='combo'?[[784,0],[988,.08],[1175,.16],[1568,.26]]:ok?[[1046.5,0],[1318.5,.07],[1568,.14]]:[[220,0],[164.8,.1]];
  notes.forEach(([f,t],k)=>{ const o=actx.createOscillator(), g=actx.createGain(); o.type=ok?'sine':'triangle'; o.frequency.value=f; const peak=ok?0.15:0.2, dur=ok?(k===notes.length-1?0.38:0.16):0.22; g.gain.setValueAtTime(0.0001,now+t); g.gain.exponentialRampToValueAtTime(peak,now+t+0.012); g.gain.exponentialRampToValueAtTime(0.0001,now+t+dur); o.connect(g); g.connect(actx.destination); o.start(now+t); o.stop(now+t+dur+0.02); }); }catch(e){} }
let hapt=null;
function iosHaptic(){ try{ if(!hapt){ hapt=document.createElement('label'); hapt.setAttribute('aria-hidden','true'); hapt.style.cssText='position:fixed;left:-200px;top:0;opacity:0;pointer-events:none'; hapt.innerHTML='<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hapt);} hapt.click(); }catch(e){} }
function buzz(ms){ if(!store.cfg.vib) return; if(navigator.vibrate){ try{navigator.vibrate(ms);}catch(e){} } else { iosHaptic(); if(Array.isArray(ms)) setTimeout(iosHaptic,130); } }
try{const s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s) store=Object.assign(store,s);}catch(e){}
// 문제를 크게 고치면 q.rev를 올린다 → 옛 문제로 남은 풀이·복습 기록은 지워 '안 푼 문제'로 되돌린다(별표는 유지)
function purgeStale(){let n=0;const by={};(typeof ALL_QUESTIONS!=='undefined'?ALL_QUESTIONS:QUESTIONS).forEach(q=>{if(q.rev)by[q.id]=q.rev;});for(const id of Object.keys(store.ans||{})){if(by[id]&&(store.ans[id].rv||0)<by[id]){delete store.ans[id];if(store.srs)delete store.srs[id];n++;}}return n;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){}}
if(purgeStale()) save();
function record(q,pick){const p=store.ans[q.id]||{n:0}; const ok=isOk(q,pick); store.ans[q.id]=Object.assign({pick,ok,n:p.n+1,t:Date.now(),f:p.n?(p.f!==undefined?p.f:null):ok},q.rev?{rv:q.rev}:{}); // f: 처음 풀었을 때 정답 여부(반복 풀이로 정답률이 부풀려지는 것과 구분)
  if(q.drill){ const d=today(); store.log[d]=store.log[d]||{n:0,o:0}; store.log[d].n++; if(ok) store.log[d].o++; return; } // 연습 문제집은 과목 정답률·복습에서 제외
  const sj=subjOfSec(q.sec).id; store.trk=store.trk||{}; store.trk[sj]=((store.trk[sj]||'')+(ok?'1':'0')).slice(-80);
  const d=today(); store.log[d]=store.log[d]||{n:0,o:0}; store.log[d].n++; if(ok) store.log[d].o++;
  const r=store.srs[q.id];
  // 간격 복습: 직전 복습(또는 오답)일 기준. 틀리면 1일 뒤 → 그 복습일에 맞히면 3일 뒤 → 또 맞히면 7일 뒤 → 맞히면 완료.
  // 복습 예정 시각 전에 다시 풀어 맞힌 것은 일반 재풀이로 보고 단계를 올리지 않는다(틀리면 처음부터).
  if(!ok) store.srs[q.id]={step:0,due:Date.now()+STEPS[0]*DAY};
  else if(r&&r.due<=Date.now()){ const st=r.step+1; if(st>=STEPS.length) delete store.srs[q.id]; else store.srs[q.id]={step:st,due:Date.now()+STEPS[st]*DAY}; }
}
// 합격 예측: 과목별 최근 80개 서로 다른 문항의 마지막 답안(같은 문제 반복은 1개로)으로 정답률을 Beta(1+o,1+x)로 보고,
// 시험 문항 수(SUBJECTS.n)대로 합산한 정답 수 분포를 정규근사해 '오답 maxWrong()개 이하'가 될 확률을 계산
function erf(x){const t=1/(1+0.3275911*Math.abs(x));const y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);return x>=0?y:-y;}
const Phi=z=>0.5*(1+erf(z/Math.SQRT2));
function predict(){
  let tot=0, correct=0, mu=0, v=0; const per=SUBJECTS.map(sub=>{
    const answers=activeQuestions.filter(q=>sub.secs.includes(q.sec)&&store.ans[q.id])
      .map(q=>store.ans[q.id]).sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,80);
    const n=answers.length, o=answers.filter(a=>a.ok).length; tot+=n; correct+=o;
    const a=1+o, b=1+n-o, p=a/(a+b), vp=a*b/((a+b)**2*(a+b+1));
    mu+=sub.n*p; v+=sub.n*p*(1-p)+sub.n*sub.n*vp;
    return {sub,n,p:n?o/n:0};
  });
  const need=EXAM.n-maxWrong(), prob=1-Phi((need-0.5-mu)/Math.sqrt(v));
  return {tot, rate:tot?Math.round(correct/tot*100):0, score:Math.round(mu/EXAM.n*100), wrong:Math.round(EXAM.n-mu), prob:Math.round(prob*100), per, ready:tot>=20};
}
function maxWrong(){ return Math.round((100-(store.pass||92))/2); }
if(!store.passV2){ store.pass=92; store.passV2=1; }
const dueIds=()=>Object.keys(store.srs).filter(id=>byId[id]&&store.srs[id].due<=Date.now());
function streak(){ let n=0; let t=new Date(Date.now()+9*3600000); for(;;){ const k=t.toISOString().slice(0,10); if(store.log[k]&&store.log[k].n>0){n++; t=new Date(t-DAY);} else { if(n===0&&k===today()){ t=new Date(t-DAY); continue; } break; } } return n; }
const isStar=id=>store.star.includes(id);
function toggleStar(id){store.star=isStar(id)?store.star.filter(x=>x!==id):store.star.concat(id); store.starT=store.starT||{}; store.starT[id]=Date.now(); save();}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const top=()=>window.scrollTo({top:0});
let lastShown='', tick=null, quitArmed=false, sheetOpen=false, view='home', introPaper='p1', noteTab='wrong';

/* ── 시험지: 과목별 고난도 우선, 단원 고르게 ── */
function pool(sub){
  const lists=sub.secs.map(s=>activeQuestions.filter(q=>q.sec===s));
  const inter=f=>{const out=[];const ls=lists.map(l=>l.filter(f));let i=0;while(ls.some(l=>l.length)){const l=ls[i%ls.length];if(l.length)out.push(l.shift());i++;}return out;};
  return {hard:inter(isHard), norm:inter(q=>!isHard(q))};
}
function paper(k){
  const ids=[];
  SUBJECTS.forEach(sub=>{const p=pool(sub);
    const pick=p.hard.filter((q,i)=>i%2===k).concat(p.norm.filter((q,i)=>i%2===k)).slice(0,sub.n);
    ids.push(...pick.map(q=>q.id));});
  return ids;
}
function randomPaper(){
  const ids=[];
  SUBJECTS.forEach(sub=>{const p=pool(sub); const nh=Math.min(p.hard.length,Math.ceil(sub.n*0.4));
    const pick=shuffle(p.hard).slice(0,nh).concat(shuffle(p.norm).slice(0,sub.n-nh));
    ids.push(...shuffle(pick).map(q=>q.id));});
  return ids;
}
const PAPERS=[{id:'p1',name:'실전 제1회',desc:'매일 오전 9시 새 시험지',ic:'1',ids:()=>dailyPaper(0)},{id:'p2',name:'실전 제2회',desc:'매일 오전 9시 새 시험지',ic:'2',ids:()=>dailyPaper(1)},{id:'pr',name:'랜덤 실전',desc:'열 때마다 새로 출제',ic:'R',ids:randomPaper}];

/* ── 세션 ── */
function start(ids,title,mode,extra){
  refreshRelease();
  if(!ids.length) return;
  const mix=!!(extra&&extra.mix);
  const perm=ids.map(id=>{const q=byId[id];const base=q.opts.map((_,i)=>i);return mix&&canShuffle(q)?shuffle(base):base;});
  store.sess=Object.assign({n0:ids.length,t0:Date.now(),combo:0,best:0,ids,title,mode,perm,i:0,picks:Array(ids.length).fill(null),rev:{},done:false,end:mode==='mock'?Date.now()+EXAM.min*60000:null},extra||{});
  save(); quitArmed=false; sheetOpen=false; view='quiz'; render(); top();
}
function finish(){
  const s=store.sess; if(!s||s.done) return;
  clearInterval(tick);
  if(s.mode==='mock'){
    s.ids.forEach((id,i)=>record(byId[id],s.picks[i]));
    const sc=s.ids.filter((id,i)=>isOk(byId[id],s.picks[i])).length*2;
    if(s.paper) store.best[s.paper]=Math.max(store.best[s.paper]||0,sc);
    const by={}; SUBJECTS.forEach(sub=>{const idx=s.ids.map((id,i)=>i).filter(i=>sub.secs.includes(byId[s.ids[i]].sec)); if(idx.length) by[sub.id]=[idx.filter(i=>isOk(byId[s.ids[i]],s.picks[i])).length,idx.length];});
    store.hist=(store.hist||[]).concat({name:s.title,sc,d:today(),by}).slice(-20);
  }
  s.done=true; s.tEnd=Date.now(); save(); render(); top(); setTimeout(()=>checkBadges(),900);
}

/* ── 홈·탭 ── */
const IC={
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z"/>',
  study:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/><path d="M8 7h8M8 11h6"/>',
  exam:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  flame:'<path d="M12 22c4 0 7-2.7 7-6.8 0-3.6-2.4-5.8-4-8.2-.6 2-1.6 3-3 3.6.4-3-1-6-4-8.6.3 3.6-3 6.1-3 10.4C5 18.7 8 22 12 22z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  shuffle:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  calc:'<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h4"/>',
  repeat:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  note:'<path d="M6 3h9l5 5v13H6z"/><path d="M14 3v6h6M9 13h7M9 17h5"/>',
  share:'<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  medal:'<circle cx="12" cy="15" r="6"/><path d="M8.5 9.5 6 3h4l2 4 2-4h4l-2.5 6.5"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  chev:'<path d="m9 6 6 6-6 6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};
function go(v,after){ const f=()=>{ view=v; render(); top(); after&&after(); }; if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){ try{ const t=document.startViewTransition(f); if(t){ const no=()=>{}; t.ready&&t.ready.catch(no); t.finished&&t.finished.catch(no); t.updateCallbackDone&&t.updateCallbackDone.catch(no); } return; }catch(e){} } f(); }
const ico=(k,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const TABS=[['home','홈','home'],['study','연습','study'],['note','오답노트','note'],['exam','모의고사','exam'],['report','리포트','chart']];
const tabbar=document.getElementById('tabbar');
function showTabs(cur){ tabbar.hidden=false; dock.hidden=true; tabbar.innerHTML=`<div class="wrap tabs">`+TABS.map(([v,l,i])=>`<button data-tab="${v}" aria-current="${cur===v}">${ico(i)}${tabBadge(v)}<span>${l}</span></button>`).join('')+`</div>`; tabbar.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ if(view!==b.dataset.tab) go(b.dataset.tab); else window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }); }
function hideTabs(){ tabbar.hidden=true; }
function dday(){ const d=Math.ceil((new Date(EXAM.date+'T00:00:00+09:00')-new Date())/86400000); return d>0?`D-${d}`:d===0?'D-DAY':'시험 종료'; }
function gauge(pct,ready){
  const r=80, c=Math.PI*r, v=ready?Math.max(0,Math.min(100,pct)):0, cls=!ready?'na':v>=70?'hi':v>=40?'mid':'lo';
  return `<svg class="gauge ${cls}" viewBox="0 0 200 112" role="img" aria-label="목표 달성 확률 ${ready?v+'%':'계산 전'}"><defs><linearGradient id="ggrad" x1="0" x2="1"><stop offset="0" stop-color="#9fe7ff"/><stop offset=".55" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe066"/></linearGradient></defs><path d="M20 100 A80 80 0 0 1 180 100" class="g-bg"/><path d="M20 100 A80 80 0 0 1 180 100" class="g-fg" style="stroke-dasharray:${c};stroke-dashoffset:${c*(1-v/100)}"/><text x="100" y="86" class="g-v">${ready?v+'%':'–'}</text><text x="100" y="106" class="g-l">목표 달성 확률</text></svg>`;
}
function stats(){
  const N=activeQuestions.length, done=activeQuestions.filter(q=>store.ans[q.id]), ok=done.filter(q=>store.ans[q.id].ok).length;
  return {N,done:done.length,ok,wrongIds:activeQuestions.filter(q=>store.ans[q.id]&&!store.ans[q.id].ok).map(q=>q.id),newIds:activeQuestions.filter(q=>!store.ans[q.id]).map(q=>q.id)};
}
function bindActs(){
  app.querySelectorAll('[data-act]').forEach(b=>{ const f=ACTS[b.dataset.act]; if(f){ b.onclick=e=>{e.stopPropagation();f(b);}; b.onkeydown=e=>{if(e.key==='Enter')f(b);}; } });
}
const ACTS={
  resume:()=>{view='quiz';render();top();},
  go:()=>start(stats().newIds,'안 푼 문제','practice',{mix:true}),
  newround:()=>{store.round=(store.round||1)+1; save(); start(shuffle(activeQuestions.map(q=>q.id)),`${store.round}회독`,'practice',{mix:true});},
  review:()=>start(shuffle(dueIds()),'오늘의 복습','practice',{mix:true,loop:true}),
  rand:()=>start(shuffle(activeQuestions.map(q=>q.id)).slice(0,10),'랜덤 10문제','practice',{mix:true}),
  hard:()=>start(shuffle(activeQuestions.filter(isHard).map(q=>q.id)),'고난도','practice',{mix:true}),
  daily:()=>start([dailyQ().id],'오늘의 한 문제','practice',{daily:true}),
  hot:()=>{ const wr=HOT_IDS.filter(id=>store.ans[id]&&!store.ans[id].ok), nx=HOT_IDS.filter(id=>!store.ans[id]); const ids=wr.concat(nx); start(ids.length?ids.slice(0,20):shuffle(HOT_IDS).slice(0,20),'기출 빈출 쟁점','practice',{mix:true}); },
  fresh:()=>{ const nx=FRESH_IDS.filter(id=>!store.ans[id]); start(shuffle(nx.length?nx:FRESH_IDS),'오늘의 새 문제','practice',{mix:true}); },
  corrected:()=>start(activeQuestions.filter(q=>q.updated).map(q=>q.id),'내용이 보완된 문제','practice',{mix:true}),
  lastcheck:()=>{ const ids=lastCheckIds(); if(ids.length) start(ids,'마지막 점검','practice',{mix:true}); },
  flash:()=>flashPick(),
  setgoal:()=>{ const p=planInfo(); store.goal=Math.min(50,Math.max(10,p.need)); save(); toast(`하루 목표를 ${store.goal}문제로 맞췄어요`); render(); },
  guide:()=>installGuide(),
  starq:()=>{const ids=starIds(); if(ids.length) start(shuffle(ids),'별표 문제','practice',{mix:true});},
  wrong:()=>start(shuffle(stats().wrongIds),'오답 정복','practice',{mix:true,loop:true}),
  subj:b=>{const sub=subjOf[b.dataset.id];start(activeQuestions.filter(q=>sub.secs.includes(q.sec)).map(q=>q.id),sub.name,'practice',{mix:true});},
  chap:b=>{const x=b.dataset.id;start(activeQuestions.filter(q=>q.sec===x).map(q=>q.id),'공제약관 · '+secOf[x].name,'practice',{mix:true});},
  paper:b=>{introPaper=b.dataset.id;go('intro');},
  drill:b=>{const x=DRILLX&&DRILLX.sets.find(t=>t.id===b.dataset.id); if(x) start(x.ids.slice(),'연습 문제집 · '+x.name,'practice');},
  yes:b=>{ const x=YESX&&YESX.sets.find(t=>t.id===b.dataset.id); if(!x) return; const ids=x.ids.filter(id=>byId[id]); const nx=ids.filter(id=>!store.ans[id]); start(nx.length?nx:ids.slice(),'예상문제지 · '+x.name,'practice'); },
  g8:()=>{ if(!G8X) return; const ids=G8X.ids.filter(id=>byId[id]); const nx=ids.filter(id=>!store.ans[id]); start(nx.length?nx:ids.slice(),'기출문제(경상환자 8주초과)','practice'); },
  g8wrong:()=>{ if(!G8X) return; const ids=G8X.ids.filter(id=>store.ans[id]&&!store.ans[id].ok); if(ids.length) start(shuffle(ids),'경상환자 8주초과 · 틀린 문제','practice',{mix:true,loop:true}); },
  sumbook:b=>{ const st=bkSt(); st.open=null; st.sm=1; if(b&&b.dataset&&b.dataset.sub) st.sub=b.dataset.sub; save(); go('book'); },
  yeswrong:()=>{ const ids=yesIds().filter(id=>store.ans[id]&&!store.ans[id].ok); if(ids.length) start(shuffle(ids),'예상문제지 · 틀린 문제','practice',{mix:true,loop:true}); },
  pastgo:()=>{ const ids=pastIds(), nx=ids.filter(id=>!store.ans[id]); start(nx.length?nx:shuffle(ids),'사내 기출','practice',nx.length?{}:{mix:true}); },
  pastwrong:()=>{ const ids=pastIds().filter(id=>store.ans[id]&&!store.ans[id].ok); if(ids.length) start(shuffle(ids),'틀린 기출','practice',{mix:true,loop:true}); },
  past:b=>{const x=PASTX&&PASTX.sets.find(t=>t.id===b.dataset.id); if(x) start(x.ids.slice(),'기출 · '+x.name,'practice');},
  report:()=>go('report'),
  note:()=>go('note'),
  study:()=>go('study'),
  exam:()=>go('exam'),
  settings:()=>go('settings')
};
function quickGrid(st){
  const nh=activeQuestions.filter(isHard).length, ns=starIds().length, nw=st.wrongIds.length, due=dueIds().length;
  const c=(act,emo,t,sub,dis,cls)=>`<button class="hcard ${cls||''}" data-act="${act}" ${dis?'disabled':''}><span class="emo">${emo}</span><b>${t}</b><span>${sub}</span></button>`;
  return `<div class="hscroll">`+c('rand','🎲','랜덤 10문제','전 과목 섞어서',0,'c1')+c('wrong','🔁','오답 정복',nw?`${nw}문제 · 맞힐 때까지`:'틀린 문제가 없어요',!nw,'c2')+c('hard','💎','고난도만',`${nh}문제`,0,'c3')+c('starq','⭐','별표 문제',ns?`${ns}문제`:'☆를 눌러 모아요',!ns,'c4')+''+`</div>`;
}
function practiceBlock(){
  const best=Object.keys(store.best||{}).length?Math.max(...Object.values(store.best)):null;
  return `<div class="label">실전 대비<small>실제 시험 형식 그대로</small></div>`+pastCard()+g8Card()+yesCard()+`<button class="mockc anim" data-act="exam"><span class="pc-ic">⏱️</span><span class="pc-tx"><b>실전 모의고사</b><small>${EXAM.n}문항 · ${EXAM.min}분 · 매일 오전 9시 새 시험지${best!=null?` · 최고 ${best}점`:''}</small></span><span class="hc-go">응시 ›</span></button>`;
}
function home(){
  clearInterval(tick); showTabs('home');
  const st=stats(), s=store.sess, resumable=s&&!s.done&&s.mode!=='mock', allDone=!st.newIds.length, pr=predict();
  let h=`<div class="aurora"></div><header class="top-h"><div><span class="eyebrow">2급 진급시험 · ${esc(EXAM.label.split(' 11:00')[0])}</span><h1 class="title">합격까지 ${dday()}</h1></div><span class="hr"><button class="gear" data-act="settings" aria-label="설정">${ico('gear')}</button></span></header>`;
  h+=ddayCard();
  h+=`<section class="hero hero-x anim"><span class="hero-orb a"></span><span class="hero-orb b"></span>${pr.ready?`<span class="h-pill ${pr.prob>=70?'hi':pr.prob>=40?'mid':'lo'}"><i></i>${pr.prob>=70?'목표권이에요':pr.prob>=40?'조금만 더 힘내요':'집중 학습이 필요해요'}</span>`:`<span class="h-pill"><i></i>실력 분석 중</span>`}${gauge(pr.prob,pr.ready)}<p class="hero-msg">${pr.ready?`지금 실력이면 50문항 중 <b>${pr.wrong}개</b> 틀릴 것 같아요<small>목표 오답 ${maxWrong()}개 이하 · 상대평가 합격 확률은 아니에요</small>`:`문제를 <b>${20-pr.tot}개</b> 더 풀면<br>목표 달성 확률을 계산해 드려요`}</p>
    <div class="hero-stats"><div><b>${st.done}</b><span>푼 문제</span></div><div><b>${st.done?Math.round(st.ok/st.done*100):0}%</b><span>정답률</span></div><div><b>${st.wrongIds.length}</b><span>오답</span></div></div>
    ${resumable?`<button class="cta" data-act="resume">이어서 풀기 · ${esc(s.title)} ${s.i+1}/${s.ids.length}</button>`
      :allDone?`<button class="cta warm" data-act="newround">다 풀었어요! 보기 섞어서 ${store.round+1}회독</button>`
      :`<button class="cta" data-act="go">안 푼 문제 풀기 · ${st.newIds.length}문제</button>`}</section>`;
  h+=practiceBlock();
  h+=sumCard()+freshCard()+releaseStatus();
  const tn=(store.log[today()]||{n:0}).n, due=dueIds().length, stk=streak();
  h+=`<div class="label">오늘의 학습${stk?`<small class="streak">${ico('flame')} ${stk}일 연속</small>`:''}</div><div class="daily anim"><div class="goal"><div class="ring" style="--p:${Math.min(100,tn/store.goal*100)}"><b>${tn}</b><span>/${store.goal}</span></div><div class="gtx"><b>${tn>=store.goal?'오늘 목표 달성! 🎉':`목표까지 ${store.goal-tn}문제`}</b><span>틀리면 1일 뒤 → 맞히면 3일 뒤 → 7일 뒤 복습</span></div></div><button class="cta ${due?'':'ghost'}" data-act="review" ${due?'':'disabled'}>${due?`오늘의 복습 ${due}문제`:'오늘 복습할 문제가 없어요'}</button></div>`;
  h+=`<div class="label">빠르게 풀기</div>`+quickGrid(st);
  h+=dailyCard();
  if(!(isStandalone()||!isMobile)) h+=`<div class="label">바로가기</div><div class="list"><button class="row" data-act="guide"><span class="ic b">${ico('home')}</span><span class="tx"><span class="nm">홈 화면에 앱으로 추가하기</span><span class="meta">주소창 없이 앱처럼 · 그림으로 따라하기</span></span>${ico('chev','chev')}</button></div>`;
  h+=`<p class="foot">${esc(EXAM.label)} 시험 · 공고 과목(자배법·손해사정이론·보험계약법·공제약관·상식) 기준 문제 ${st.N}문항(보내준 예상문제 포함). 풀이 기록은 이 기기에 저장되고, 로그인하면 계정과 동기화돼요.</p>`;
  app.innerHTML=h; bindActs();
  const fg=app.querySelector('.hero .g-fg'), gv=app.querySelector('.hero .g-v');
  if(fg&&pr.ready&&!matchMedia('(prefers-reduced-motion: reduce)').matches){ const end=fg.style.strokeDashoffset; const full=fg.style.strokeDasharray; fg.style.transition='none'; fg.style.strokeDashoffset=full; requestAnimationFrame(()=>requestAnimationFrame(()=>{ fg.style.transition=''; fg.style.strokeDashoffset=end; })); if(gv){ const to=pr.prob, t0=performance.now(); const f=t=>{const k=Math.min(1,(t-t0)/1000); gv.textContent=Math.round(to*(1-Math.pow(1-k,3)))+'%'; if(k<1) requestAnimationFrame(f);}; requestAnimationFrame(f);} }
}
function study(){
  clearInterval(tick); showTabs('study');
  const st=stats();
  let h=`<header class="top-h"><div><span class="eyebrow">과목별 연습</span><h1 class="title">무엇을 풀어볼까요?</h1></div></header>`;
  h+=searchBox();
  h+=`<div class="label">실전 대비</div>`+pastCard()+g8Card()+yesCard();
  h+=flashEntry();
  h+=`<div class="list anim">`+SUBJECTS.map((sub,k)=>{
    const qs=activeQuestions.filter(q=>sub.secs.includes(q.sec)), d=qs.filter(q=>store.ans[q.id]), o=d.filter(q=>store.ans[q.id].ok).length, nh=qs.filter(isHard).length;
    const pct=d.length?Math.round(o/d.length*100):null;
    const chips=sub.secs.length>1?`<span class="chips">${sub.secs.map(x=>`<button class="chip" data-act="chap" data-id="${x}">${esc(secOf[x].name)}</button>`).join('')}</span>`:'';
    return `<div class="row subj" data-act="subj" data-id="${sub.id}" role="button" tabindex="0"><span class="sring n${k}" style="--p:${Math.round(d.length/qs.length*100)}" aria-label="진도 ${Math.round(d.length/qs.length*100)}%"><b>${({F:'🚕',E:'🔍',D:'📜',Y:'📘',G:'📰'})[sub.id]||k+1}</b></span><span class="tx"><span class="nm">${esc(sub.name)}</span><span class="meta">${qs.length}문항 · 고난도 ${nh} · 시험 ${sub.n}문항 예상</span>${chips}<span class="mini"><i class="o" style="width:${o/qs.length*100}%"></i><i class="x" style="width:${(d.length-o)/qs.length*100}%"></i></span></span><span class="pct ${pct==null?'':pct>=60?'hi':'lo'}">${pct==null?'':pct+'%'}</span></div>`;
  }).join('')+`</div>`;
  h+=`<div class="label">빠르게 풀기</div>`+quickGrid(st);
  app.innerHTML=h; bindActs();
}
function exam(){
  clearInterval(tick); showTabs('exam');
  let h=`<header class="top-h"><div><span class="eyebrow">실전 모의고사</span><h1 class="title">실제 시험처럼<br>${EXAM.n}문항 · ${EXAM.min}분</h1></div></header>`;
  h+=paperInfo();
  h+=`<div class="papers anim">`+PAPERS.map(p=>`<button class="paper" data-act="paper" data-id="${p.id}"><span class="ic ${p.id==='pr'?'r':''}">${p.ic}</span><span class="tx"><b>${esc(p.name)}</b><span>${esc(p.desc)}</span></span><span class="best ${store.best[p.id]!=null?'':'no'}">${store.best[p.id]!=null?`최고 ${store.best[p.id]}점`:'미응시'}</span></button>`).join('')+`</div>`;
  if(YESX){ const pr=x=>{const r=x.ids.map(id=>store.ans[id]).filter(Boolean);return r.length?`${r.filter(a=>a.ok).length}/${x.ids.length}`:'미응시';}; h+=`<div class="label">예상문제지 <small style="font-weight:500;opacity:.7">· ${yesIds().length}문항${SCOPE?'':` · <a href="${YESX.pdf}" target="_blank" rel="noopener">문제지 PDF</a> · <a href="${YESX.ans}" target="_blank" rel="noopener">정답 PDF</a>`}</small></div><div class="papers anim">`+YESX.sets.map(x=>`<button class="paper" data-act="yes" data-id="${x.id}"><span class="ic">${x.ic}</span><span class="tx"><b>${esc(x.name)}</b><span>${x.ids.length}문항</span></span><span class="best ${pr(x)==='미응시'?'no':''}">${pr(x)}</span></button>`).join('')+`</div>`; }
  if(PASTX){ const pr=x=>{const r=x.ids.map(id=>store.ans[id]).filter(Boolean);return r.length?`${r.filter(a=>a.ok).length}/${x.ids.length}`:'미응시';}; h+=`<div class="label">기출 회차 <small style="font-weight:500;opacity:.7">· 중복 뺀 ${PASTX.uniqA.length+PASTX.uniqL.length}문항 · 원본 해설</small></div><div class="papers anim">`+PASTX.sets.map(x=>`<button class="paper" data-act="past" data-id="${x.id}"><span class="ic">${x.g==='L'?'⚖️':'🚕'}</span><span class="tx"><b>${esc(x.name)}</b><span>${x.ids.length}문항 · ${x.range}</span></span><span class="best ${pr(x)==='미응시'?'no':''}">${pr(x)}</span></button>`).join('')+`</div>`; }
  if(DRILLX&&DRILLX.sets.length){ const pr=x=>{const r=x.ids.map(id=>store.ans[id]).filter(Boolean);return r.length?`${r.filter(a=>a.ok).length}/${x.ids.length}`:'미응시';}; const gs=[...new Set(DRILLX.sets.map(x=>x.g))];
    h+=`<div class="label">연습 문제집 <small style="font-weight:500;opacity:.7">· ${new Set([].concat(...DRILLX.sets.map(x=>x.ids))).size}문항 · 정답률·복습 제외</small></div>`+gs.map(g=>{const xs=DRILLX.sets.filter(x=>x.g===g),n=xs.reduce((a,x)=>a+x.ids.length,0),done=xs.filter(x=>pr(x)!=='미응시').length;return `<details class="drill"><summary><span>${esc(g)}</span><small>${xs.length}세트 · ${n}문항${done?` · ${done}세트 풀이`:''}</small></summary><div class="papers">`+xs.map(x=>`<button class="paper" data-act="drill" data-id="${x.id}"><span class="ic">${x.ic}</span><span class="tx"><b>${esc(x.name)}</b><span>${x.ids.length}문항${x.range?' · '+esc(x.range):''}</span></span><span class="best ${pr(x)==='미응시'?'no':''}">${pr(x)}</span></button>`).join('')+`</div></details>`;}).join(''); }
  const hs=(store.hist||[]).slice(-10);
  h+=`<div class="label">응시 기록</div>`;
  if(hs.length){
    const W=320,H=150,pl=30,pr=18,pt=22,pb=26, PS=store.pass||92, sc=hs.map(x=>x.sc);
    const lo=Math.max(0,Math.floor((Math.min(PS,...sc)-10)/10)*10), hi=Math.min(100,Math.ceil((Math.max(PS,...sc)+5)/10)*10);
    const xs=i=>pl+(hs.length===1?(W-pl-pr)/2:i*(W-pl-pr)/(hs.length-1)), ys=v=>pt+(hi-v)/(hi-lo||1)*(H-pt-pb);
    const pts=hs.map((x,i)=>`${xs(i)},${ys(x.sc)}`).join(' ');
    const grid=[lo,(lo+hi)/2,hi].map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${ys(v)}" y2="${ys(v)}" class="gl"/><text x="${pl-6}" y="${ys(v)+3.5}" class="ax">${Math.round(v)}</text>`).join('');
    const area=`${xs(0)},${H-pb} ${pts} ${xs(hs.length-1)},${H-pb}`;
    h+=`<div class="qcard chartcard"><svg viewBox="0 0 ${W} ${H}" class="line" role="img" aria-label="모의고사 점수 추이">${grid}<line x1="${pl}" x2="${W-pr}" y1="${ys(PS)}" y2="${ys(PS)}" class="pass"/><text x="${W-pr}" y="${sc[sc.length-1]>=PS?ys(PS)+13:ys(PS)-6}" class="pl">목표 ${PS}점</text><polygon points="${area}" class="ar"/><polyline points="${pts}" class="ln"/>${hs.map((x,i)=>`<circle cx="${xs(i)}" cy="${ys(x.sc)}" r="${i===hs.length-1?5:3.5}" class="${i===hs.length-1?'last':''}"/><text x="${xs(i)}" y="${ys(x.sc)-10}" class="lv ${i===hs.length-1?'':'sm'} ${x.sc>=PS?'':'lo'}">${x.sc}</text><text x="${xs(i)}" y="${H-8}" class="dx">${x.d.slice(5).replace('-','.')}</text>`).join('')}</svg></div>`;
    h+=`<div class="list" style="margin-top:10px"><table class="tbl"><thead><tr><th>날짜</th><th>시험</th><th>점수</th></tr></thead><tbody>`+hs.slice().reverse().map(x=>`<tr><td>${x.d.slice(5).replace('-','.')}</td><td>${esc(x.name)}</td><td><b class="${x.sc>=(store.pass||92)?'hi':'lo'}">${x.sc}</b></td></tr>`).join('')+`</tbody></table></div>`;
  } else h+=`<div class="empty">아직 응시한 모의고사가 없어요.<br>제1회부터 시작해 보세요.</div>`;
  app.innerHTML=h; bindActs();
}

/* ── 응시 안내 ── */
function intro(){
  hideTabs(); dock.hidden=false; dock.classList.remove('fbd','ok','no');
  const p=PAPERS.find(x=>x.id===introPaper);
  let h=`<div class="bk-row"><button class="back" id="back">‹ 모의고사</button><button class="back hm" id="ihome">${ico('home')}<span>홈</span></button></div><h1 class="title">${esc(p.name)}</h1><p class="sub">객관식 ${EXAM.n}문항 · ${EXAM.min}분 · 문항당 2점</p>`;
  h+=`<div class="list"><table class="tbl"><thead><tr><th>과목</th><th>문항</th><th>배점</th></tr></thead><tbody>`+SUBJECTS.map(s=>`<tr><td>${esc(s.name)}</td><td>${s.n}</td><td>${s.n*2}</td></tr>`).join('')+`<tr class="sum"><td>합계</td><td>${EXAM.n}</td><td>${EXAM.n*2}</td></tr></tbody></table></div>`;
  h+=`<div class="label">응시 안내</div><div class="qcard notes"><p>시작하면 ${EXAM.min}분 타이머가 돌고, 시간이 끝나면 자동으로 제출돼요.</p><p>문항을 오가며 답을 바꿀 수 있어요. 아래 <b>답안지</b>에서 빈 문항을 확인하세요.</p><p>과목마다 손해사정사 1차 수준의 고난도 문항이 포함돼요.</p><p>제출하면 과목별 점수와 해설을 보여줘요.</p></div>`;
  app.innerHTML=h;
  dockIn.innerHTML=`<button class="cta" id="begin">시험 시작하기</button>`;
  $('#back').onclick=()=>go('exam');
  { const ih=$('#ihome'); if(ih) ih.onclick=()=>go('home'); }
  $('#begin').onclick=()=>start(p.ids(),p.name,'mock',{paper:p.id,mix:p.id==='pr'});
}

/* ── 문제 카드 ── */
function card(q,o,no){ // o:{pick,reveal,locked,perm}
  const sub=subjOfSec(q.sec), perm=o.perm||q.opts.map((_,i)=>i);
  let h=`<div class="qmeta"><span class="tag">${esc(sub.name)}${sub.secs.length>1?' · '+esc(secOf[q.sec].name):''}</span>${isHard(q)?'<span class="tag hd">고난도</span>':''}${q.hot&&q.hot.y/q.hot.of>=0.6?'<span class="tag ht">기출 빈출</span>':''}${q.style==='수능형'?'<span class="tag su">보기형</span>':''}<button class="star" data-star="${q.id}" aria-pressed="${isStar(q.id)}" aria-label="별표">${isStar(q.id)?'★':'☆'}</button></div>`;
  h+=`<p class="qtext">${no?`<span class="qno">${no}.</span>`:''}${esc(q.q)}</p>`;
  if(q.case) h+=`<div class="case">${esc(q.case)}</div>`;
  if(q.box){const l=q.boxTitle===undefined?'보기':(q.boxTitle?esc(q.boxTitle):''); h+=`<div class="box">${l?`<span class="lbl">${l}</span>`:''}${q.box.map(b=>`<p>${esc(b)}</p>`).join('')}</div>`;}
  h+=`<ol class="opts">`+perm.map((oi,pos)=>{
    let c='';
    if(o.reveal){ if(oi===q.ans) c='right'; else if(oi===o.pick) c='wrong'; else c='dim'; }
    else if(oi===o.pick) c='sel';
    return `<li><button class="opt ${c}" data-pick="${oi}" ${o.locked?'disabled':''}><span class="n">${pos+1}</span><span class="t">${esc(q.opts[oi])}</span></button></li>`;
  }).join('')+`</ol>`;
  if(o.reveal){
    const ok=isOk(q,o.pick), none=o.pick==null, ansPos=perm.indexOf(q.ans)+1;
    h+=`<div class="fb"><div class="v ${none?'na':ok?'ok':'no'}">${none?'미응답':ok?'정답이에요!':'아쉬워요'} · 정답 ${ansPos}번</div><div class="talk"><div class="me"><span class="mt">${kTime()}</span><span class="mb">${none?'잘 모르겠어요 🤔':`${perm.indexOf(o.pick)+1}번으로 할게요`}</span></div><div class="chat"><span class="av">해설</span><div class="bub"><div class="who">해설 도우미</div><div class="pch">해설</div><div class="body">${hl(q.exp)}</div>${q.why?`<ul class="why">${perm.map((oi,pos)=>`<li class="${oi===q.ans?'a':(!none&&oi===o.pick?'p':'')}"><b>${pos+1}</b><span>${hl(q.why[oi])}</span></li>`).join('')}</ul>`:''}${q.hot?`<div class="hotln">📌 ${HOTSRC(q)} · <b>${esc(q.hot.t)}</b></div>`:''}<div class="ref">근거 · ${esc(q.ref)}${q.sourceUrl&&/^https:\/\//.test(q.sourceUrl)?` · <a href="${esc(q.sourceUrl)}" target="_blank" rel="noopener noreferrer">공식 원문</a>`:''}${q.reviewedAt?`<br>검토일 ${esc(q.reviewedAt)}`:''}</div></div></div></div></div>`;
    h+=`<button class="linkbtn rep" data-rep="${q.id}">이 문제 이상해요</button>`;
  }
  return h;
}
function bindStars(root){root.querySelectorAll('[data-star]').forEach(b=>b.onclick=e=>{e.stopPropagation();e.preventDefault();toggleStar(b.dataset.star);const on=isStar(b.dataset.star);toast(on?'별표에 담았어요':'별표에서 뺐어요');b.setAttribute('aria-pressed',on);b.textContent=on?'★':'☆';});}

/* ── 풀이 ── */
function quiz(){
  const s=store.sess, n=s.ids.length, q=byId[s.ids[s.i]], mock=s.mode==='mock';
  const reveal=!mock&&!!s.rev[s.i];
  const filled=s.picks.filter(p=>p!=null).length;
  let h=`<div class="qbar"><button class="x-btn" id="quit" aria-label="나가기">✕</button><div class="track"><i style="width:${(mock?filled:(s.i+(reveal?1:0)))/n*100}%"></i></div><button class="count ${mock?'timer':''}" id="cnt" aria-label="중간 점수 보기">${mock?fmtLeft():`${s.i+1}/${n}`}</button><button class="x-btn hm-btn" id="qhome" aria-label="홈으로">${ico('home')}</button></div>`;
  if(!mock&&s.combo>=2) h+=`<div class="combo" id="combo">${ico('flame')}<b>${s.combo}</b>연속 정답</div>`;
  if(s.loop) h+=`<div class="secline"><b>오답 정복 모드</b><span>틀리면 맨 뒤에 다시 나와요${s.again?` · 재출제 ${s.again}`:''}</span></div>`;
  if(quitArmed) h+=`<p class="quitmsg">${mock?'한 번 더 누르면 채점 없이 종료돼요':'한 번 더 누르면 홈으로 나가요 · 이어서 풀 수 있어요'}</p>`;
  if(mock) h+=`<div class="secline"><b>${esc(subjOfSec(q.sec).name)}</b><span>${s.i+1} / ${n}번</span></div>`;
  h+=`<article class="qcard" id="qc">${card(q,{pick:s.picks[s.i],reveal,locked:reveal,perm:s.perm[s.i]},mock?s.i+1:null)}</article>`;
  if(mock&&sheetOpen) h+=`<div class="label">답안지<small>${filled}/${n} 표기</small></div><div class="qcard" style="padding:18px">`+SUBJECTS.map(sub=>{const idx=s.ids.map((id,i)=>i).filter(i=>sub.secs.includes(byId[s.ids[i]].sec)); if(!idx.length) return ''; return `<div class="omr-sub">${esc(sub.name)}</div><div class="momr">${idx.map(i=>{const p=s.picks[i];return `<div class="mo-r ${i===s.i?'cur':''} ${p!=null?'m':''}"><button class="mo-n" data-jump="${i}">${i+1}</button>${s.perm[i].map((oi,pos)=>`<button class="mo-b ${p===oi?'on':''}" data-mb="${i}:${oi}" aria-label="${i+1}번 ${pos+1}">${pos+1}</button>`).join('')}</div>`;}).join('')}</div>`;}).join('')+`</div>`;
  const fresh=lastShown!==s.ids[s.i]+':'+s.i; lastShown=s.ids[s.i]+':'+s.i;
  app.innerHTML=h; hideTabs();
  if(fresh){ const qc=$('#qc'); if(qc) qc.classList.add(navDir<0?'slide-back':'slide'); } navDir=1;
  if(reveal&&!isOk(q,s.picks[s.i])){ const qc=$('#qc'); if(qc) qc.classList.add('wr'); }
  dock.hidden=false;
  const last=s.i===n-1;
  if(mock){
    dock.classList.remove('fbd','ok','no');
    dockIn.innerHTML=`<button class="cta ghost side" id="prev" ${s.i===0?'disabled':''}>이전</button><button class="cta ghost side" id="sheet">답안지</button><button class="cta" id="next">${last?'제출하기':'다음'}</button>`;
    $('#prev').onclick=()=>{s.i--;save();quiz();top();};
    $('#sheet').onclick=()=>{sheetOpen=!sheetOpen;quiz();};
    $('#next').onclick=()=>{ if(last){ const blank=s.picks.filter(p=>p==null).length; if(blank&&!s._warn){s._warn=1;$('#next').textContent=`빈 답 ${blank}개 · 그래도 제출`;return;} finish(); } else {s.i++;save();quiz();top();cpCheck();} };
  }else{
    const okNow=reveal&&isOk(q,s.picks[s.i]);
    dock.classList.toggle('fbd',!!reveal); dock.classList.toggle('ok',okNow); dock.classList.toggle('no',!!reveal&&!okNow);
    dockIn.innerHTML=reveal?`<div class="fbbar"><span class="fbi">${okNow?'✓':'✕'}</span><div class="fbt"><b>${okNow?(s.combo>=3?`${s.combo}연속 정답!`:'정답이에요!'):`정답은 ${s.perm[s.i].indexOf(q.ans)+1}번`}</b><span>${okNow?'해설로 한 번 더 다지기':'해설을 확인하고 넘어가요'}</span></div></div><button class="cta" id="next">${last?'결과 보기':'계속'}</button>`:`<button class="cta" id="next" disabled>답을 골라 주세요</button>`;
    if(reveal) $('#next').onclick=()=>{ if(last) finish(); else {s.i++;save();quiz();top();cpCheck();} };
  }
  document.querySelectorAll('#qc .opt').forEach(b=>b.onclick=()=>{
    const p=+b.dataset.pick;
    if(mock){ s.picks[s.i]=p; s._warn=0; save(); quiz(); return; }
    s.picks[s.i]=p; s.rev[s.i]=1; record(q,p); const good=isOk(q,p);
    if(s.daily){ store.daily=store.daily||{}; store.daily[dayKey9()]={id:q.id,ok:good}; }
    if(good){ s.combo=(s.combo||0)+1; s.best=Math.max(s.best||0,s.combo); store.maxCombo=Math.max(store.maxCombo||0,s.combo); const ms=[5,10,20,30].includes(s.combo); sfx(ms?'combo':true); buzz(12); if(ms) setTimeout(()=>comboBurst(s.combo),220); }
    else { s.combo=0; sfx(false); buzz([30,40,30]); }
    if(s.loop&&!isOk(q,p)){ const base=q.opts.map((_,k)=>k); s.ids.push(q.id); s.perm.push(canShuffle(q)?shuffle(base):base); s.picks.push(null); s.again=(s.again||0)+1; }
    save(); quiz();
    const tgt=good?document.querySelector('.fb'):document.querySelector('#qc .opt.right'); if(tgt&&!(typeof DSK!=='undefined'&&DSK.matches)) setTimeout(()=>tgt.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:good?'nearest':'center'}),good?0:380);
    checkBadges();
  });
  document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{s.i=+b.dataset.jump;save();quiz();top();});
  document.querySelectorAll('[data-mb]').forEach(b=>b.onclick=()=>{const [qi,oi]=b.dataset.mb.split(':').map(Number); s.picks[qi]=(s.picks[qi]===oi?null:oi); buzz(8); save(); quiz();});
  bindStars(app);
  bindSwipe(dir=>{ if(mock){ if(dir<0&&!last){s.i++;save();quiz();top();cpCheck();} else if(dir>0&&s.i>0){s.i--;navDir=-1;save();quiz();top();} } else if(reveal&&dir<0){ if(last) finish(); else {s.i++;save();quiz();top();cpCheck();} } });
  $('#quit').onclick=()=>quitSheet(mock);
  { const c=$('#cnt'); if(c) c.onclick=()=>cpSheet(null); }
  { const hb=$('#qhome'); if(hb) hb.onclick=()=>{ if(mock) return quitSheet(true); clearInterval(tick); quitArmed=false; go('home'); }; } if(0){ quitArmed=false; if(mock){store.sess=null;save();} view='home'; render(); top(); };
  if(mock){ clearInterval(tick); tick=setInterval(()=>{ const c=$('#cnt'); if(!store.sess||store.sess.done){clearInterval(tick);return;} if(s.end-Date.now()<=0){finish();return;} if(c){c.textContent=fmtLeft(); c.classList.toggle('low',s.end-Date.now()<600000);} const left=s.end-Date.now(); if(left<600000&&!s._w10){s._w10=1;save();toast('⏰ 10분 남았어요. 빈 답부터 채우세요');buzz([20,60,20]);} if(left<60000&&!s._w1){s._w1=1;save();toast('⏰ 1분 남았어요!');buzz([30,60,30]);} },1000); }
}

/* ── 중간 점수: 1/4·1/2·3/4 지점에서 한 번씩 (점수 칸을 누르면 언제든) ── */
function cpCheck(){
  const s=store.sess; if(!s||s.done||store.cpOff) return; const n=s.n0||s.ids.length; if(n<12) return;
  const marks={[Math.round(n/4)]:'1/4',[Math.round(n/2)]:'절반',[Math.round(n*3/4)]:'3/4'};
  const lab=marks[s.i]; if(!lab) return; s.cp=s.cp||{}; if(s.cp[s.i]) return; s.cp[s.i]=1; save(); cpSheet(lab);
}
function cpSheet(lab){
  const s=store.sess; if(!s) return; const mock=s.mode==='mock', n=s.n0||s.ids.length;
  const upto=mock?s.ids.length:Math.min(s.ids.length,s.i+(s.rev[s.i]?1:0));
  let d=0,o=0,blank=0; for(let k=0;k<upto;k++){ const p=s.picks[k]; if(p==null){ if(mock&&k<s.i) blank++; continue; } d++; if(isOk(byId[s.ids[k]],p)) o++; }
  const mw=maxWrong(), r=d?o/d:0, estW=d?Math.round((1-r)*50):null;
  const tone=estW==null?'':estW<=mw?'ok':estW<=mw+3?'mid':'no';
  const msg=estW==null?'아직 푼 문제가 없어요.':estW<=mw?`이 페이스면 ${EXAM.n}문항 중 약 ${estW}개 틀려요. 목표(오답 ${mw}개 이하) 안이에요.`:`이 페이스면 ${EXAM.n}문항 중 약 ${estW}개 틀려요. 목표는 오답 ${mw}개 이하라 ${estW-mw}개 더 줄여야 해요.`;
  let tm='';
  if(mock&&s.end){ const fc=s.picks.filter(p=>p!=null).length, used=Math.round((EXAM.min*60000-(s.end-Date.now()))/60000), want=Math.round(EXAM.min*fc/n); tm=`<p class="cp-tm">${used}분 썼어요 · ${fc}문항 표기 기준 권장 ${want}분 · ${used<=want?'시간 여유 있어요':'조금 서둘러요'}${blank?` · 건너뛴 문항 ${blank}개`:''}</p>`; }
  sheet(`<div class="upd cp"><span class="upd-ic">${ico('chart')}</span><b>${lab?lab+' 지점 중간 점수':'지금까지 점수'}</b><p>${mock?'채점 결과만 보여줘요. 어떤 문제가 틀렸는지는 제출 후에 확인해요.':'지금까지 푼 문제 기준이에요.'}</p></div>
    <div class="cp-big ${tone}"><div><b>${o}</b><span>맞힘</span></div><div><b>${d-o}</b><span>틀림</span></div><div><b>${d?Math.round(r*100):'–'}<small>%</small></b><span>정답률</span></div></div>
    <p class="cp-msg ${tone}">${msg}</p>${tm}
    <button class="cta" id="cpGo">계속 풀기</button>${lab?`<button class="linkbtn" id="cpOff">중간 점수 자동으로 띄우지 않기</button>`:''}`,()=>{
    $('#cpGo').onclick=closeOv; const f=$('#cpOff'); if(f) f.onclick=()=>{store.cpOff=1;save();closeOv();toast('설정에서 다시 켤 수 있어요');};
  });
}
function fmtLeft(){const s=store.sess; const t=Math.ceil(Math.max(0,s.end-Date.now())/1000); return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}

/* ── 결과 ── */
const sname=n=>n.replace('자동차손해배상보장법','자배법');
function result(){
  const s=store.sess; hideTabs(); dock.hidden=false; dock.classList.remove('fbd','ok','no');
  let rs=s.ids.map((id,i)=>({q:byId[id],pick:s.picks[i],perm:s.perm[i],ok:isOk(byId[id],s.picks[i])}));
  if(s.loop){ const first={}; rs.forEach(r=>{ if(!(r.q.id in first)) first[r.q.id]=r; }); rs=Object.values(first); }
  const ok=rs.filter(r=>r.ok).length, wrong=rs.filter(r=>!r.ok).map(r=>r.q.id), mock=s.mode==='mock';
  const sc=mock?ok*2:Math.round(ok/rs.length*100);
  const grade=sc>=90?'S':sc>=80?'A':sc>=70?'B':sc>=60?'C':'D', secs=Math.round(((s.tEnd||Date.now())-(s.t0||Date.now()))/1000);
  const tm=secs>=3600?`${Math.floor(secs/3600)}시간 ${Math.floor(secs%3600/60)}분`:secs>=60?`${Math.floor(secs/60)}분 ${secs%60}초`:`${secs}초`; const per=rs.length?secs/rs.length:0, perT=per<1?'1초 미만':per>=60?`${Math.floor(per/60)}분 ${Math.round(per%60)}초`:`${Math.round(per)}초`;
  let h=`<div class="result"><span class="grade g${grade}">${grade}</span>${mock?`<span class="stamp ${sc>=(store.pass||92)?'ok':'no'}">${sc>=(store.pass||92)?'목표 달성':'재도전'}</span>`:''}<div class="eyebrow">${esc(s.title)} 결과</div><div class="sc"><span id="scn">0</span><small>점</small></div><p>${s.loop?`${rs.length}문항 모두 정복! 첫 시도 정답 ${ok}문항 · 재출제 ${s.again||0}번`:`${rs.length}문항 중 ${ok}문항 정답`}</p>${mock?`<span class="pass ${sc>=(store.pass||92)?'ok':'no'}">${sc>=(store.pass||92)?'목표 달성':'목표 미달'} · ${rs.length-ok}개 틀림 / 목표 ${maxWrong()}개 이하</span>`:''}<div class="rmeta"><div><b>${tm}</b><span>소요 시간</span></div><div><b>${perT}</b><span>문항당</span></div>${mock?`<div><b>${rs.length-ok}</b><span>틀린 문제</span></div>`:`<div><b>${s.best||0}</b><span>최대 콤보</span></div>`}</div><button class="shr" id="shr">${ico('share')}결과 카드 저장·공유</button></div>`;
  if(!mock){ const by=SUBJECTS.map(sub=>{const r=rs.filter(x=>sub.secs.includes(x.q.sec));return r.length?{sub,o:r.filter(x=>x.ok).length,n:r.length}:null;}).filter(Boolean); if(by.length>1) h+=`<div class="label">과목별</div><div class="qcard bars stag">`+by.map(x=>`<div class="bar"><span class="bn">${esc(sname(x.sub.name))}</span><span class="bt"><i style="width:${x.o/x.n*100}%" class="${x.o/x.n<.6?'lo':''}"></i></span><span class="bv">${x.o}/${x.n}</span></div>`).join('')+`</div>`; }
  if(mock) h+=`<div class="label">과목별 점수</div><div class="qcard bars stag">`+SUBJECTS.map(sub=>{const r=rs.filter(x=>sub.secs.includes(x.q.sec));if(!r.length)return'';const o=r.filter(x=>x.ok).length;return `<div class="bar"><span class="bn">${esc(sname(sub.name))}</span><span class="bt"><i style="width:${o/r.length*100}%" class="${o/r.length<.6?'lo':''}"></i></span><span class="bv">${o*2}<small>/${r.length*2}점</small></span></div>`;}).join('')+`</div>`;
  h+=`<div class="label">문항별 확인<small>눌러서 해설 보기</small></div><div class="seg rf" style="margin-bottom:10px"><button data-rf="all" aria-pressed="true">전체 ${rs.length}</button><button data-rf="wrong" aria-pressed="false">틀린 문제 ${rs.length-ok}</button></div><ul class="rlist" id="rlist">`+rs.map((r,i)=>`<li><details><summary><span class="mk ${r.ok?'o':'x'}">${r.ok?'○':'×'}</span><span class="qq"><small>${i+1}번 · ${esc(subjOfSec(r.q.sec).name)}${isHard(r.q)?' · 고난도':''}</small>${esc(r.q.q)}</span></summary><div class="inner"><div class="qcard">${card(r.q,{pick:r.pick,reveal:true,locked:true,perm:r.perm})}</div></div></details></li>`).join('')+`</ul>`;
  app.innerHTML=h; bindStars(app);
  const cardData={title:s.title,sc,mock,ok,n:rs.length,grade,pass:store.pass||92,by:SUBJECTS.map(sub=>{const r=rs.filter(x=>sub.secs.includes(x.q.sec));return r.length?{name:sub.name,o:r.filter(x=>x.ok).length,n:r.length}:null;}).filter(Boolean)};
  $('#shr').onclick=()=>shareCard(cardData);
  countUp($('#scn'),sc); if((mock&&sc>=(store.pass||92))||(!mock&&sc===100&&rs.length>=5)) confetti();
  dockIn.innerHTML=`<button class="cta ghost side" id="home">홈</button><button class="cta" id="retry" ${wrong.length?'':'disabled'}>${wrong.length?(s.loop?`처음 틀린 ${wrong.length}문제 한 번 더`:`틀린 ${wrong.length}문제 맞힐 때까지 풀기`):'모두 맞혔어요'}</button>`;
  $('#home').onclick=()=>{store.sess=null;save();view='home';render();top();};
  if(wrong.length) $('#retry').onclick=()=>start(wrong,'오답 정복','practice',{mix:true,loop:true});
}

function countUp(el,to){ if(!el) return; if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=to;return;} const t0=performance.now(),d=700; const f=t=>{const k=Math.min(1,(t-t0)/d); el.textContent=Math.round(to*(1-Math.pow(1-k,3))); if(k<1) requestAnimationFrame(f);}; requestAnimationFrame(f); }
function confetti(){ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; const c=document.createElement('canvas'); c.className='confetti'; document.body.appendChild(c); const x=c.getContext('2d'); const W=c.width=innerWidth*2, H=c.height=innerHeight*2; const cols=['#3182f6','#fee500','#0ca678','#f04452','#a78bfa']; const ps=[...Array(110)].map(()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*26,vy:-Math.random()*28-8,r:Math.random()*10+6,c:cols[Math.floor(Math.random()*cols.length)],a:Math.random()*6})); let n=0; const step=()=>{ x.clearRect(0,0,W,H); ps.forEach(p=>{p.vy+=1.1;p.x+=p.vx;p.y+=p.vy;p.a+=.2;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore();}); if(++n<110) requestAnimationFrame(step); else c.remove(); }; requestAnimationFrame(step); }
/* ── 노트 ── */
function note(){
  showTabs('note');
  const wrong=activeQuestions.filter(q=>store.ans[q.id]&&!store.ans[q.id].ok), stars=activeQuestions.filter(q=>isStar(q.id));
  const list0=noteTab==='wrong'?wrong:stars; const list=noteSub?list0.filter(q=>subjOfSec(q.sec).id===noteSub):list0;
  let h=`<header class="top-h"><div><span class="eyebrow">오답노트</span><h1 class="title">오답·별표 노트</h1></div></header><p class="sub">다시 맞히면 오답 목록에서 빠져요.</p>`;
  h+=`<div class="seg" style="margin-bottom:14px"><button data-t="wrong" aria-pressed="${noteTab==='wrong'}">오답 ${wrong.length}</button><button data-t="star" aria-pressed="${noteTab==='star'}">별표 ${stars.length}</button></div>`;
  h+=noteChips(list0);
  if(!list.length) h+=`<div class="empty">${noteTab==='wrong'?'아직 틀린 문제가 없어요.':'별표한 문제가 없어요.<br>문제 오른쪽 위 ☆를 눌러 모아 보세요.'}</div>`;
  else h+=`<ul class="rlist">`+list.map(q=>{const a=store.ans[q.id];return `<li><details><summary><span class="mk ${a?(a.ok?'o':'x'):''}">${a?(a.ok?'○':'×'):'–'}</span><span class="qq"><small>${esc(subjOfSec(q.sec).name)}</small>${esc(q.q)}</span></summary><div class="inner"><div class="qcard">${card(q,{pick:a?a.pick:null,reveal:true,locked:true})}</div></div></details></li>`;}).join('')+`</ul>`;
  app.innerHTML=h; bindStars(app);
  if(list.length){ app.insertAdjacentHTML('beforeend',`<div style="margin-top:14px"><button class="cta" id="redo">이 ${list.length}문제 맞힐 때까지 풀기</button></div>`); $('#redo').onclick=()=>start(shuffle(list.map(q=>q.id)),noteTab==='wrong'?'오답 정복':'별표 문제','practice',{mix:true,loop:true}); }
  {const bk=$('#back'); if(bk) bk.onclick=()=>go('report');}
  document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{noteTab=b.dataset.t;noteSub='';note();});
  document.querySelectorAll('[data-ns]').forEach(b=>b.onclick=()=>{noteSub=b.dataset.ns;note();});
}

function report(){
  store.badgeSeen=Object.assign({},store.badges||{}); save();
  showTabs('report');
  const rate=qs=>{const d=qs.filter(q=>store.ans[q.id]);const o=d.filter(q=>store.ans[q.id].ok).length;return {d:d.length,o,r:d.length?Math.round(o/d.length*100):null,t:qs.length};};
  let h=`<header class="top-h"><div><span class="eyebrow">학습 리포트</span><h1 class="title">나의 실력 분석</h1></div></header>`;
  const all=rate(activeQuestions);
  h+=`<div class="stat3"><div><b>${all.d}</b><span>푼 문항</span></div><div><b>${all.r==null?'–':all.r+'%'}</b><span>정답률</span></div><div><b>${streak()}일</b><span>연속 학습</span></div></div>`;
  {const fa=Object.values(store.ans).filter(a=>a.f===true||a.f===false||a.n===1),fo=fa.filter(a=>a.f===true||(a.f===undefined&&a.ok)).length; if(fa.length>=10) h+=`<p class="foot" style="margin:-4px 0 12px">처음 풀었을 때 정답률 <b>${Math.round(fo/fa.length*100)}%</b> (${fa.length}문항) — 같은 문제를 다시 맞힌 것은 빼고 본 값이라 실제 시험 실력에 더 가까워요.</p>`;}
  const pr=predict();
  h+=`<div class="label">목표 달성 예측<small>${EXAM.n}문항 중 오답 ${maxWrong()}개 이하일 추정 확률</small></div><div class="qcard predbox">`+(pr.ready?`<div class="pbig ${pr.prob>=70?'hi':pr.prob>=40?'mid':'lo'}">${pr.prob}%</div><p class="psub">지금 실력으로 50문항을 보면 <b>${pr.wrong}개</b> 정도 틀릴 것 같아요.</p><table class="tbl" style="margin-top:8px"><thead><tr><th>과목</th><th>최근 정답률</th><th>예상 오답</th></tr></thead><tbody>`+pr.per.map(x=>`<tr><td>${esc(x.sub.name)}</td><td>${x.n?Math.round(x.p*100)+'%':'–'}<small style="color:var(--muted)"> (${x.n}문항)</small></td><td>${x.n?Math.round(x.sub.n*(1-x.p)):'–'}/${x.sub.n}</td></tr>`).join('')+`</tbody></table><p class="foot" style="margin:12px 0 0">과목별로 최근 푼 서로 다른 문제 80개의 마지막 답안으로 정답률을 잡고(같은 문제를 여러 번 맞혀도 1개로 셈), 시험 문항 수대로 합산해 계산해요. 적게 푼 과목은 보수적으로 잡혀요. 실제 합격은 42명 중 상위 30% 상대평가라 다른 응시자 점수에 따라 달라지므로, 이 값은 합격 확률이 아니라 목표 점수 달성 가능성이에요.</p>`:`<p class="psub">문제를 ${20-pr.tot}개 더 풀면 목표 달성 확률을 계산해 드려요.</p>`)+`<div class="seg" style="margin-top:12px">${[[92,4],[90,5],[88,6]].map(([g,w])=>`<button data-pass="${g}" aria-pressed="${(store.pass||92)===g}">오답 ${w}개 이하</button>`).join('')}</div></div>`;
  h+=`<div class="list" style="margin-top:12px"><button class="row" id="gonote"><span class="ic y">${ico('note')}</span><span class="tx"><span class="nm">오답·별표 노트</span><span class="meta">틀린 문제와 보기별 해설 모아보기</span></span>${ico('chev','chev')}</button><button class="row" id="goset"><span class="ic">${ico('gear')}</span><span class="tx"><span class="nm">설정</span><span class="meta">테마·효과음·진동·하루 목표·목표 점수</span></span>${ico('chev','chev')}</button></div>`;
  h+=`<div class="label">과목별 정답률</div><div class="qcard bars">`+SUBJECTS.map(sub=>{const r=rate(activeQuestions.filter(q=>sub.secs.includes(q.sec)));return `<div class="bar"><span class="bn">${esc(sname(sub.name))}</span><span class="bt"><i style="width:${r.r||0}%" class="${r.r!=null&&r.r<60?'lo':''}"></i></span><span class="bv">${r.r==null?'–':r.r+'%'}<small>${r.d}/${r.t}</small></span></div>`;}).join('')+`</div>`;
  const secs=SECTIONS.map(s=>({s,...rate(activeQuestions.filter(q=>q.sec===s.id))})).filter(x=>x.d>=3).sort((a,b)=>a.r-b.r).slice(0,3);
  h+=`<div class="label">취약 단원 TOP 3<small>3문항 이상 푼 단원</small></div>`;
  h+=secs.length?`<div class="list">`+secs.map((x,i)=>`<button class="row" data-weak="${x.s.id}"><span class="ic">${i+1}</span><span class="tx"><span class="nm">${esc(subjOfSec(x.s.id).name)}${subjOfSec(x.s.id).secs.length>1?' · '+esc(x.s.name):''}</span><span class="meta">정답률 ${x.r}% · ${x.o}/${x.d}</span></span><span class="chev">›</span></button>`).join('')+`</div>`:`<div class="empty">문제를 더 풀면 취약 단원을 알려 드려요.</div>`;
  h+=planCard()+heatmap()+badgeGrid();
  const days=[...Array(7)].map((_,i)=>{const t=new Date(Date.now()+9*3600000-(6-i)*DAY);const k=t.toISOString().slice(0,10);return {k,n:(store.log[k]||{n:0}).n,l:['일','월','화','수','목','금','토'][t.getUTCDay()]};});
  const mx=Math.max(store.goal,...days.map(d=>d.n));
  h+=`<div class="label">최근 7일 학습량<small>진한 막대 = 목표 ${store.goal}문제 달성</small></div><div class="qcard week"><div class="cols" style="--g:${store.goal/mx*100}%">`+days.map(d=>`<div class="col"><span class="cv">${d.n||''}</span><i style="height:${d.n/mx*100}%" class="${d.n>=store.goal?'hit':''}"></i><span class="cl">${d.l}</span></div>`).join('')+`</div></div>`;
  const hs=(store.hist||[]).slice(-8);
  h+=`<div class="label">모의고사 기록</div>`;
  h+=hs.length?`<div class="list"><table class="tbl"><thead><tr><th>날짜</th><th>시험</th><th>점수</th></tr></thead><tbody>`+hs.slice().reverse().map(x=>`<tr><td>${x.d.slice(5).replace('-','.')}</td><td>${esc(x.name)}</td><td><b>${x.sc}</b></td></tr>`).join('')+`</tbody></table></div>`:`<div class="empty">아직 응시한 모의고사가 없어요.</div>`;
  h+=`<div class="label">하루 목표</div><div class="seg" id="goals">${[10,20,30,50].map(g=>`<button data-g="${g}" aria-pressed="${store.goal===g}">${g}문제</button>`).join('')}</div>`;
  app.innerHTML=h;
  $('#gonote').onclick=()=>go('note');
  $('#goset').onclick=()=>go('settings');
  document.querySelectorAll('[data-weak]').forEach(b=>b.onclick=()=>{const x=b.dataset.weak;start(activeQuestions.filter(q=>q.sec===x).map(q=>q.id),'취약 단원 · '+secOf[x].name,'practice',{mix:true});});
  document.querySelectorAll('[data-pass]').forEach(b=>b.onclick=()=>{store.pass=+b.dataset.pass;save();report();});
  document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{store.goal=+b.dataset.g;save();report();});
}
function settings(){
  showTabs('report');
  const c=store.cfg;
  const seg=(k,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${String(c[k])===String(v)}">${l}</button>`).join('')}</div>`;
  let h=`<button class="back" id="back">‹ 리포트</button><h1 class="title">설정</h1><p class="sub">${window.P2A?'학습 기록은 내 계정에 저장돼요.':'이 기기에만 저장돼요.'}</p>`;
  h+=`<div class="set"><div class="sr"><b>화면 테마</b>${seg('theme',[['system','시스템'],['light','라이트'],['dark','다크']])}</div>
    <div class="sr"><b>글자 크기</b><small>문제·해설 글자</small>${seg('fs',[['m','보통'],['l','크게'],['xl','아주 크게']])}</div>
    <div class="sr"><b>효과음</b>${seg('sound',[['true','켜기'],['false','끄기']])}</div>
    <div class="sr"><b>진동</b><small>아이폰은 iOS 18 이상</small>${seg('vib',[['true','켜기'],['false','끄기']])}</div>
    <div class="sr"><b>하루 목표</b><div class="seg">${[10,20,30,50].map(g=>`<button data-goal="${g}" aria-pressed="${store.goal===g}">${g}문제</button>`).join('')}</div></div>
    <div class="sr"><b>목표 점수</b><small>실제 합격은 상위 30% 상대평가 · 예년 기준선 오답 4개 이하</small><div class="seg">${[[92,4],[90,5],[88,6]].map(([g,w])=>`<button data-pass="${g}" aria-pressed="${(store.pass||92)===g}">${w}개 이하 오답</button>`).join('')}</div></div>
    <div class="sr"><b>중간 점수</b><small>1/4·절반·3/4 지점에서 지금까지 점수 보여주기</small><div class="seg"><button data-cp="1" aria-pressed="${!store.cpOff}">켜기</button><button data-cp="0" aria-pressed="${!!store.cpOff}">끄기</button></div></div></div>`;
  if(window.P2A) h+=P2A.settingsHTML();
  h+=`<div class="label">앱 정보</div><div class="list"><div class="row"><span class="tx"><span class="nm">문항 수</span><span class="meta">총 ${activeQuestions.length}문항 · 고난도 ${activeQuestions.filter(isHard).length} · 보기별 해설 ${activeQuestions.filter(q=>q.why).length}</span></span></div><div class="row"><span class="tx"><span class="nm">업데이트</span><span class="meta">${esc(releaseSummary())}</span></span></div><button class="row" id="gdOpen"><span class="tx"><span class="nm">홈 화면에 앱으로 추가하는 법</span><span class="meta">아이폰·갤럭시 그림으로 단계별 안내</span></span>${ico('chev','chev')}</button><button class="row" id="bk"><span class="tx"><span class="nm">기록 백업하기</span><span class="meta">폰을 바꾸거나 사파리 기록을 지울 때 대비해요</span></span>${ico('chev','chev')}</button><button class="row" id="rs"><span class="tx"><span class="nm">기록 복원하기</span><span class="meta">백업 코드를 붙여넣어 그대로 되살려요</span></span>${ico('chev','chev')}</button><button class="row" id="replay"><span class="tx"><span class="nm">처음 안내 다시 보기</span></span>${ico('chev','chev')}</button><button class="row" id="wipe"><span class="tx"><span class="nm danger">풀이 기록 초기화</span><span class="meta">푼 기록·오답·별표·모의고사 기록이 모두 지워져요</span></span></button></div>`;
  app.innerHTML=h;
  $('#back').onclick=()=>go('report');
  if(window.P2A) P2A.bindSettings(app);
  app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v; c[k]=v==='true'?true:v==='false'?false:v; save(); applyTheme(); if(k==='sound'&&c.sound) sfx(true); settings();});
  app.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{store.goal=+b.dataset.goal;save();settings();});
  app.querySelectorAll('[data-pass]').forEach(b=>b.onclick=()=>{store.pass=+b.dataset.pass;save();settings();});
  app.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>{store.cpOff=b.dataset.cp==='1'?0:1;save();settings();});
  $('#replay').onclick=()=>{slideI=0;onboarding();};
  $('#gdOpen').onclick=()=>installGuide();
  $('#bk').onclick=backup; $('#rs').onclick=restore;
  let armed=false; $('#wipe').onclick=()=>{ if(!armed){armed=true;$('#wipe .nm').textContent='한 번 더 누르면 초기화돼요';return;} const cfg=store.cfg; store={ans:{},star:[],sess:null,best:{},round:1,log:{},srs:{},hist:[],goal:20,trk:{},pass:92,passV2:1,cfg,resetAt:Date.now()}; save(); toast('기록을 초기화했어요'); view='home'; render(); };
}
function render(){
  refreshRelease(); applyPendingVersion();
  app.ontouchstart=app.ontouchend=null;
  const s=store.sess;
  if(s&&s.done) return result();
  if(s&&!s.done&&(view==='quiz'||s.mode==='mock')){ view='quiz'; return quiz(); }
  if(view==='note') return note();
  if(view==='report') return report();
  if(view==='study') return study();
  if(view==='settings') return settings();
  if(view==='exam') return exam();
  if(view==='intro') return intro();
  return home();
}
/* ── 첫 실행 경험: 스플래시 → 온보딩 → 설치 안내 → 업데이트 알림 ── */
const ov=document.getElementById('ov');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const META_KEY='promo2-meta-v1';
let meta={onb:false,inst:0,seen:0,seenIds:[]};
try{ const m=JSON.parse(localStorage.getItem(META_KEY)||'null'); if(m) meta=Object.assign(meta,m); }catch(e){}
const saveMeta=()=>{try{localStorage.setItem(META_KEY,JSON.stringify(meta));}catch(e){}};
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(e){return false;}};
const inFrame=()=>{try{return window.self!==window.top;}catch(e){return true;}};
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isMobile=/android|iphone|ipad|ipod/i.test(navigator.userAgent)||isIOS;

function hideSplash(){ const sp=document.getElementById('splash'); if(!sp) return; if(RM){ sp.remove(); return; } sp.classList.add('out'); setTimeout(()=>sp.classList.add('gone'),230); setTimeout(()=>sp.remove(),560); }

const SLIDES=[
 {k:'exam',t:'실제 시험처럼 연습해요',d:'공고와 같은 50문항 · 90분 실전 모의고사.\n과목별 점수와 보기별 해설까지 바로 확인해요.',
  art:`<div class="art-paper"><div class="ap-top"><span>실전 제1회</span><b>87:42</b></div><div class="ap-q"><i></i><i></i><i class="s"></i></div><div class="ap-o sel"><b>1</b><i></i></div><div class="ap-o"><b>2</b><i></i></div><div class="ap-o"><b>3</b><i></i></div></div>`},
 {k:'repeat',t:'틀린 문제는 맞힐 때까지',d:'오답 정복 모드는 틀리면 보기를 섞어 다시 나와요.\n틀린 날부터 1일 뒤, 복습에서 맞히면 3일 뒤, 또 맞히면 7일 뒤에 다시 나와요.',
  art:`<div class="art-cards"><div class="ac c3">7일</div><div class="ac c2">3일</div><div class="ac c1"><span class="x">✕</span> → <span class="o">○</span><small>1일 뒤 복습</small></div></div>`},
 {k:'chart',t:'목표 달성 확률을 실시간으로',d:'푼 기록으로 예상 오답 수와\n목표(오답 4개 이하) 달성 확률을 계산하고, 취약 단원을 짚어줘요.',
  art:`<div class="art-gauge"><svg viewBox="0 0 200 112"><path d="M20 100 A80 80 0 0 1 180 100" class="g-bg"/><path d="M20 100 A80 80 0 0 1 180 100" class="g-fg dash"/></svg><b>78%</b><span>목표 달성 확률</span></div>`},
 {k:'target',t:'매일 조금씩, 꾸준히',d:'예약된 새 문제는 매일 오전 9시에 공개돼요.\n하루 목표를 정하고 시작해 볼까요?',goal:true,
  art:`<div class="art-ring"><div class="ring big" style="--p:72"><b>14</b><span>/20</span></div><span class="fl">🔥 5일 연속</span></div>`}
];
let slideI=0;
function onboarding(){
  ov.hidden=false; ov.className='ov onb';
  const s=SLIDES[slideI], last=slideI===SLIDES.length-1;
  ov.innerHTML=`<div class="onb-wrap"><button class="onb-skip" id="skip">${last?'':'건너뛰기'}</button>
    <div class="onb-art" id="art">${s.art}</div>
    <div class="onb-tx"><h2>${s.t}</h2><p>${esc(s.d)}</p>${s.goal?`<div class="seg onb-goal">${[10,20,30,50].map(g=>`<button data-g="${g}" aria-pressed="${store.goal===g}">하루 ${g}문제</button>`).join('')}</div>`:''}</div>
    <div class="dots">${SLIDES.map((_,i)=>`<i class="${i===slideI?'on':''}"></i>`).join('')}</div>
    <button class="cta" id="onext">${last?'시작하기':'다음'}</button></div>`;
  const art=$('#art'); if(!RM) art.classList.add('in');
  ov.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{store.goal=+b.dataset.g;save();onboarding();});
  const next=()=>{ if(last){ meta.onb=true; meta.seen=activeQuestions.length; meta.seenIds=activeQuestions.map(q=>q.id); saveMeta(); closeOv(); setTimeout(maybeInstall,350); } else { slideI++; onboarding(); } };
  const prev=()=>{ if(slideI>0){ slideI--; onboarding(); } };
  $('#onext').onclick=next;
  const sk=$('#skip'); if(sk&&!last) sk.onclick=()=>{ slideI=SLIDES.length-1; onboarding(); };
  let x0=null; const w=ov.querySelector('.onb-wrap');
  w.ontouchstart=e=>{x0=e.touches[0].clientX;}; w.ontouchend=e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; if(dx<-50) next(); else if(dx>50) prev(); x0=null; };
}
function closeOv(){ ov.classList.add('out'); setTimeout(()=>{ov.hidden=true; ov.className='ov'; ov.innerHTML='';},RM?0:250); }
function sheet(html,onBind){
  ov.hidden=false; ov.className='ov dim';
  ov.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><span class="grab"></span>${html}</div>`;
  ov.onclick=e=>{ if(e.target===ov) closeOv(); };
  onBind&&onBind();
}
function maybeInstall(){
  if(isStandalone()&&isIOS&&!meta.icon2&&meta.onb){ meta.icon2=true; saveMeta(); return iconNotice(); }
  if(isStandalone()||inFrame()||!isMobile) return maybeUpdate();
  if(meta.inst&&Date.now()-meta.inst<3*86400000) return maybeUpdate();
  const steps=isIOS?[['Safari 맨 아래 주소창 오른쪽 <b>⋯</b>를 눌러요','share'],['<b>공유</b> → <b>더 보기</b>를 눌러요','plus'],['<b>홈 화면에 추가</b> → 오른쪽 위 <b>추가</b>','check']]
                  :[['Chrome 오른쪽 위 <b>⋮ 메뉴</b>를 눌러요','menu'],['<b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 골라요','plus'],['<b>설치</b>를 누르면 끝!','check']];
  sheet(`<div class="app-badge"><img src="icon-192.png" alt="" onerror="this.style.display='none'"><div><b>앱으로 설치하기</b><span>홈 화면에서 바로 열리고, 주소창 없이 전체화면으로 풀 수 있어요.</span></div></div>
    <ol class="steps">${steps.map(([t],i)=>`<li><span>${i+1}</span><p>${t}</p></li>`).join('')}</ol>
    <button class="cta" id="instGd">그림으로 따라하기</button><button class="cta ghost" id="instOk">알겠어요</button><button class="linkbtn center" id="instLater">나중에 할게요</button>`,()=>{
      { const g=$('#instGd'); if(g) g.onclick=()=>{meta.inst=Date.now()+30*86400000;saveMeta();closeOv();setTimeout(()=>installGuide(),280);}; }
      $('#instOk').onclick=()=>{meta.inst=Date.now()+30*86400000;saveMeta();closeOv();setTimeout(maybeUpdate,300);};
      $('#instLater').onclick=()=>{meta.inst=Date.now();saveMeta();closeOv();setTimeout(maybeUpdate,300);};
    });
}
function maybeUpdate(){
  const seen=new Set(meta.seenIds||[]);
  const fresh=activeQuestions.filter(q=>!seen.has(q.id));
  if(!meta.onb||!fresh.length||!(meta.seenIds||[]).length){ meta.seenIds=activeQuestions.map(q=>q.id); saveMeta(); return; }
  const by={}; fresh.forEach(q=>{const n=subjOfSec(q.sec).name; by[n]=(by[n]||0)+1;});
  sheet(`<div class="upd"><span class="upd-ic">${ico('bolt')}</span><b>새 문제 ${fresh.length}개가 추가됐어요</b><p>${Object.entries(by).map(([k,v])=>`${esc(k)} ${v}`).join(' · ')}</p></div>
    <button class="cta" id="updGo">새 문제 바로 풀기</button><button class="linkbtn center" id="updLater">나중에</button>`,()=>{
      const done=()=>{meta.seenIds=activeQuestions.map(q=>q.id);saveMeta();};
      $('#updGo').onclick=()=>{done();closeOv();start(fresh.map(q=>q.id),'새로 추가된 문제','practice',{mix:true});};
      $('#updLater').onclick=()=>{done();closeOv();};
    });
}
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.classList.add('out'),1800); setTimeout(()=>t.remove(),2200); }
document.addEventListener('pointerdown',e=>{ const el=e.target.closest('button,.row,.opt,.paper,.qbtn,.chip'); if(!el||el.disabled||matchMedia('(prefers-reduced-motion: reduce)').matches) return; const r=el.getBoundingClientRect(), d=Math.max(r.width,r.height)*1.2; const sp=document.createElement('span'); sp.className='ripple'; sp.style.width=sp.style.height=d+'px'; sp.style.left=(e.clientX-r.left-d/2)+'px'; sp.style.top=(e.clientY-r.top-d/2)+'px'; el.appendChild(sp); setTimeout(()=>sp.remove(),600); },{passive:true});
function launch(){
  setTimeout(()=>{ hideSplash(); setTimeout(()=>{ if(!meta.onb && !(store.sess&&!store.sess.done)) onboarding(); else maybeInstall(); }, RM?0:300); }, RM?150:1900);
}

if(store.sess&&store.sess.mode==='mock'&&!store.sess.done&&store.sess.end<Date.now()) finish();
const hs=(location.hash||'').slice(1);
const hsub=SUBJECTS.find(x=>x.id===hs.toUpperCase())||SUBJECTS.find(x=>x.secs.includes(hs.toUpperCase()));
const hpaper=PAPERS.find(p=>p.id===hs.toLowerCase());
const busy=store.sess&&!store.sess.done;
if(hpaper&&!busy){ view='intro'; introPaper=hpaper.id; render(); }
else if(hsub&&!busy){ start(activeQuestions.filter(q=>hsub.secs.includes(q.sec)).map(q=>q.id),hsub.name,'practice',{mix:true}); }
else render();
launch();

/* ── v11: 별표·신고·백업 ── */
function starIds(){ const ids=new Set(activeQuestions.map(q=>q.id)); return (store.star||[]).filter(id=>ids.has(id)); }
function copyText(t){ try{ if(navigator.clipboard&&window.isSecureContext) return navigator.clipboard.writeText(t).then(()=>true,()=>false); }catch(e){} try{ const ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); const ok=document.execCommand('copy'); ta.remove(); return Promise.resolve(ok);}catch(e){ return Promise.resolve(false);} }
function reportQ(id){
  const q=activeQuestions.find(x=>x.id===id); if(!q) return;
  sheet(`<div class="upd"><span class="upd-ic">${ico('note')}</span><b>이 문제 이상해요</b><p>문제 번호 ${esc(id)} · ${esc(subjOfSec(q.sec).name)}</p></div>
    <div class="chips rep-chips">${['정답이 틀렸어요','해설이 이상해요','법령이 바뀌었어요','오타가 있어요'].map(t=>`<button class="chip" data-why="${t}">${t}</button>`).join('')}</div>
    <textarea id="repTx" class="bk-ta" rows="3" placeholder="어떤 점이 이상한지 적어 주세요 (선택)"></textarea>
    <button class="cta" id="repGo">신고 내용 복사하기</button><p class="bk-note">복사한 내용을 카카오톡으로 김민기 대리에게 보내 주시면 확인 후 고칠게요.</p>`,()=>{
      let tag=''; ov.querySelectorAll('[data-why]').forEach(b=>b.onclick=()=>{tag=b.dataset.why; ov.querySelectorAll('[data-why]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
      $('#repGo').onclick=()=>{ const t=`[2급 진급시험 문제 신고]\n문제: ${id} (${subjOfSec(q.sec).name})\n${q.q.slice(0,60)}…\n유형: ${tag||'-'}\n내용: ${$('#repTx').value.trim()||'-'}`; copyText(t).then(ok=>{ closeOv(); toast(ok?'복사했어요. 카톡에 붙여넣어 보내 주세요':'복사가 안 되면 화면을 캡처해 보내 주세요'); }); };
    });
}
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-rep]'); if(b){ e.preventDefault(); e.stopPropagation(); reportQ(b.dataset.rep); } },true);
function enc(o){ return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
function dec(s){ return JSON.parse(decodeURIComponent(escape(atob(s.replace(/\s+/g,''))))); }
function backup(){
  const code='P2Q1.'+enc({v:1,t:Date.now(),store});
  sheet(`<div class="upd"><span class="upd-ic">${ico('note')}</span><b>기록 백업 코드</b><p>푼 문제 ${Object.keys(store.ans).length}개 · 별표 ${(store.star||[]).length}개 · 모의고사 ${(store.hist||[]).length}회</p></div>
    <textarea class="bk-ta" rows="4" readonly>${code}</textarea>
    <button class="cta" id="bkCopy">코드 복사하기</button><p class="bk-note">카톡 나에게 보내기나 메모장에 붙여 두세요. 새 폰에서 설정 → 기록 복원하기에 붙여넣으면 돼요.</p>`,()=>{
      $('#bkCopy').onclick=()=>copyText(code).then(ok=>{ toast(ok?'백업 코드를 복사했어요':'코드를 길게 눌러 직접 복사해 주세요'); if(ok) closeOv(); });
    });
}
function restore(){
  sheet(`<div class="upd"><span class="upd-ic">${ico('repeat')}</span><b>기록 복원하기</b><p>지금 기기의 기록은 백업 코드 내용으로 바뀌어요.</p></div>
    <textarea id="rsTx" class="bk-ta" rows="4" placeholder="P2Q1.로 시작하는 백업 코드를 붙여넣으세요"></textarea>
    <button class="cta" id="rsGo">복원하기</button>`,()=>{
      $('#rsGo').onclick=()=>{ try{ const raw=$('#rsTx').value.trim(); if(!raw.startsWith('P2Q1.')) throw 0; const d=dec(raw.slice(5)); if(!d||!d.store||typeof d.store.ans!=='object') throw 0; const cfg=store.cfg; store=Object.assign({ans:{},star:[],sess:null,best:{},round:1,log:{},srs:{},hist:[],goal:20,trk:{},pass:60},d.store); store.cfg=store.cfg||cfg; store.sess=null; purgeStale(); save(); closeOv(); toast('기록을 복원했어요'); view='home'; render(); }catch(e){ toast('코드가 올바르지 않아요. 다시 확인해 주세요'); } };
    });
}

/* ── v12: 연출·오늘의 한 문제·D-Day·잔디·배지·결과 카드 ── */
var navDir=1;
function bindSwipe(fn){ let x0=null,y0=null; app.ontouchstart=e=>{ const t=e.touches[0]; x0=t.clientX; y0=t.clientY; }; app.ontouchend=e=>{ if(x0==null) return; const t=e.changedTouches[0], dx=t.clientX-x0, dy=t.clientY-y0; x0=null; if(Math.abs(dx)>70&&Math.abs(dy)<45) fn(dx<0?-1:1); }; }
function hl(s){ return esc(s).replace(/(제\d+조(?:의\d+)?(?:\s?제\d+항)?(?:\s?제\d+호)?(?:\s?단서)?|\d[\d,.]*\s?(?:%p|%|만\s?원|억\s?원|천만\s?원|원|개월|주|일|년|월|급|km|세|점|배|회|분|시간|명|건))/g,'<mark class="hl">$1</mark>'); }
function daysLeft(){ return Math.ceil((new Date(EXAM.date+'T00:00:00+09:00')-new Date())/86400000); }
function dailyQ(){ const d=dayKey9(); let h=0; for(const c of d+'promo2') h=(h*31+c.charCodeAt(0))>>>0; const list=activeQuestions.slice().sort((a,b)=>a.id<b.id?-1:1); return list[h%list.length]; }
function HOTSRC(q){ return '손해사정사 기출 빈출 쟁점'; }
function yesIds(){ return YESX?[].concat(...YESX.sets.map(x=>x.ids)).filter(id=>byId[id]):[]; }
function yesCard(){
  if(!YESX) return '';
  const ids=yesIds(), done=ids.filter(id=>store.ans[id]), ok=done.filter(id=>store.ans[id].ok).length, wr=done.length-ok;
  const pill=x=>{const r=x.ids.filter(id=>store.ans[id]).length, p=Math.round(r/x.ids.length*100); return `<button class="yc-s" data-act="yes" data-id="${x.id}" style="--p:${p}"><span class="yc-ic">${x.ic}</span><b>${esc(x.name)}</b><small>${r}/${x.ids.length}</small></button>`;};
  return `<section class="yesc anim"><span class="pc-top"><span class="pc-ic">📝</span><span class="pc-tx"><b>예상문제지 ${ids.length}문항</b><small>${done.length?`${done.length}문항 풀이 · 정답 ${ok} · 오답 ${wr}`:'실제 시험처럼 간결한 기본 문제 · 과목별'}</small></span><span class="pc-pct">${done.length?Math.round(ok/done.length*100)+'%':''}</span></span><span class="yc-grid">${YESX.sets.map(pill).join('')}</span><span class="pc-btns"><button class="pc-b" data-act="yeswrong" ${wr?'':'disabled'}>틀린 문제 ${wr}</button>${SCOPE?'':`<a class="pc-b" href="${YESX.pdf}" target="_blank" rel="noopener">문제지 PDF</a><a class="pc-b" href="${YESX.ans}" target="_blank" rel="noopener">정답 PDF</a>`}</span></section>`;
}
function pastIds(){ return PASTX?(PASTX.uniqA||[]).concat(PASTX.uniqL||[]).filter(id=>byId[id]):[]; }
function g8Card(){
  if(!G8X) return '';
  const ids=G8X.ids.filter(id=>byId[id]), done=ids.filter(id=>store.ans[id]), ok=done.filter(id=>store.ans[id].ok).length, wr=done.length-ok, todo=ids.length-done.length;
  return `<section class="pastc anim"><span class="pc-top"><span class="pc-ic">🩹</span><span class="pc-tx"><b>${esc(G8X.name)}</b><small>${done.length?`${done.length}/${ids.length}문항 풀이 · 정답 ${ok} · 오답 ${wr}`:`${ids.length}문항 · 8주 초과 검토제도 · 2023 제도개선`}</small></span><span class="pc-pct">${done.length?Math.round(ok/done.length*100)+'%':''}</span></span><span class="pc-btns"><button class="pc-b pri" data-act="g8">${todo&&done.length?`이어 풀기 · ${todo}문항`:done.length?'다시 풀기':'풀기'}</button><button class="pc-b" data-act="g8wrong" ${wr?'':'disabled'}>틀린 문제 ${wr}</button>${SCOPE?'':`<a class="pc-b" href="${G8X.pdf}" target="_blank" rel="noopener">문제지 PDF</a><a class="pc-b" href="${G8X.ans}" target="_blank" rel="noopener">정답 PDF</a>`}</span></section>`;
}
function pastCard(){
  const ids=pastIds(); if(!ids.length) return '';
  const done=ids.filter(id=>store.ans[id]), ok=done.filter(id=>store.ans[id].ok).length, wr=done.length-ok, todo=ids.length-done.length;
  const seg=PASTX.sets.map(x=>{const r=x.ids.filter(id=>store.ans[id]), o=r.filter(id=>store.ans[id].ok).length; return `<span class="pc-seg" style="flex:${x.ids.length}" title="${esc(x.name)}"><i class="o" style="width:${o/x.ids.length*100}%"></i><i class="x" style="width:${(r.length-o)/x.ids.length*100}%"></i></span>`;}).join('');
  return `<section class="pastc anim"><span class="pc-top"><span class="pc-ic">📋</span><span class="pc-tx"><b>사내 기출 ${ids.length}문항</b><small>${done.length?`${done.length}문항 풀이 · 정답 ${ok} · 오답 ${wr}`:'자동차보험·자배법 69 · 보험계약법 42'}</small></span><span class="pc-pct">${done.length?Math.round(ok/done.length*100)+'%':''}</span></span><span class="pc-bar">${seg}</span><span class="pc-lg">${PASTX.sets.map(x=>`<em style="flex:${x.ids.length}">${x.g==='L'?'상법':'자보'}${x.name.match(/\d+세트/)?x.name.match(/(\d+)세트/)[1]:''}</em>`).join('')}</span><span class="pc-btns"><button class="pc-b pri" data-act="pastgo">${todo?`이어 풀기 · ${todo}문항`:'섞어서 다시 풀기'}</button><button class="pc-b" data-act="pastwrong" ${wr?'':'disabled'}>틀린 기출 ${wr}</button></span></section>`;
}
function hotCard(){
  if(!HOT_IDS.length) return '';
  const done=HOT_IDS.filter(id=>store.ans[id]).length, ok=HOT_IDS.filter(id=>store.ans[id]&&store.ans[id].ok).length;
  const pct=Math.round(done/HOT_IDS.length*100);
  return `<div class="label">손해사정사 빈출 쟁점<small>손해사정사 1차 기출에 자주 나온 주제</small></div><button class="hotc anim" data-act="hot"><span class="hc-top"><span class="hc-ic">🔥</span><span class="hc-tx"><b>빈출 ${HOT_IDS.length}문제</b><small>${done?`${done}문제 풀었어요 · 정답 ${ok}개`:'자주 나오는 쟁점부터 잡아요'}</small></span><span class="hc-go">${done>=HOT_IDS.length?'다시':'풀기'} ›</span></span><span class="hc-bar"><i style="width:${pct}%"></i></span></button>`;
}
// 2026. 12. 15. 사용자 지시: 새 문제 공개 중단 → 시험 전까지 과목별 요약본(교재의 핵심·숫자·함정·판례·표만 모은 것)으로 정리
function sumCard(){
  const bk=(typeof BOOK!=='undefined'?BOOK:[]).filter(b=>!SCOPE||SUBJECTS.some(s=>s.id===b.sub)); // BK는 아래에서 정의돼 홈 첫 렌더 땐 아직 못 씀
  if(!bk.length) return '';
  return `<div class="label">과목별 요약본<small>시험 전 마지막 정리 · 핵심·숫자·함정·판례만</small></div><section class="pastc anim"><span class="pc-top"><span class="pc-ic">📒</span><span class="pc-tx"><b>과목별 요약본</b><small>${bk.map(b=>esc(sname(b.name))).join(' · ')}${G8X?' · 경상환자 8주':''}</small></span></span><span class="pc-btns">${bk.map(b=>`<button class="pc-b" data-act="sumbook" data-sub="${b.sub}">${b.ic} ${esc(sname(b.name))}</button>`).join('')}${G8X?`<a class="pc-b" href="pdf/g8_sum.pdf" target="_blank" rel="noopener">🩹 경상환자 8주 요약</a>`:''}</span></section>`;
}
function freshCard(){
  if(!FRESH_IDS.length) return '';
  const done=FRESH_IDS.filter(id=>store.ans[id]).length, all=done>=FRESH_IDS.length;
  return `<div class="label">오늘 공개된 새 문제<small>예약 문제 · 오전 9시 공개</small></div><button class="fresh anim" data-act="fresh"><span class="fr-ic">✨</span><span class="fr-tx"><b>새 문제 ${FRESH_IDS.length}개</b><small>${all?'오늘 새 문제를 다 풀었어요 · 다시 풀기':done?`${done}개 풀었어요 · 이어서 풀기`:'오늘 처음 나온 문제부터 풀어 보세요'}</small></span><span class="fr-go">${all?'다시':'풀기'} ›</span></button>`;
}
function releaseSummary(){
  const next=ALL_QUESTIONS.filter(q=>q.rel&&q.rel>REL_DAY).map(q=>q.rel).sort()[0];
  return `오늘 공개 ${FRESH_IDS.length}개 · ${next?`다음 공개 ${next.slice(5).replace('-','.')} 오전 9시`:'새 문제 공개는 끝났어요 · 요약본으로 정리하세요'}`;
}
function releaseStatus(){
  const build=String(window.BUILD||'');
  const version=/^\d{12}$/.test(build)?`${build.slice(4,6)}.${build.slice(6,8)} ${build.slice(8,10)}:${build.slice(10,12)}`:build;
  const corrected=activeQuestions.filter(q=>q.updated).length;
  return `<div class="list release-status" role="status" aria-live="polite"><div class="row"><span class="tx"><span class="nm">${esc(releaseSummary())}</span><span class="meta">예약 문제는 한국시간 오전 9시 공개${version?' · 앱 버전 '+esc(version):''}</span></span></div>${corrected?`<button class="row" data-act="corrected"><span class="tx"><span class="nm">내용이 보완된 문제 ${corrected}개 다시 보기</span><span class="meta">기존 풀이 기록은 유지돼요</span></span>${ico('chev','chev')}</button>`:''}</div>`;
}
function dailyCard(){
  const d=dayKey9(), q=dailyQ(), r=(store.daily||{})[d];
  return `<div class="label">오늘의 한 문제<small>${d.slice(5).replace('-','.')} · 매일 오전 9시에 바뀌어요</small></div><button class="dq anim" data-act="daily"><span class="dq-top"><span class="dq-tag">${esc(subjOfSec(q.sec).name)}${isHard(q)?' · 고난도':''}</span>${r?`<span class="dq-st ${r.ok?'ok':'no'}">${r.ok?'✓ 맞혔어요':'✕ 틀렸어요'}</span>`:''}</span><span class="dq-q">${esc(q.q)}</span><span class="dq-go">${r?'다시 풀어보기':'지금 풀기'} ›</span></button>`;
}
function lastCheckIds(){ const st=stats(); const seen=new Set(), out=[]; const add=a=>a.forEach(id=>{ if(byId[id]&&!seen.has(id)&&out.length<20){ seen.add(id); out.push(id);} });
  add(shuffle(st.wrongIds).slice(0,8)); add(shuffle(dueIds())); add(shuffle(starIds()).slice(0,4));
  const pr=predict(); const weak=pr.per.slice().sort((a,b)=>a.p-b.p).slice(0,2).map(x=>x.sub);
  weak.forEach(sub=>add(shuffle(activeQuestions.filter(q=>sub.secs.includes(q.sec)).map(q=>q.id)).slice(0,4)));
  add(shuffle(activeQuestions.filter(isHard).map(q=>q.id))); return shuffle(out); }
function ddayCard(){
  const d=daysLeft(); let cls='', t='', p='', btn=false;
  if(d<0) return '';
  if(d===0){ cls='d0'; t='오늘이 시험날이에요'; p=`${EXAM.label} · 90분 · 50문항. 지금까지 충분히 준비했어요. 잘 보고 오세요!`; }
  else if(d===1){ cls='d1'; t='내일이 시험이에요'; p='새 문제보다 오답·별표만 가볍게 훑고 일찍 쉬어요.'; btn=true; }
  else if(d<=7){ cls='d7'; t=`실전 주간 · D-${d}`; p='하루 한 번 실전 모의고사, 틀린 문제는 바로 오답 정복.'; btn=true; }
  else if(d<=30){ cls='d30'; t=`마지막 한 달 · D-${d}`; p='취약 과목부터 채우고, 주 2회 모의고사로 시간 감각을 익혀요.'; }
  else return '';
  return `<section class="dday-card ${cls} anim"><b>${t}</b><p>${p}</p>${btn?`<button class="cta sm" data-act="lastcheck">마지막 점검 20문제</button>`:''}</section>`;
}
function comboBurst(n){ if(RM){ toast(`🔥 ${n}연속 정답!`); return; } const el=document.createElement('div'); el.className='burst'; el.innerHTML=`<span>🔥</span><b>${n}연속 정답!</b>`; document.body.appendChild(el); setTimeout(()=>el.remove(),1500); if(n>=10) confetti(); }
var BADGES=[
 ['first','🌱','첫걸음','첫 문제 풀기',st=>st.done>=1],
 ['q50','✏️','50문제','50문항 풀기',st=>st.done>=50],
 ['q100','📚','100문제','100문항 풀기',st=>st.done>=100],
 ['all','🏁','1회독 완주','전 문항 한 번씩 풀기',st=>st.done>=st.N],
 ['st3','🔥','3일 연속','3일 연속 학습',()=>streak()>=3],
 ['st7','⚡','7일 연속','7일 연속 학습',()=>streak()>=7],
 ['c10','🎯','10연속','10문제 연속 정답',()=>(store.maxCombo||0)>=10],
 ['hard20','💎','고난도 사냥꾼','고난도 20문항 정답',()=>activeQuestions.filter(q=>isHard(q)&&store.ans[q.id]&&store.ans[q.id].ok).length>=20],
 ['mock1','📝','첫 모의고사','실전 모의고사 1회 응시',()=>(store.hist||[]).length>=1],
 ['pass','🎓','목표 달성','모의고사 목표 점수 넘기',()=>(store.hist||[]).some(h=>h.sc>=(store.pass||92))],
 ['m90','🏆','90점 클럽','모의고사 90점 이상',()=>(store.hist||[]).some(h=>h.sc>=90)],
 ['master','👑','과목 마스터','한 과목 20문항 이상·정답률 80%',()=>SUBJECTS.some(sub=>{const d=activeQuestions.filter(q=>sub.secs.includes(q.sec)&&store.ans[q.id]);return d.length>=20&&d.filter(q=>store.ans[q.id].ok).length/d.length>=.8;})],
 ['daily7','☀️','오늘의 7문제','오늘의 한 문제 7번 풀기',()=>Object.keys(store.daily||{}).length>=7],
 ['clean','✨','오답 제로','50문항 이상 풀고 오답 0개',st=>st.done>=50&&st.wrongIds.length===0]
];
function checkBadges(silent){ store.badges=store.badges||{}; const st=stats(); const got=[]; BADGES.forEach(b=>{ if(!store.badges[b[0]]){ let ok=false; try{ok=b[4](st);}catch(e){} if(ok){ store.badges[b[0]]=Date.now(); got.push(b);} } }); if(got.length){ save(); if(!silent) got.forEach((b,i)=>setTimeout(()=>badgePop(b),i*1700)); } }
function badgePop(b){ const el=document.createElement('div'); el.className='bpop'; el.innerHTML=`<span class="be">${b[1]}</span><span><small>새 배지 획득</small><b>${esc(b[2])}</b></span>`; document.body.appendChild(el); sfx('combo'); buzz(15); setTimeout(()=>el.classList.add('out'),2300); setTimeout(()=>el.remove(),2700); }
function badgeGrid(){ const have=store.badges||{}; const n=BADGES.filter(b=>have[b[0]]).length;
  return `<div class="label">배지<small>${n} / ${BADGES.length} 획득</small></div><div class="badges anim">`+BADGES.map(b=>`<div class="bd ${have[b[0]]?'on':''}" title="${esc(b[3])}"><span class="be">${b[1]}</span><b>${esc(b[2])}</b><small>${esc(b[3])}</small></div>`).join('')+`</div>`; }
function heatmap(){
  const toK=t=>new Date(t+9*3600000).toISOString().slice(0,10);
  const now=Date.now(), dow=new Date(now+9*3600000).getUTCDay(), mon=(dow+6)%7;
  const start=now-(mon+7*9)*DAY; const examT=new Date(EXAM.date+'T12:00:00+09:00').getTime();
  const end=Math.max(now,examT); const cells=[]; let i=0;
  for(let t=start;t<=end+6*DAY;t+=DAY,i++){ const k=toK(t); if(i%7===0&&t>end) break; const n=(store.log[k]||{n:0}).n; const lv=n===0?0:n<store.goal/2?1:n<store.goal?2:3; const isEx=k===EXAM.date, fut=t>now&&k!==today(); cells.push(`<i class="l${lv}${fut?' f':''}${isEx?' ex':''}${k===today()?' td':''}" title="${k} · ${n}문제"></i>`); }
  const act=Object.values(store.log).filter(x=>x.n>0).length;
  return `<div class="label">학습 잔디<small>${act}일 공부 · 시험일(★)까지</small></div><div class="qcard heat anim"><div class="hm">${cells.join('')}</div><div class="hl-leg"><span>적음</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><span>목표 달성</span><i class="ex"></i><span>시험일</span></div></div>`;
}
function shareCard(d){
  const W=1080,H=1350,c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  const F='Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,'#1b64da'); g.addColorStop(.5,'#3182f6'); g.addColorStop(1,'#6a5cff'); x.fillStyle=g; x.fillRect(0,0,W,H);
  x.globalAlpha=.35; x.fillStyle='#9fe7ff'; x.beginPath(); x.arc(120,140,260,0,7); x.fill(); x.fillStyle='#b197fc'; x.beginPath(); x.arc(980,1240,300,0,7); x.fill(); x.globalAlpha=1;
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();};
  x.fillStyle='rgba(255,255,255,.85)'; x.font=`600 34px ${F}`; x.fillText('2급 승진자격시험 · 예상 기출문제',80,120);
  x.fillStyle='#fff'; x.font=`800 58px ${F}`; x.fillText(d.title+' 결과',80,200);
  rr(60,250,W-120,1000,48); x.fillStyle='#fff'; x.fill();
  x.fillStyle='#191f28'; x.font=`800 230px ${F}`; x.textAlign='center'; x.fillText(String(d.sc),W/2-40,530);
  x.font=`700 64px ${F}`; x.fillStyle='#8b95a1'; x.fillText(d.mock?'점':'점(정답률)',W/2+(d.sc>=100?190:150),530); x.textAlign='left';
  x.textAlign='center'; x.font=`600 38px ${F}`; x.fillStyle='#4e5968'; x.fillText(`${d.n}문항 중 ${d.ok}문항 정답 · 등급 ${d.grade}`,W/2,610); x.textAlign='left';
  if(d.mock){ const ok=d.sc>=d.pass; x.save(); x.translate(860,330); x.rotate(-.22); x.strokeStyle=ok?'#0ca678':'#f04452'; x.lineWidth=10; x.beginPath(); x.arc(0,0,105,0,7); x.stroke(); x.lineWidth=4; x.beginPath(); x.arc(0,0,88,0,7); x.stroke(); x.fillStyle=ok?'#0ca678':'#f04452'; x.font=`900 50px ${F}`; x.textAlign='center'; x.fillText(ok?'목표달성':'재도전',0,18); x.restore(); }
  let y=700; x.font=`700 34px ${F}`;
  d.by.slice(0,5).forEach(b=>{ const r=b.o/b.n; x.fillStyle='#191f28'; x.font=`700 34px ${F}`; x.fillText(b.name,120,y); x.textAlign='right'; x.fillStyle='#4e5968'; x.font=`600 32px ${F}`; x.fillText(d.mock?`${b.o*2}/${b.n*2}점`:`${b.o}/${b.n}`,W-120,y); x.textAlign='left';
    rr(120,y+20,W-240,22,11); x.fillStyle='#f2f4f6'; x.fill(); if(r>0){ rr(120,y+20,Math.max(22,(W-240)*r),22,11); x.fillStyle=r<.6?'#f04452':'#3182f6'; x.fill(); } y+=104; });
  x.fillStyle='#8b95a1'; x.font=`500 30px ${F}`; x.fillText(`${today().replace(/-/g,'.')} · 시험까지 ${dday()}`,120,1205);
  const url=c.toDataURL('image/png');
  sheet(`<div class="upd"><b>결과 카드</b><p>이미지를 길게 눌러 사진에 저장하거나 공유하세요.</p></div><img class="rc-img" src="${url}" alt="결과 카드"><button class="cta" id="rcShare">공유하기</button>`,()=>{
    $('#rcShare').onclick=()=>{ c.toBlob(bl=>{ try{ const f=new File([bl],'2급시험_결과.png',{type:'image/png'}); if(navigator.canShare&&navigator.canShare({files:[f]})){ navigator.share({files:[f],title:'2급 진급시험 결과'}).catch(()=>{}); return; } }catch(e){} const a=document.createElement('a'); a.href=url; a.download='2급시험_결과.png'; document.body.appendChild(a); a.click(); a.remove(); toast('이미지를 저장했어요'); },'image/png'); };
  });
}
checkBadges(true);


/* ── v13: 토스·카카오톡 디테일 ── */
var noteSub='';
function kTime(){ const d=new Date(), h=d.getHours(); return (h<12?'오전 ':'오후 ')+((h%12)||12)+':'+String(d.getMinutes()).padStart(2,'0'); }
function quitSheet(mock){
  sheet(`<div class="upd"><span class="upd-ic">${ico(mock?'exam':'home')}</span><b>${mock?'시험을 그만둘까요?':'그만 풀까요?'}</b><p>${mock?'지금 나가면 채점 없이 종료돼요.':'푼 기록은 저장돼요. 홈에서 이어서 풀 수 있어요.'}</p></div><div class="btn2"><button class="cta ghost" id="qsStay">계속 풀기</button><button class="cta ${mock?'danger':''}" id="qsGo">${mock?'종료하기':'나가기'}</button></div>`,()=>{
    $('#qsStay').onclick=closeOv;
    $('#qsGo').onclick=()=>{ closeOv(); clearInterval(tick); if(mock){store.sess=null;save();} view='home'; render(); top(); };
  });
}
function tabBadge(v){
  let n=0;
  if(v==='home') n=dueIds().length+((store.daily||{})[dayKey9()]?0:1);
  if(v==='report'){ const seen=store.badgeSeen||{}; n=Object.keys(store.badges||{}).filter(k=>!seen[k]).length; }
  return n?`<em class="tb">${n>99?'99+':n}</em>`:'';
}
function noteChips(list){
  const SH={F:'자배법',E:'손해사정',D:'보험계약법',Y:'공제약관',G:'상식'};
  const cnt=id=>list.filter(q=>subjOfSec(q.sec).id===id).length;
  return `<div class="folders"><button data-ns="" aria-pressed="${!noteSub}">전체 <i>${list.length}</i></button>`+SUBJECTS.map(sub=>`<button data-ns="${sub.id}" aria-pressed="${noteSub===sub.id}">${SH[sub.id]||esc(sub.name)} <i>${cnt(sub.id)}</i></button>`).join('')+`</div>`;
}
/* 스크롤하면 작은 제목이 붙는 상단 바 */
var appbar=document.createElement('div'); appbar.className='appbar'; appbar.setAttribute('aria-hidden','true'); document.body.appendChild(appbar);
function updBar(){ const t=app.querySelector('h1.title'); const on=!!t&&!app.querySelector('.qbar')&&window.scrollY>t.offsetTop+t.offsetHeight-10; if(on){ const tx=t.textContent.replace(/\s+/g,' ').trim(); if(appbar.textContent!==tx) appbar.textContent=tx; } appbar.classList.toggle('on',on); }
window.addEventListener('scroll',updBar,{passive:true});
new MutationObserver(()=>{ appbar.classList.remove('on'); requestAnimationFrame(updBar); }).observe(app,{childList:true});
/* 탭 배지 새로 반영 */
if(!tabbar.hidden){ const cur=tabbar.querySelector('[aria-current="true"]'); if(cur) showTabs(cur.dataset.tab); }


/* ── v14: 합격 준비도·합격 플랜·암기 카드 ── */
function isMastered(id){ const a=store.ans[id]; return !!(a&&a.ok&&!store.srs[id]); }
function readiness(){ let w=0,t=0; const per=SUBJECTS.map(sub=>{ const qs=activeQuestions.filter(q=>sub.secs.includes(q.sec)); const m=qs.filter(q=>isMastered(q.id)).length; const r=qs.length?m/qs.length:0; w+=r*sub.n; t+=sub.n; return {sub,m,n:qs.length,r}; }); return {pct:Math.round(w/t*100),per}; }
function planInfo(){ const left=activeQuestions.filter(q=>!isMastered(q.id)).length; const d=daysLeft(); const days=Math.max(1,d-7); return {left,d,days,need:Math.ceil(left/days)}; }
function planCard(){
  const rd=readiness(), p=planInfo(); if(p.d<0) return '';
  const msg=p.left===0?'모든 문제를 숙달했어요! 이제 모의고사로 실전 감각만 유지해요.':p.d<=7?`시험 주간이에요. 오답·별표 위주로 하루 ${Math.min(p.left,40)}문제씩 정리해요.`:`하루 <b>${p.need}문제</b>씩 풀면 시험 1주 전까지 전 범위를 숙달할 수 있어요.`;
  return `<div class="label">합격 플랜<small>숙달 = 맞히고 복습까지 끝낸 문제</small></div><section class="plan anim">
    <div class="pl-top"><div class="pl-ring" style="--p:${rd.pct}"><b>${rd.pct}<small>%</small></b></div><div class="pl-tx"><span>합격 준비도</span><p>${msg}</p></div></div>
    <div class="pl-bars">${rd.per.map(x=>`<div class="pl-b"><span>${({F:'자배법',E:'손해사정',D:'보험계약법',Y:'공제약관',G:'상식'})[x.sub.id]}</span><i><em style="width:${Math.round(x.r*100)}%"></em></i><b>${x.m}/${x.n}</b></div>`).join('')}</div>
    ${p.left&&p.d>7&&store.goal!==Math.min(50,Math.max(10,p.need))?`<button class="cta ghost sm" data-act="setgoal">하루 목표를 ${Math.min(50,Math.max(10,p.need))}문제로 맞추기</button>`:''}
  </section>`;
}
const FL=(typeof FLASH!=='undefined'?FLASH:[]).filter(c=>!SCOPE||SUBJECTS.some(s=>s.secs.includes(c.sec))); // 범위 밖 과목 카드는 뺀다
const flKnown=()=>store.fk||(store.fk={});
function flashEntry(){ const nw=stats().wrongIds.length, kn=FL.filter(c=>flKnown()[c.id]).length;
  return `<div class="list anim" style="margin-bottom:14px"><button class="row" data-act="flash"><span class="ic y" style="font-size:22px">🃏</span><span class="tx"><span class="nm">암기 카드</span><span class="meta">핵심 개념 ${FL.length}장 · 외운 카드 ${kn}장 · 오답 ${nw}장</span></span>${ico('chev','chev')}</button></div>`; }
var fc=null;
function flashStart(kind){
  let cards;
  if(kind==='wrong'||kind==='star'){ const ids=kind==='wrong'?stats().wrongIds:starIds(); cards=ids.map(id=>({q:id})); }
  else { const pool=kind==='all'||kind==='left'?FL:FL.filter(c=>subjOfSec(c.sec).id===kind); cards=(kind==='left'?pool.filter(c=>!flKnown()[c.id]):pool).map(c=>({c:c.id})); }
  if(!cards.length){ toast(kind==='wrong'?'틀린 문제가 없어요':kind==='left'?'모든 카드를 외웠어요!':'카드가 없어요'); return; }
  fc={cards:shuffle(cards),i:0,flip:false,known:0,again:0,kind}; flashShow();
}
function flashPick(){
  const kn=flKnown(), by=SUBJECTS.map(sub=>{const all=FL.filter(c=>subjOfSec(c.sec).id===sub.id); return {sub,n:all.length,k:all.filter(c=>kn[c.id]).length};}).filter(x=>x.n);
  const tot=FL.length, done=FL.filter(c=>kn[c.id]).length;
  sheet(`<div class="upd"><span class="upd-ic" style="font-size:26px">🃏</span><b>암기 카드</b><p>앞면 질문 → 뒤집으면 핵심 답·설명·함정 포인트·근거 조문. "알아요"를 누른 카드는 외운 카드로 기록돼요.</p></div>
   <div class="fk-prog"><div><b>${done}</b>/${tot}장 외움</div><span><i style="width:${tot?done/tot*100:0}%"></i></span></div>
   <div class="list"><button class="row" data-fk="left"><span class="tx"><span class="nm">아직 못 외운 카드</span><span class="meta">${tot-done}장 · 추천</span></span>${ico('chev','chev')}</button><button class="row" data-fk="all"><span class="tx"><span class="nm">전체 핵심 카드</span><span class="meta">${tot}장 · 숫자·기간·요건·빈출 쟁점</span></span>${ico('chev','chev')}</button></div>
   <div class="label" style="margin-top:14px">과목별</div><div class="fk-subs">${by.map(x=>`<button data-fk="${x.sub.id}"><b>${esc(sname(x.sub.name))}</b><small>${x.k}/${x.n}장</small></button>`).join('')}</div>
   <div class="label" style="margin-top:14px">내 문제로</div><div class="list"><button class="row" data-fk="wrong"><span class="tx"><span class="nm">내 오답</span><span class="meta">${stats().wrongIds.length}장 · 보기별 해설까지</span></span>${ico('chev','chev')}</button><button class="row" data-fk="star"><span class="tx"><span class="nm">별표</span><span class="meta">${starIds().length}장</span></span>${ico('chev','chev')}</button></div>`,()=>{
    ov.querySelectorAll('[data-fk]').forEach(b=>b.onclick=()=>{ closeOv(); setTimeout(()=>flashStart(b.dataset.fk),260); });
  });
}
const FLMAP=Object.fromEntries(FL.map(c=>[c.id,c]));
function flashFace(card){
  if(card.c){ const c=FLMAP[card.c], k=flKnown()[c.id];
    return {front:`<small>${esc(sname(subjOfSec(c.sec).name))} · ${esc(c.tp)}${k?' · <i class="fk-k">외움</i>':''}</small><b>${esc(c.f)}</b>`,
      back:`<small>정답</small><b class="fk-a">${esc(c.a)}</b><span class="fc-exp">${hl(c.d)}</span>${c.t?`<span class="fk-t"><em>⚠️ 자주 틀려요</em>${esc(c.t)}</span>`:''}<span class="fk-r">근거 · ${esc(c.r)}</span>`}; }
  const q=byId[card.q], neg=/옳지 않은|아닌 것|해당하지 않는|틀린|거리가 먼|없는 것/.test(q.q);
  return {front:`<small>${esc(sname(subjOfSec(q.sec).name))} · ${card.q}</small><b>${esc(q.q)}</b>${q.case?`<span class="fc-box">${esc(q.case)}</span>`:''}${q.box?`<span class="fc-box">${q.box.map(esc).join('<br>')}</span>`:''}<ol class="fk-opts">${q.opts.map(o=>`<li>${esc(o)}</li>`).join('')}</ol>`,
    back:`<small>정답 ${q.ans+1}번${neg?' (옳지 않은 것)':''}</small><b class="fk-a">${esc(q.opts[q.ans])}</b><span class="fc-exp">${hl(q.exp)}</span>${q.why?`<ul class="fk-why">${q.why.map((w,i)=>`<li class="${i===q.ans?'a':''}"><b>${i+1}</b><span>${esc(w)}</span></li>`).join('')}</ul>`:''}<span class="fk-r">근거 · ${esc(q.ref||'')}</span>`};
}
function flashShow(){
  if(!fc) return; const done=fc.i>=fc.cards.length;
  ov.hidden=false; ov.className='ov fcv'; ov.onclick=null;
  if(done){ const kn=FL.filter(c=>flKnown()[c.id]).length; ov.innerHTML=`<div class="fc-wrap"><div class="fc-done"><span>🎉</span><b>카드 ${fc.cards.length}장 완료!</b><p>바로 안 카드 ${fc.known}장 · 다시 본 카드 ${fc.again}번${FL.length?`<br>전체 핵심 카드 ${kn}/${FL.length}장 외움`:''}</p><button class="cta" id="fcEnd">닫기</button><button class="cta ghost" id="fcMore">다른 카드 고르기</button></div></div>`; $('#fcEnd').onclick=()=>{fc=null;closeOv();}; $('#fcMore').onclick=()=>{fc=null;closeOv();setTimeout(flashPick,260);}; return; }
  const card=fc.cards[fc.i], f=flashFace(card);
  ov.innerHTML=`<div class="fc-wrap"><div class="fc-bar"><button class="x-btn" id="fcX" aria-label="닫기">✕</button><div class="track"><i style="width:${fc.i/fc.cards.length*100}%"></i></div><span class="count">${fc.i+1}/${fc.cards.length}</span></div>
   <button class="fc ${fc.flip?'on':''}" id="fcCard"><span class="fc-in"><span class="fc-f">${f.front}<em>탭해서 뒤집기</em></span><span class="fc-b">${f.back}</span></span></button>
   <div class="fc-act">${fc.flip?`<button class="cta ghost" id="fcNo">아직 몰라요</button><button class="cta" id="fcOk">알아요</button>`:`<button class="cta" id="fcFlip">정답 보기</button>`}</div></div>`;
  const flip=()=>{fc.flip=!fc.flip;flashShow();};
  $('#fcCard').onclick=flip; const fl=$('#fcFlip'); if(fl) fl.onclick=flip;
  $('#fcX').onclick=()=>{fc=null;closeOv();};
  const ok=$('#fcOk'), no=$('#fcNo');
  if(ok) ok.onclick=()=>{ if(card.c){ flKnown()[card.c]=Date.now(); save(); } fc.known++;fc.i++;fc.flip=false;buzz(10);flashShow();};
  if(no) no.onclick=()=>{ if(card.c&&flKnown()[card.c]){ delete flKnown()[card.c]; save(); } fc.again++;fc.cards.push(card);fc.i++;fc.flip=false;flashShow();};
}


/* v16: 아이폰 홈 화면 아이콘 교체 안내 (한 번만) */
function iconNotice(){
  sheet(`<div class="app-badge"><img src="icon-192.png" alt=""><div><b>새 아이콘이 나왔어요</b><span>아이폰은 홈 화면 아이콘을 자동으로 바꿔주지 않아서, 한 번만 다시 추가해 주세요.</span></div></div>
    <ol class="steps"><li><span>1</span><p>먼저 아래 <b>백업 코드 복사</b> → 카톡 나에게 보내기에 붙여 두기 <b>(꼭!)</b> 아이폰은 앱을 지우면 기록도 같이 지워져요</p></li><li><span>2</span><p>지금 아이콘을 길게 눌러 <b>앱 제거</b></p></li><li><span>3</span><p>사파리에서 사이트를 열고 <b>공유 → 홈 화면에 추가</b></p></li><li><span>4</span><p>새 아이콘으로 열고 <b>설정 → 기록 복원하기</b>에 코드 붙여넣기</p></li></ol>
    <button class="cta" id="icBk">백업 코드 복사</button><button class="cta ghost" id="icGd">3단계 그림으로 보기</button><button class="linkbtn center" id="icLater">다음에 할게요</button>`,()=>{
      $('#icBk').onclick=()=>{ const code='P2Q1.'+enc({v:1,t:Date.now(),store}); copyText(code).then(ok=>toast(ok?'백업 코드를 복사했어요. 카톡 나에게 보내기에 붙여 두세요':'설정 → 기록 백업하기에서 복사해 주세요')); };
      $('#icGd').onclick=()=>{ closeOv(); setTimeout(()=>installGuide('ios'),280); };
      $('#icLater').onclick=()=>{ closeOv(); setTimeout(maybeUpdate,300); };
    });
}

/* ── v17: 홈 화면 추가 그림 안내 ── */
var gd={os:'ios',i:0};
function pmBar(hl){ return `<div class="pm-bar"><span class="pm-b">‹</span><span class="pm-url">siskimmk-cpu.github.io</span><span class="pm-b ${hl==='more'?'hl':''}">⋯</span></div>`; }
function pmPage(){ return `<div class="pm-page"><i class="w60"></i><i class="w80 big"></i><i class="card"></i><i class="w70"></i><i class="w50"></i></div>`; }
function pmIcon(){ return `<img class="pm-ic" src="icon-192.png" alt="" onerror="this.style.visibility='hidden'">`; }
var GUIDE={
 ios:[
  {t:'사파리로 열어요',d:'카톡에서 링크를 열었다면 화면 아래쪽(또는 위쪽) <b>⋮</b> 메뉴 → <b>다른 브라우저로 열기</b>(또는 <b>Safari로 열기</b>)를 골라요. 카톡 안 화면에서는 홈 화면에 추가가 안 돼요.',
   m:()=>`<div class="pm-scr">${pmPage()}<div class="pm-menu up"><span>새로고침</span><span>링크 복사</span><span class="hl">다른 브라우저로 열기</span></div><div class="pm-kbar"><span>✕</span><span class="pm-kt">2급 합격</span><span class="hl-dot">⋮</span></div></div>`},
  {t:'아래 ⋯ 버튼을 눌러요',d:'사파리 화면 맨 아래 주소창 오른쪽의 <b>⋯</b>(더보기)를 눌러요.<br><small>예전 iOS는 아래 가운데 <b>공유 버튼</b>(네모에 화살표)을 바로 누르면 돼요 → 4단계로</small>',
   m:()=>`<div class="pm-scr">${pmPage()}${pmBar('more')}</div>`},
  {t:'공유를 눌러요',d:'올라온 메뉴에서 <b>공유</b>를 눌러요.',
   m:()=>`<div class="pm-scr">${pmPage()}<div class="pm-menu"><span class="hl"><em>⬆︎</em>공유</span><span><em>☆</em>즐겨찾기에 추가</span><span><em>⌕</em>페이지에서 찾기</span><span><em>⧉</em>새 탭</span></div>${pmBar()}</div>`},
  {t:'더 보기를 눌러요',d:'공유 창이 뜨면 아래쪽 목록에서 <b>더 보기</b>를 눌러 메뉴를 펼쳐요.',
   m:()=>`<div class="pm-scr dim">${pmPage()}<div class="pm-sheet"><div class="pm-sh-h">${pmIcon()}<span><b>2급 합격</b><small>siskimmk-cpu.github.io</small></span></div><div class="pm-apps"><i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i></div><div class="pm-list"><span>복사</span><span>읽기 목록에 추가</span><span class="hl">더 보기 <em>⌄</em></span></div></div></div>`},
  {t:'홈 화면에 추가를 눌러요',d:'펼쳐진 목록을 조금 내려서 <b>홈 화면에 추가</b>를 눌러요.',
   m:()=>`<div class="pm-scr dim">${pmPage()}<div class="pm-sheet tall"><div class="pm-list"><span>복사</span><span>읽기 목록에 추가</span><span>즐겨찾기에 추가</span><span>페이지에서 찾기</span><span class="hl">홈 화면에 추가 <em>⊞</em></span><span>프린트</span></div></div></div>`},
  {t:'오른쪽 위 추가를 눌러요',d:'이름이 <b>2급 합격</b>인지 보고, <b>웹 앱으로 열기</b>가 켜져 있는 상태로 오른쪽 위 <b>추가</b>를 눌러요.',
   m:()=>`<div class="pm-scr"><div class="pm-add"><div class="pm-nav"><span>취소</span><b>홈 화면에 추가</b><span class="hl">추가</span></div><div class="pm-row">${pmIcon()}<span><b>2급 합격</b><small>https://siskimmk-cpu.github.io/…</small></span></div><div class="pm-tg"><span>웹 앱으로 열기</span><i class="on"></i></div></div></div>`},
  {t:'끝! 홈 화면에서 열어요',d:'홈 화면에 생긴 <b>2급 합격</b> 아이콘을 누르면 주소창 없이 앱처럼 열려요.',
   m:()=>`<div class="pm-scr home"><div class="pm-grid"><i></i><i></i><i></i><i></i><i></i><span class="me">${pmIcon()}<small>2급 합격</small></span><i></i><i></i></div></div>`}
 ],
 android:[
  {t:'크롬으로 열어요',d:'카톡에서 열었다면 화면 위쪽(또는 아래쪽) <b>⋮</b> 메뉴 → <b>다른 브라우저로 열기</b>를 눌러 <b>Chrome</b>으로 열어요.',
   m:()=>`<div class="pm-scr"><div class="pm-cbar"><span class="pm-b">✕</span><span class="pm-url" style="background:none;text-align:center">2급 합격</span><span class="pm-b hl">⋮</span></div>${pmPage()}<div class="pm-menu right"><span>새로고침</span><span>링크 복사</span><span class="hl">다른 브라우저로 열기</span></div></div>`},
  {t:'오른쪽 위 ⋮ 을 눌러요',d:'크롬 주소창 오른쪽 끝의 <b>⋮</b>(점 세 개)를 눌러요.',
   m:()=>`<div class="pm-scr"><div class="pm-cbar"><span class="pm-url">siskimmk-cpu.github.io</span><span class="pm-b hl">⋮</span></div>${pmPage()}</div>`},
  {t:'홈 화면에 추가를 눌러요',d:'메뉴에서 <b>홈 화면에 추가</b>(또는 <b>앱 설치</b>)를 눌러요.',
   m:()=>`<div class="pm-scr"><div class="pm-cbar"><span class="pm-url">siskimmk-cpu.github.io</span><span class="pm-b">⋮</span></div>${pmPage()}<div class="pm-menu right"><span>새 탭</span><span>방문 기록</span><span>다운로드</span><span class="hl">홈 화면에 추가</span><span>설정</span></div></div>`},
  {t:'설치를 눌러요',d:'창이 뜨면 <b>설치</b>(또는 <b>추가</b>)를 눌러요.',
   m:()=>`<div class="pm-scr dim">${pmPage()}<div class="pm-dlg">${pmIcon()}<b>앱을 설치할까요?</b><small>2급 합격</small><div><span>취소</span><span class="hl">설치</span></div></div></div>`},
  {t:'끝! 홈 화면에서 열어요',d:'홈 화면이나 앱 목록의 <b>2급 합격</b> 아이콘으로 바로 열려요.',
   m:()=>`<div class="pm-scr home"><div class="pm-grid"><i></i><i></i><i></i><i></i><i></i><span class="me">${pmIcon()}<small>2급 합격</small></span><i></i><i></i></div></div>`}
 ]
};
function installGuide(os){ gd={os:os||(/android/i.test(navigator.userAgent)?'android':'ios'),i:0}; guideShow(); }
function guideShow(){
  const L=GUIDE[gd.os], s=L[gd.i], last=gd.i===L.length-1;
  ov.hidden=false; ov.className='ov fcv gdv'; ov.onclick=null;
  ov.innerHTML=`<div class="fc-wrap gd-wrap"><div class="gd-top"><button class="x-btn" id="gdX" aria-label="닫기">✕</button><div class="seg gd-os"><button data-os="ios" aria-pressed="${gd.os==='ios'}">아이폰</button><button data-os="android" aria-pressed="${gd.os==='android'}">갤럭시</button></div></div>
    <div class="gd-main"><div class="pm">${s.m()}<span class="tap"></span></div>
    <div class="gd-tx"><span class="gd-no">${gd.i+1} / ${L.length}</span><h2>${s.t}</h2><p>${s.d}</p></div></div>
    <div class="gd-foot"><div class="dots">${L.map((_,k)=>`<i class="${k===gd.i?'on':''}"></i>`).join('')}</div><div class="fc-act"><button class="cta ghost" id="gdPrev" ${gd.i?'':'disabled'}>이전</button><button class="cta" id="gdNext">${last?'다 했어요':'다음'}</button></div></div></div>`;
  $('#gdX').onclick=closeOv;
  ov.querySelectorAll('[data-os]').forEach(b=>b.onclick=()=>{gd={os:b.dataset.os,i:0};guideShow();});
  $('#gdPrev').onclick=()=>{ if(gd.i>0){gd.i--;guideShow();} };
  $('#gdNext').onclick=()=>{ if(last){ closeOv(); toast('홈 화면의 "2급 합격" 아이콘으로 열어 보세요'); } else { gd.i++; guideShow(); } };
  const w=ov.querySelector('.gd-wrap'); let x0=null; w.ontouchstart=e=>{x0=e.touches[0].clientX;}; w.ontouchend=e=>{ if(x0==null)return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(dx<-60&&!last){gd.i++;guideShow();} else if(dx>60&&gd.i>0){gd.i--;guideShow();} };
}

/* ── v18: PC 키보드 단축키 ── */
var kbdEl=null;
function kbdHint(on){ const pc=matchMedia('(min-width:1024px) and (hover:hover)').matches; if(!pc){ if(kbdEl){kbdEl.remove();kbdEl=null;} return; }
  if(on&&!kbdEl){ kbdEl=document.createElement('div'); kbdEl.className='kbd-hint'; kbdEl.innerHTML='<span><kbd>1</kbd>~<kbd>5</kbd> 보기 선택</span><span><kbd>Enter</kbd> 다음</span><span><kbd>←</kbd><kbd>→</kbd> 이동</span><span><kbd>S</kbd> 별표</span><span><kbd>Esc</kbd> 나가기</span>'; document.body.appendChild(kbdEl); }
  else if(!on&&kbdEl){ kbdEl.remove(); kbdEl=null; } }
new MutationObserver(()=>kbdHint(view==='quiz'&&!!store.sess&&!store.sess.done)).observe(app,{childList:true});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  const tg=e.target; if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.isContentEditable)) return;
  const k=e.key;
  if(!ov.hidden){
    if(k==='Escape'){ e.preventDefault(); const x=ov.querySelector('#fcX,#gdX'); if(x) x.click(); else closeOv(); return; }
    if(ov.classList.contains('fcv')){
      const pick=s=>{const b=ov.querySelector(s); if(b&&!b.disabled){e.preventDefault(); b.click(); return true;} return false;};
      if(k===' '||k==='Enter'){ if(pick('#fcFlip')||pick('#gdNext')) return; }
      if(k==='ArrowRight'){ if(pick('#fcOk')||pick('#gdNext')) return; }
      if(k==='ArrowLeft'){ if(pick('#fcNo')||pick('#gdPrev')) return; }
    }
    return;
  }
  if(view!=='quiz'||!store.sess||store.sess.done) return;
  const opts=[...document.querySelectorAll('#qc .opt')];
  if(/^[1-5]$/.test(k)){ const b=opts[+k-1]; if(b&&!b.disabled){ e.preventDefault(); b.click(); } return; }
  const nx=$('#next'), pv=$('#prev');
  if((k==='Enter'||k==='ArrowRight')&&nx&&!nx.disabled){ e.preventDefault(); nx.click(); return; }
  if(k==='ArrowLeft'&&pv&&!pv.disabled){ e.preventDefault(); pv.click(); return; }
  if(k==='s'||k==='S'){ const st=document.querySelector('#qc [data-star]'); if(st){ e.preventDefault(); st.click(); } return; }
  if(k==='Escape'){ e.preventDefault(); quitSheet(store.sess.mode==='mock'); }
});

/* ── v19: 매일 오전 9시 새 시험지 · 문제 검색 ── */
function dayKey9(){ return new Date().toISOString().slice(0,10); } /* 한국시간 오전 9시 = UTC 0시 */
function msToSwitch(){ const n=new Date(); const t=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()+1); return t-n.getTime(); }
function rng(seed){ let h=1779033703^seed.length; for(let i=0;i<seed.length;i++){h=Math.imul(h^seed.charCodeAt(i),3432918353);h=h<<13|h>>>19;} let a=h>>>0; return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; }
function seeded(arr,r){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function dailyPaper(k){
  refreshRelease();
  const key=dayKey9();
  if(!store.dp||store.dp.key!==key){
    const P=[[],[]];
    SUBJECTS.forEach(sub=>{
      const r=rng(key+'|'+sub.id); const qs=activeQuestions.filter(q=>sub.secs.includes(q.sec));
      const fresh=q=>store.ans[q.id]?(store.ans[q.id].ok?2:1):0; /* 안 푼 문제 → 틀린 문제 → 맞힌 문제 순으로 먼저 */
      const ord=list=>seeded(list,r).sort((a,b)=>fresh(a)-fresh(b));
      const hard=ord(qs.filter(isHard)), norm=ord(qs.filter(q=>!isHard(q)));
      const nh=Math.min(Math.ceil(sub.n*0.4),Math.floor(hard.length/2));
      for(let p=0;p<2;p++){ const pick=hard.slice(p*nh,(p+1)*nh).concat(norm.slice(p*(sub.n-nh),(p+1)*(sub.n-nh))); P[p].push(...seeded(pick,r).map(q=>q.id)); }
    });
    store.dp={key,p:P}; if(store.best){ delete store.best.p1; delete store.best.p2; } save();
  }
  return store.dp.p[k].slice();
}
function paperInfo(){ const ms=msToSwitch(), h=Math.floor(ms/3600000), m=Math.floor(ms%3600000/60000);
  return `<div class="pinfo anim"><span class="pi-ic">🗓️</span><div><b>제1회·제2회는 매일 오전 9시에 새 시험지로 바뀌어요</b><span>안 푼 문제부터 먼저 나와요 · 다음 교체까지 ${h}시간 ${m}분</span></div></div>`; }
/* 문제 검색 */
function searchBox(){ return `<div class="qsearch anim"><span class="qs-ic">⌕</span><input id="qsIn" type="search" placeholder="문제 검색 (예: 가불금, 고지의무, 제652조)" autocomplete="off" enterkeyhint="search"></div><div id="qsRes"></div>`; }
const SNORM=s=>String(s).toLowerCase().replace(/\s+/g,'');
function searchRun(v){
  const box=$('#qsRes'); if(!box) return; const w=SNORM(v);
  if(w.length<2){ box.innerHTML=''; return; }
  const hits=activeQuestions.filter(q=>SNORM(q.q+' '+q.opts.join(' ')+' '+q.exp+' '+(q.ref||'')+' '+(q.tags||[]).join(' ')).includes(w));
  box.innerHTML=hits.length?`<div class="label">검색 결과<small>${hits.length}문제</small></div><div class="list">`+hits.slice(0,30).map(q=>`<button class="row" data-qs="${q.id}"><span class="tx"><span class="meta">${esc(subjOfSec(q.sec).name)}${isHard(q)?' · 고난도':''}${store.ans[q.id]?(store.ans[q.id].ok?' · 맞힘':' · 틀림'):''}</span><span class="nm qs-q">${esc(q.q)}</span></span>${ico('chev','chev')}</button>`).join('')+`</div><button class="cta" id="qsAll" style="margin-top:12px">검색된 ${hits.length}문제 풀기</button>`:`<div class="empty">"${esc(v)}" 관련 문제가 없어요.</div>`;
  box.querySelectorAll('[data-qs]').forEach(b=>b.onclick=()=>start([b.dataset.qs],'검색 문제','practice',{mix:true}));
  const all=$('#qsAll'); if(all) all.onclick=()=>start(shuffle(hits.map(q=>q.id)),`검색: ${v}`,'practice',{mix:true});
}
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='qsIn') searchRun(e.target.value.trim()); });

/* v19: 결과 화면 틀린 문제만 보기 */
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-rf]"); if(!b) return; const l=document.getElementById("rlist"); if(!l) return; l.classList.toggle("wonly",b.dataset.rf==="wrong"); b.parentNode.querySelectorAll("[data-rf]").forEach(x=>x.setAttribute("aria-pressed",x===b)); });

/* ── v21: PC 대시보드 레이아웃 ── */
var DSK=matchMedia('(min-width:1200px)');
var _render0=render;
function dskKey(el){
  const c=el.classList, q=s=>el.querySelector(s);
  if(el.matches('header.top-h')) return 'head';
  const b=el.matches('.dblk')?el:null; const f=b?b.querySelector(':scope > :not(.label)'):el;
  if(!f) return 'x';
  const m=(sel,k)=>f.matches(sel)?k:null;
  return m('.hero','hero')||m('.plan','plan')||m('.dq','dq')||m('.fresh','fresh')||m('.hotc','hot')||m('.daily','daily')||m('.hscroll','quick')||m('.qsearch','search')||m('.pinfo','pinfo')||m('.papers','papers')||m('.chartcard','chart')||m('.predbox','pred')||m('.bars','bars')||m('.heat','heat')||m('.badges','badges')||m('.week','week')||m('.seg','goal')||m('.stat3','stat')||m('.foot','foot')||(f.matches('.list')?((b&&b.querySelector('.label')?.innerText||'').includes('취약')?'weak':(b&&b.querySelector('.label')?.innerText||'').includes('모의고사')?'mock':'list'):'x');
}
function dskLayout(){
  const v=document.body.dataset.view;
  app.classList.remove('dsk');
  if(!DSK.matches||!['home','study','exam','report'].includes(v)) return;
  const kids=[...app.children].filter(e=>!e.matches('.aurora'));
  let cur=null, prevLabel=false; const out=[];
  kids.forEach(e=>{
    if(e.matches('header.top-h')){ out.push(e); cur=null; prevLabel=false; return; }
    if(e.matches('.label')){ cur=document.createElement('div'); cur.className='dblk'; cur.appendChild(e); out.push(cur); prevLabel=true; return; }
    if(prevLabel&&cur){ cur.appendChild(e); prevLabel=false; return; }
    if(cur&&(e.matches('.list')||(e.matches('div')&&!e.className&&!e.children.length))){ cur.appendChild(e); return; }
    cur=document.createElement('div'); cur.className='dblk'; cur.appendChild(e); out.push(cur); prevLabel=false;
  });
  out.forEach(e=>{ app.appendChild(e); e.dataset.k=dskKey(e); });
  app.classList.add('dsk');
}
render=function(){
  const r=_render0.apply(this,arguments);
  try{
    const s=store.sess, v=(s&&s.done)?'result':document.getElementById('qc')?'quiz':view||'home';
    document.body.dataset.view=v; dskLayout();
  }catch(e){}
  return r;
};
try{ DSK.addEventListener('change',()=>render()); }catch(e){}
try{ const s0=store.sess; document.body.dataset.view=(s0&&s0.done)?'result':document.getElementById('qc')?'quiz':view||'home'; dskLayout(); }catch(e){}

/* ── v22: PC 전용 기능 — 문제은행 · 실전 시험지(OMR) · 인쇄 ── */
IC.bank='<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>';
var bankF={sub:'',st:'',lv:'',q:'',sel:null,show:false};
var CIR='①②③④⑤';
function bankRows(){
  const t=(bankF.q||'').trim().toLowerCase();
  return activeQuestions.filter(q=>{
    const a=store.ans[q.id];
    if(bankF.sub&&subjOfSec(q.sec).id!==bankF.sub) return false;
    if(bankF.lv==='hard'&&!isHard(q)) return false;
    if(bankF.st==='new'&&a) return false;
    if(bankF.st==='wrong'&&!(a&&!a.ok)) return false;
    if(bankF.st==='right'&&!(a&&a.ok)) return false;
    if(bankF.st==='star'&&!isStar(q.id)) return false;
    if(t){ const hay=[q.q,q.case||'',(q.box||[]).join(' '),q.opts.join(' '),q.exp,q.ref||'',(q.tags||[]).join(' ')].join(' ').toLowerCase(); if(!hay.includes(t)) return false; }
    return true;
  });
}
function bankTable(rows){
  if(!rows.length) return `<div class="bk-empty">조건에 맞는 문제가 없어요</div>`;
  return `<table class="bk-t"><thead><tr><th class="c-no">#</th><th class="c-sub">과목</th><th>문제</th><th class="c-lv">난이도</th><th class="c-me">내 기록</th><th class="c-st">★</th></tr></thead><tbody>`+
    rows.map((q,k)=>{const a=store.ans[q.id];return `<tr data-id="${q.id}" class="${bankF.sel===q.id?'on':''}"><td class="c-no">${k+1}</td><td class="c-sub"><span class="bk-sub s-${subjOfSec(q.sec).id}">${esc(sname(subjOfSec(q.sec).name))}</span></td><td class="c-q">${esc(q.q)}${q.case?'<em>사례</em>':''}</td><td class="c-lv">${isHard(q)?'<span class="bk-hd">고난도</span>':'<span class="bk-nm">기본</span>'}</td><td class="c-me">${a?(a.ok?'<span class="mk o">○</span>':'<span class="mk x">×</span>'):'<span class="mk n">–</span>'}</td><td class="c-st">${isStar(q.id)?'<b class="bk-star">★</b>':''}</td></tr>`;}).join('')+`</tbody></table>`;
}
function bankDetail(){
  const q=bankF.sel&&byId[bankF.sel];
  if(!q) return `<div class="bk-ph"><b>문제를 고르세요</b><span>표에서 문제를 누르면 여기에 문제와 해설이 나와요<br><kbd>↑</kbd><kbd>↓</kbd> 이동 · <kbd>Space</kbd> 정답 보기</span></div>`;
  const a=store.ans[q.id];
  return `<div class="bk-dt"><div class="qcard">${card(q,{pick:bankF.show&&a?a.pick:null,reveal:bankF.show,locked:true})}</div><div class="bk-act"><button class="cta ghost" id="bkShow">${bankF.show?'해설 접기':'정답·해설 보기'}</button><button class="cta" id="bkSolve">이 문제 풀기</button></div></div>`;
}
function bankView(){
  showTabs('bank');
  const rows=bankRows();
  const chip=(k,v,l)=>`<button class="chip" data-f="${k}" data-v="${v}" aria-pressed="${bankF[k]===v}">${l}</button>`;
  let h=`<header class="top-h"><div><span class="eyebrow">PC 전용</span><h1 class="title">문제은행</h1></div><span class="hr"><button class="cta ghost sm" id="bkPrint">인쇄·PDF</button></span></header>`;
  h+=`<div class="bk"><div class="bk-l"><div class="bk-bar"><div class="qsearch"><span>⌕</span><input id="bkQ" type="search" placeholder="문제·보기·해설·조문 검색" value="${esc(bankF.q)}" autocomplete="off"></div>
    <div class="bk-f">${chip('sub','','전체')}${SUBJECTS.map(s=>chip('sub',s.id,esc(sname(s.name)))).join('')}<i></i>${chip('st','','모든 기록')}${chip('st','new','안 푼')}${chip('st','wrong','틀린')}${chip('st','right','맞힌')}${chip('st','star','별표')}<i></i>${chip('lv','','모든 난이도')}${chip('lv','hard','고난도')}</div></div>
    <div class="bk-cnt"><b id="bkN">${rows.length}</b>문제<button class="cta sm" id="bkRun" ${rows.length?'':'disabled'}>검색된 문제 풀기</button></div>
    <div class="bk-tw" id="bkT">${bankTable(rows)}</div></div>
    <aside class="bk-r" id="bkD">${bankDetail()}</aside></div>`;
  app.innerHTML=h;
  app.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{bankF[b.dataset.f]=b.dataset.v;bankView();});
  const inp=$('#bkQ'); inp.oninput=()=>{bankF.q=inp.value;const r=bankRows();$('#bkT').innerHTML=bankTable(r);$('#bkN').textContent=r.length;$('#bkRun').disabled=!r.length;bindBankRows();};
  $('#bkRun').onclick=()=>{const ids=bankRows().map(q=>q.id);start(ids,'문제은행 선택','practice',{mix:true});};
  $('#bkPrint').onclick=()=>printQs(bankRows(),'문제은행'+(bankF.q?` · "${bankF.q}"`:''));
  bindBankRows(); bindBankDetail();
}
function bindBankRows(){ app.querySelectorAll('.bk-t tr[data-id]').forEach(tr=>tr.onclick=()=>bankPick(tr.dataset.id)); }
function bankPick(id){ bankF.sel=id; bankF.show=false; app.querySelectorAll('.bk-t tr').forEach(t=>t.classList.toggle('on',t.dataset.id===id)); $('#bkD').innerHTML=bankDetail(); bindBankDetail(); const tr=app.querySelector(`.bk-t tr[data-id="${id}"]`); if(tr) tr.scrollIntoView({block:'nearest'}); }
function bindBankDetail(){ const s=$('#bkShow'); if(s) s.onclick=()=>{bankF.show=!bankF.show;$('#bkD').innerHTML=bankDetail();bindBankDetail();}; const v=$('#bkSolve'); if(v) v.onclick=()=>start([bankF.sel],'문제은행','practice',{}); bindStars($('#bkD')); }
document.addEventListener('keydown',e=>{
  if(view!=='bank'||!DSK.matches||(store.sess&&!store.sess.done&&document.getElementById('qc'))) return;
  if(e.target&&/input|textarea/i.test(e.target.tagName)) return;
  const rows=[...app.querySelectorAll('.bk-t tr[data-id]')].map(t=>t.dataset.id); if(!rows.length) return;
  const i=rows.indexOf(bankF.sel);
  if(e.key==='ArrowDown'){ e.preventDefault(); bankPick(rows[Math.min(rows.length-1,i+1)]); }
  else if(e.key==='ArrowUp'){ e.preventDefault(); bankPick(rows[Math.max(0,i-1)]); }
  else if(e.key===' '&&bankF.sel){ e.preventDefault(); bankF.show=!bankF.show; $('#bkD').innerHTML=bankDetail(); bindBankDetail(); }
});

/* 인쇄·PDF */
function printQs(list,title){
  if(!list.length){ toast('인쇄할 문제가 없어요'); return; }
  let el=document.getElementById('printArea'); if(!el){ el=document.createElement('div'); el.id='printArea'; document.body.appendChild(el); }
  const d=new Date(); const ds=`${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}.`;
  el.innerHTML=`<div class="pa-h"><b>${esc(title)}</b><span>2급 승진자격시험 예상 기출문제 · ${list.length}문제 · ${ds}</span></div>`+list.map((q,k)=>{const a=store.ans[q.id];
    return `<section class="pa-q"><div class="pa-m">${k+1}. <span>${esc(sname(subjOfSec(q.sec).name))}${isHard(q)?' · 고난도':''}${a?(a.ok?' · 맞힘':' · 틀림 (내 답 '+CIR[a.pick]+')'):''}</span></div><p class="pa-t">${esc(q.q)}</p>${q.case?`<div class="pa-c">${esc(q.case)}</div>`:''}${q.box?`<div class="pa-b">${q.box.map(b=>`<p>${esc(b)}</p>`).join('')}</div>`:''}<ol class="pa-o">${q.opts.map((o,i)=>`<li class="${i===q.ans?'a':''}"><b>${CIR[i]}</b> ${esc(o)}</li>`).join('')}</ol><div class="pa-e"><b>정답 ${CIR[q.ans]}</b> ${esc(q.exp)}${q.why?`<ul>${q.why.map((w,i)=>`<li>${CIR[i]} ${esc(w)}</li>`).join('')}</ul>`:''}<small>근거 · ${esc(q.ref||'')}</small></div></section>`;}).join('');
  document.body.classList.add('printing');
  const done=()=>{ document.body.classList.remove('printing'); window.removeEventListener('afterprint',done); };
  window.addEventListener('afterprint',done); setTimeout(()=>window.print(),60); setTimeout(done,60000);
}

/* 실전 시험지(OMR) */
var _quiz0=quiz;
function paperQuiz(){
  const s=store.sess, n=s.ids.length; hideTabs(); dock.hidden=true;
  const filled=()=>s.picks.filter(p=>p!=null).length;
  let h=`<div class="xp"><div class="xp-paper"><div class="xp-head"><div><span class="eyebrow">실전 시험지</span><h1>${esc(s.title)}</h1><p>${n}문항 · ${EXAM.min}분 · 문항당 2점 · 보기를 누르거나 오른쪽 답안지에 표기해요</p></div></div>`;
  let lastSub='';
  s.ids.forEach((id,i)=>{ const q=byId[id], sub=subjOfSec(q.sec); if(sub.id!==lastSub){ lastSub=sub.id; h+=`<div class="xp-sec">${esc(sub.name)}</div>`; } h+=`<article class="qcard xq" id="xq${i}" data-i="${i}">${card(q,{pick:s.picks[i],perm:s.perm[i]},i+1)}</article>`; });
  h+=`<div class="xp-end">마지막 문항이에요 · 답안지를 확인하고 제출하세요</div></div>`;
  h+=`<aside class="xp-side"><div class="xp-timer"><span>남은 시간</span><b id="cnt">${fmtLeft()}</b><div class="xp-prog"><i id="xpBar" style="width:${filled()/n*100}%"></i></div><small id="xpFill">${filled()} / ${n} 표기</small><button class="xp-cp" id="xpCp">중간 점수 보기</button></div><div class="xp-omr">`;
  lastSub='';
  s.ids.forEach((id,i)=>{ const q=byId[id], sub=subjOfSec(q.sec); if(sub.id!==lastSub){ lastSub=sub.id; h+=`<div class="omr-h">${esc(sname(sub.name))}</div>`; } const pk=s.picks[i]; h+=`<div class="omr-r" data-r="${i}"><button class="omr-n" data-go="${i}">${i+1}</button>${s.perm[i].map((oi,pos)=>`<button class="bub ${pk===oi?'on':''}" data-b="${i}:${oi}" aria-label="${i+1}번 ${pos+1}">${pos+1}</button>`).join('')}</div>`; });
  h+=`</div><div class="xp-act"><button class="cta ghost" id="xpQuit">나가기</button><button class="cta" id="xpSub">제출하기</button></div></aside></div>`;
  app.innerHTML=h; bindStars(app);
  const mark=(i,oi)=>{ s.picks[i]=oi; s._warn=0; save();
    const art=$('#xq'+i); if(art) art.querySelectorAll('.opt').forEach(b=>b.classList.toggle('sel',+b.dataset.pick===oi));
    const row=app.querySelector(`.omr-r[data-r="${i}"]`); if(row) row.querySelectorAll('.bub').forEach(b=>b.classList.toggle('on',+b.dataset.b.split(':')[1]===oi));
    $('#xpFill').textContent=`${filled()} / ${n} 표기`; $('#xpBar').style.width=filled()/n*100+'%'; $('#xpSub').textContent='제출하기';
    if(!store.cpOff){ const f=filled(), lab={[Math.round(n/4)]:'1/4',[Math.round(n/2)]:'절반',[Math.round(n*3/4)]:'3/4'}[f]; s.cp=s.cp||{}; if(lab&&!s.cp['f'+f]){ s.cp['f'+f]=1; save(); setTimeout(()=>cpSheet(lab),250); } } };
  app.querySelectorAll('.xq .opt').forEach(b=>b.onclick=()=>{ const i=+b.closest('.xq').dataset.i; mark(i,+b.dataset.pick); });
  app.querySelectorAll('.bub').forEach(b=>b.onclick=()=>{ const [i,oi]=b.dataset.b.split(':').map(Number); mark(i,oi); const art=$('#xq'+i); if(art) art.scrollIntoView({block:'center',behavior:'smooth'}); });
  app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{ const art=$('#xq'+b.dataset.go); if(art) art.scrollIntoView({block:'start',behavior:'smooth'}); });
  $('#xpQuit').onclick=()=>quitSheet(true); $('#xpCp').onclick=()=>cpSheet(null);
  $('#xpSub').onclick=()=>{ const blank=n-filled(); if(blank&&!s._warn){ s._warn=1; $('#xpSub').textContent=`빈 답 ${blank}개 · 그래도 제출`; const k=s.picks.findIndex(p=>p==null); const art=$('#xq'+k); if(art) art.scrollIntoView({block:'center',behavior:'smooth'}); return; } finish(); };
  const io=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){ const i=+en.target.dataset.i; s.i=i; app.querySelectorAll('.omr-r').forEach(r=>r.classList.toggle('cur',+r.dataset.r===i)); } }),{rootMargin:'-45% 0px -50% 0px'});
  app.querySelectorAll('.xq').forEach(a=>io.observe(a));
  clearInterval(tick); tick=setInterval(()=>{ const c=$('#cnt'); if(!store.sess||store.sess.done){clearInterval(tick);return;} if(s.end-Date.now()<=0){finish();return;} if(c){c.textContent=fmtLeft(); c.classList.toggle('low',s.end-Date.now()<600000);} const left=s.end-Date.now(); if(left<600000&&!s._w10){s._w10=1;save();toast('⏰ 10분 남았어요. 빈 답부터 채우세요');} if(left<60000&&!s._w1){s._w1=1;save();toast('⏰ 1분 남았어요!');} },1000);
  if(s.i){ const art=$('#xq'+s.i); if(art) setTimeout(()=>art.scrollIntoView({block:'start'}),30); }
}
quiz=function(){ const s=store.sess; if(s&&s.mode==='mock'&&!s.done&&DSK.matches){ document.body.dataset.view='paper'; return paperQuiz(); } return _quiz0.apply(this,arguments); };

/* 메뉴·화면 연결 */
var _showTabs0=showTabs;
showTabs=function(cur){ _showTabs0(cur); if(!DSK.matches) return; const t=tabbar.querySelector('.tabs'); if(!t) return; const b=document.createElement('button'); b.dataset.tab='bank'; b.setAttribute('aria-current',cur==='bank'); b.innerHTML=`${ico('bank')}<span>문제은행</span><em class="pc-only">PC</em>`; b.onclick=()=>{ if(view!=='bank') go('bank'); }; const ref=t.querySelector('[data-tab="exam"]'); t.insertBefore(b,ref); };
document.addEventListener('keydown',e=>{ if(document.body.dataset.view!=='paper'||!ov.hidden) return; const tg=e.target; if(tg&&/input|textarea/i.test(tg.tagName)) return; if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); quitSheet(true); return; } if(/^[1-5]$|^Enter$|^Arrow(Left|Right)$|^[sS]$/.test(e.key)) e.stopImmediatePropagation(); },true);
var _render1=render;
render=function(){
  const s=store.sess;
  if(view==='bank'&&!(s&&s.done)&&!(s&&!s.done&&s.mode==='mock')){ if(DSK.matches){ app.ontouchstart=app.ontouchend=null; document.body.dataset.view='bank'; app.classList.remove('dsk'); return bankView(); } view='home'; }
  const r=_render1.apply(this,arguments);
  if(s&&s.mode==='mock'&&!s.done&&DSK.matches) document.body.dataset.view='paper';
  return r;
};
var _note0=note;
note=function(){ const r=_note0.apply(this,arguments); if(DSK.matches){ const sub=app.querySelector('.sub'); if(sub){ const b=document.createElement('button'); b.className='cta ghost sm pc-print'; b.textContent='지금 목록 인쇄·PDF'; b.onclick=()=>{ const ids=[...app.querySelectorAll('.rlist [data-star]')].map(x=>x.dataset.star); printQs(ids.map(id=>byId[id]).filter(Boolean),noteTab==='wrong'?'오답 노트':'별표 노트'); }; sub.after(b); } } return r; };
try{ const s1=store.sess; if(DSK.matches&&(!tabbar.hidden||(s1&&s1.mode==='mock'&&!s1.done))) render(); }catch(e){}

/* v15: 스플래시 D-Day */
(function(){ const sd=document.getElementById("spDd"); if(sd) sd.textContent="시험까지 "+dday()+" · 12. 18.(금) 11:00"; })();

// 화면을 켜 둔 경우와 백그라운드 복귀 모두 공개 날짜를 확인한다.
/* ── 교재(e북): 목차·이어읽기·검색·북마크·형광펜·가리개(암기)·듣기·확인 문제 ── */
const BK=(typeof BOOK!=='undefined'?BOOK:[]).filter(b=>!SCOPE||SUBJECTS.some(s=>s.id===b.sub)); // 범위 밖 과목 교재는 뺀다
const BKALL=BK.flatMap(b=>b.ch.map((c,i)=>Object.assign({},c,{bsub:b.sub,bname:b.name,bic:b.ic,bno:i+1})));
const BKMAP=Object.fromEntries(BKALL.map(c=>[c.id,c]));
IC.book='<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>';
IC.list='<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>';
IC.bmk='<path d="M6 3h12v18l-6-4.5L6 21z"/>';
IC.eye='<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
IC.sound='<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>';
IC.search='<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>';
IC.pen='<path d="m4 20 4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>';
if(!TABS.some(t=>t[0]==='book')) TABS.splice(1,0,['book','교재','book']);
const bkSt=()=>{ const s=store.bk||(store.bk={}); s.read=s.read||{}; s.bm=s.bm||{}; s.hl=s.hl||{}; s.qz=s.qz||{}; if(s.fs==null) s.fs=0; return s; };
const bkPlain=s=>String(s).replace(/^[a-z]:/,'');
const bkText=c=>[c.t,c.s].concat(c.b.map(x=>x[0]==='t'?x.slice(2).replace(/[|\n]/g,' '):x[0]==='n'?x.slice(2).replace(/[=;]/g,' '):bkPlain(x))).join(' ');
const bkMin=c=>Math.max(1,Math.round(bkText(c).length/450));
function bkRel(c){ const secs=(c.sec||'').split(''); const hay=q=>q.q+' '+(q.case||'')+' '+q.opts.join(' ')+' '+(q.ref||'')+' '+(q.tags||[]).join(' ');
  return activeQuestions.filter(q=>secs.includes(q.sec)&&c.m&&c.m.test(hay(q))).map(q=>q.id); }
function bkInline(s){ return esc(s).replace(/(^|\s)(\d{3})(의\d)?:\s?/g,(m,a,n,u)=>a+'<span class="bk-law">제'+n+'조'+(u||'')+'</span> ').replace(/(\d[\d,.]*(?:\s?[~∼]\s?\d[\d,.]*)?\s?(?:%p|%|만\s?원|억\s?원|천만\s?원|억|원|개월|주|일|년|월|급|km|세|점|배|회|시간|명|리터))/g,'<b class="bk-num" tabindex="0">$1</b>'); }
/* 본문: 같은 종류 블록을 한 카드로 묶고, 중간중간 깜짝 퀴즈(빈칸 입력·O/X)를 넣는다 */
const BKGRP={k:['bk-key','💡 핵심 포인트'],w:['bk-warn','⚠️ 시험 함정'],j:['bk-case','⚖️ 판례로 보기'],x:['bk-ex','📝 예시']};
function bkHash(s){ let h=0; for(const ch of s) h=(h*31+ch.charCodeAt(0))|0; return Math.abs(h); }
function bkQuizzes(c,rel){ const out=[], seed=bkHash(c.id+dayKey9());
  const chips=c.b.filter(x=>x[0]==='n').flatMap(x=>x.slice(2).split(';').map(p=>p.split('='))).filter(([a,b])=>a&&b&&/\d/.test(b));
  const TOK=/(?<![\d가-힣.,~∼])\d[\d,.]*\s?(?:억\s?\d[\d,.]*\s?천?만\s?원|%p|%|만\s?원|억\s?원|천만\s?원|억|원|개월|주|일|년|월|급|km|세|점|배|회|시간|명|리터)(?![\d가-힣~∼])/g, nz=t=>t.replace(/\s/g,'');
  const imp=new Set(chips.flatMap(([,b])=>b.match(TOK)||[]).map(nz));
  const lim=Math.max(1,Math.round(c.b.length*.4)), cands=[], ART=/^\d{3}(?:의\d)?:\s?/;
  const sents=txt=>{ const o=[]; String(txt).split(/(?<=[가-힣)]\.)\s+/).forEach(x=>{ x=x.replace(ART,'').trim(); if(!x) return; if(o.length&&(/^(단|다만|대신|그|이|또)[,\s]/.test(x)||x.length<16)) o[o.length-1]+=' '+x; else o.push(x); }); return o; };
  const add=(sen,t,w,ans,hint)=>{ if(sen.length<14||sen.length>130||sen.split(t).length!==2) return; const [pre,post]=sen.split(t); if((pre+post).replace(/[\s.,()"·:]/g,'').length<14) return; cands.push({pre,post,a:ans||t.trim(),w,hint}); };
  const scan=(txt,early)=>sents(txt).forEach(sen=>{ if(/틀림|틀린 보기/.test(sen)) return;
    (sen.match(TOK)||[]).filter(t=>!/^1\s?(일|회|명|점|배|주)$/.test(t.trim())&&!(/월$/.test(t.trim())&&/\d+월 \d+일/.test(sen))).forEach(t=>add(sen,t,(imp.has(nz(t))?2:1)+(early?2:0)));
    if(!/틀림|틀린|→|아니라/.test(sen)) for(const m of sen.matchAll(/"([^" ,]{2,10})"/g)) add(sen,m[0],1+(early?2:0),m[1]);
    for(const m of sen.matchAll(/([가-힣]{2,8})(\([a-zA-Z][a-zA-Z .-]*\))/g)) add(sen,m[1],1+(early?2:0),m[1],m[2].slice(1,-1)); });
  scan(c.s,false); c.b.forEach((x,i)=>{ if('pkwjxe'.includes(x[0])) scan(x.slice(2),i<lim); });
  if(!cands.length) c.b.filter(x=>x[0]==='t').forEach(x=>x.slice(2).split('\n').slice(1).forEach(r=>{ const cs=r.split('|'), term=cs[0].replace(/\(.*?\)/g,'').trim(), d=cs.slice(1).filter(x=>x&&x.trim().length>2).join(' · ');
    if(term&&/^[가-힣·\s]{2,10}$/.test(term)&&d.length>=6&&d.length<=70&&!d.includes(term)) cands.push({pre:d+'  →  ',post:'',a:term,w:0,hint:(cs[0].match(/\((.*?)\)/)||[])[1]||''}); }));
  if(cands.length){ const top=Math.max(...cands.map(z=>z.w)), best=cands.filter(z=>z.w===top), z=best[seed%best.length], sen=z.pre+z.a+z.post, ov=a=>a.split(/[\s·]+/).filter(w=>w.length>=2&&sen.includes(w)).length,
      ch=chips.filter(([a,b])=>(b.match(TOK)||[]).some(t=>nz(t)===nz(z.a))&&ov(a)).sort((x,y)=>ov(y[0])-ov(x[0])||(nz((y[1].match(TOK)||[''])[0])===nz(z.a))-(nz((x[1].match(TOK)||[''])[0])===nz(z.a)))[0], hz=/^\d+$/.test(z.hint||'')?'':z.hint||'';
    out.push({k:'f',pre:z.pre,post:z.post,a:z.a,hint:ch&&!sen.includes(ch[0].trim())?ch[0].trim():hz,full:ch?ch[0].trim()+' = '+ch[1].trim():''}); }
  else if(chips.length){ const [a,b]=chips[seed%chips.length]; out.push({k:'f',pre:c.t+' — '+a.trim()+'은(는) ',post:'',a:b.trim(),hint:'',full:''}); }
  const STM=/(옳은|옳지\s?않은|틀린|맞는|바른|바르지|잘못된)\s*(것|설명|내용)/, pairs=[];
  rel.map(i=>byId[i]).forEach(q=>{ if(!q||q.case||!q.why||q.why.length!==q.opts.length||!STM.test(q.q)||/해당|속하|아닌 것은|순서|모두 고른|몇 개|연결|사례/.test(q.q)) return;
    q.opts.forEach((o,j)=>{ o=String(o).trim(); if(o.length<16||!/다\.?$/.test(o)||/[①-⑳]|ㄱ\.|가\./.test(o)) return; const w=String(q.why[j]).trim(); if(!/^[○×]/.test(w)) return;
      const sc=c.m&&c.m.test(o)?2:(c.m&&c.m.test(q.q)?1:0); if(sc) pairs.push({q,j,o,w,sc,x:w.startsWith('×')}); }); });
  if(pairs.length){ const top=Math.max(...pairs.map(z=>z.sc)); let P=pairs.filter(z=>z.sc===top); const wantX=!!((seed>>2)&1), P2=P.filter(z=>z.x===wantX); if(P2.length) P=P2;
    const z=P[(seed>>5)%P.length]; let e=z.w.replace(/^[○×]\s*/,''); if(/^(공제)?(약관|자배법|상법|시행령|민법|대법|판례)/.test(e)&&e.length<30) e='근거: '+e; if(!e) e=String(z.q.exp||'');
    let ctx=String(z.q.q).replace(/^(다음\s?중\s?)/,'').replace(/\s*(?:으로|로)?\s*(?:가장\s*)?(?:옳은|옳지\s?않은|틀린|맞는|바른|바르지\s?않은|잘못된)\s*(?:것|설명|내용)(?:은|을)?.*$/,'').trim(); if(/^다음|^$/.test(ctx)||ctx.length>70) ctx='';
    out.push({k:'o',q:z.o,a:!z.x,e,src:z.q.id,ctx}); }
  return out.reverse(); }
function bkQuizHTML(z,n,done){ const tag=z.k==='f'?'✍️ 빈칸 채우기':'⭕ O/X 깜짝 퀴즈';
  if(z.k==='f') return `<section class="bk-pop" data-pq="${n}"><div class="bk-pop-h"><b>${tag}</b><small>직접 써 보면 더 오래 남아요</small></div><p class="bk-pop-s bk-pop-fs">${esc(z.pre)}<span class="bk-blank">?</span>${esc(z.post)}</p>${z.hint?`<p class="bk-pop-hint">힌트 · ${esc(z.hint)}</p>`:''}<form class="bk-fi" onsubmit="return false"><input autocomplete="off" enterkeyhint="done" placeholder="빈칸에 들어갈 말 (예: 30일)"><button>확인</button></form><button class="bk-skip" type="button">모르겠어요 · 정답 보기</button><div class="bk-pop-r"></div></section>`;
  return `<section class="bk-pop" data-pq="${n}"><div class="bk-pop-h"><b>${tag}</b><small>맞으면 O, 틀리면 X</small></div>${z.ctx?`<p class="bk-pop-ctx">${esc(z.ctx)}</p>`:''}<p class="bk-pop-s">${esc(z.q)}</p><div class="bk-ox"><button data-ox="1">O</button><button data-ox="0">X</button></div><div class="bk-pop-r"></div></section>`; }
function bkBody(c,hl,rel,st){ const qs=bkQuizzes(c,rel), B=c.b, n=B.length;
  const slots=qs.length===2?[Math.max(1,Math.round(n*.4)),Math.max(2,Math.round(n*.8))]:qs.length?[Math.max(1,Math.round(n*.55))]:[];
  slots.forEach((v,q)=>{ while(v>1&&B[v-1]&&B[v-1][0]==='h') v--; slots[q]=v; });
  let h='', depth=0, i=0, qi=0;
  const putQuiz=()=>{ const z=qs[qi], key=c.id+':'+qi, done=st.pq&&st.pq[key]; h+=bkQuizHTML(z,qi,done); h+=`<div class="bk-rest ${done?'':'locked'}" data-rest="${qi}">`; depth++; qi++; };
  while(i<n){ if(qi<slots.length&&i>=slots[qi]) putQuiz();
    const k=B[i][0];
    if(BKGRP[k]){ let j=i; const items=[]; while(j<n&&B[j][0]===k&&!(qi<slots.length&&j>=slots[qi]&&j>i)){ items.push(j); j++; }
      const [cls,lab]=BKGRP[k];
      h+=items.length>1?`<div class="${cls} bk-grp rv"><i>${lab}</i><ul>${items.map(x=>`<li class="bk-b${hl.includes(x)?' hl':''}" data-bi="${x}">${bkInline(B[x].slice(2))}</li>`).join('')}</ul></div>`
        :`<div class="${cls} bk-b rv${hl.includes(i)?' hl':''}" data-bi="${i}"><i>${lab}</i><p>${bkInline(B[i].slice(2))}</p></div>`;
      i=j; continue; }
    h+=bkBlock(B[i],i,hl).replace(/class="(bk-[a-z0-9]+)/,'class="$1 rv'); i++; }
  while(qi<qs.length) putQuiz();
  const chips=B.filter(x=>x[0]==='n').flatMap(x=>x.slice(2).split(';'));
  h+=`<div class="bk-recap rv"><i>📌 한눈에 복습</i><p>${bkInline(c.s)}</p>${chips.length?`<div class="bk-rchips">${chips.map(p=>{const [a,b]=p.split('=');return `<span>${esc(a)} <b class="bk-num">${esc(b||'')}</b></span>`;}).join('')}</div>`:''}</div>`;
  h+='</div>'.repeat(depth);
  return {html:`<div class="bk-body">${h}</div>`,qs}; }
function bkGrade(input,ans){ const N=s=>String(s).replace(/\s|,|이내|까지|이상|부터|정도/g,'').toLowerCase();
  const ui=N(input), ai=N(ans); if(!ui) return false; if(ui===ai||ai.includes(ui)&&ui.length>=Math.max(2,ai.length*.6)) return true;
  const num=s=>(s.match(/\d+(?:\.\d+)?/g)||[]); const an=num(ai), un=num(ui); if(!an.length||!un.length) return false;
  if(!un.includes(an[0])) return false;
  const unit=s=>{ const m=s.match(/\d(?:\.\d+)?([가-힣%]+)/); return m?m[1].replace(/^(만원|억원|천만원)$/,'원'):''; }; const uu=unit(ui), au=unit(ai);
  return !uu||!au||au.startsWith(uu)||uu.startsWith(au); }
function bkBindPops(id,qs,st){ st.pq=st.pq||{};
  const unlock=n=>{ const r=app.querySelector(`.bk-rest[data-rest="${n}"]`); if(r){ r.classList.remove('locked'); r.classList.add('opened'); } };
  app.querySelectorAll('.bk-pop').forEach(sec=>{ const n=+sec.dataset.pq, z=qs[n], key=id+':'+n, res=sec.querySelector('.bk-pop-r');
    const show=(ok,given)=>{ sec.classList.add(ok?'ok':'no','done');
      if(z.k==='f'){ const bl=sec.querySelector('.bk-blank'); bl.textContent=z.a; bl.classList.add('on'); const f=sec.querySelector('.bk-fi'); if(f) f.remove(); const sk=sec.querySelector('.bk-skip'); if(sk) sk.remove();
        const hn=sec.querySelector('.bk-pop-hint'); if(hn) hn.remove();
        res.innerHTML=`<b>${ok?'정답! 👏':given==null?'정답을 확인해요':'아쉬워요'}</b>${given&&!ok?`<span>내 답: ${esc(given)}</span>`:''}${z.full?`<span>${hl(z.full)}</span>`:''}`; }
      else { sec.querySelectorAll('[data-ox]').forEach(b=>{ b.disabled=true; b.classList.toggle('ans',(b.dataset.ox==='1')===z.a); });
        res.innerHTML=`<b>${ok?'정답! 👏':'아쉬워요'} · ${z.a?'O(맞는 말)':'X(틀린 말)'}</b><span>${hl(z.e)}</span>`; }
      unlock(n); };
    if(st.pq[key]) { show(st.pq[key].ok,st.pq[key].g); return; }
    const fin=(ok,g)=>{ st.pq[key]={ok,g:g==null?null:g,t:Date.now()}; save(); buzz(ok?[10]:[20,40,20]); show(ok,g);
      const r=app.querySelector(`.bk-rest[data-rest="${n}"]`); if(r) setTimeout(()=>{ const nx=r.firstElementChild; if(nx&&!RM) nx.scrollIntoView({behavior:'smooth',block:'center'}); },650); };
    if(z.k==='f'){ const f=sec.querySelector('.bk-fi'), inp=f.querySelector('input');
      f.onsubmit=e=>{ e.preventDefault(); const v=inp.value.trim(); if(!v){ inp.focus(); return false; } fin(bkGrade(v,z.a),v); return false; };
      sec.querySelector('.bk-skip').onclick=()=>fin(false,null); }
    else sec.querySelectorAll('[data-ox]').forEach(b=>b.onclick=()=>fin((b.dataset.ox==='1')===z.a,b.dataset.ox==='1'?'O':'X')); });
  app.querySelectorAll('.bk-rest.locked').forEach(r=>{ const n=r.dataset.rest; r.insertAdjacentHTML('afterbegin',`<button class="bk-unlock" type="button">퀴즈 건너뛰고 계속 읽기</button>`); r.querySelector('.bk-unlock').onclick=()=>{ r.classList.remove('locked'); r.classList.add('opened'); }; });
  if(!RM&&'IntersectionObserver' in window){ const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }),{rootMargin:'0px 0px -8% 0px'}); app.querySelectorAll('.rv').forEach(el=>io.observe(el)); }
  else app.querySelectorAll('.rv').forEach(el=>el.classList.add('in'));
}
function bkBlock(raw,i,hl){
  const k=raw.slice(0,1), x=raw.slice(2), on=hl.includes(i)?' hl':'', at=`data-bi="${i}"`;
  if(k==='p') return `<p class="bk-p bk-b${on}" ${at}>${bkInline(x)}</p>`;
  if(k==='e') return `<div class="bk-easy bk-b${on}" ${at}><i>💬 쉽게 말하면</i><p>${bkInline(x)}</p></div>`;
  if(k==='h') return `<h3 class="bk-h3 bk-b" ${at}>${esc(x)}</h3>`;
  if(k==='f') return `<div class="bk-flow bk-b${on}" ${at}>${x.split('>').map((t,j)=>`<span><em>${j+1}</em>${bkInline(t.trim())}</span>`).join('<b aria-hidden="true">›</b>')}</div>`;
  const box=(cls,lab)=>`<div class="${cls} bk-b${on}" ${at}><i>${lab}</i><p>${bkInline(x)}</p></div>`;
  if(k==='k') return box('bk-key','핵심');
  if(k==='w') return box('bk-warn','⚠️ 함정');
  if(k==='j') return box('bk-case','⚖️ 판례');
  if(k==='x') return box('bk-ex','예시');
  if(k==='n') return `<div class="bk-nums bk-b${on}" ${at}><i class="bk-lab">꼭 외울 숫자</i>${x.split(';').map(p=>{const [a,b]=p.split('=');return `<span><small>${esc(a)}</small><b class="bk-num" tabindex="0">${esc(b||'')}</b></span>`;}).join('')}</div>`;
  if(k==='t'){ const rows=x.split('\n').map(r=>r.split('|')); const h=rows.shift();
    return `<div class="bk-tw bk-b${on}" ${at}><table class="bk-t"><thead><tr>${h.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,j)=>`<td${j===0&&c===''?' class="e"':''}>${bkInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
  return '';
}
let bkDir='';
function bkStop(){ try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){} }
/* 서재 */
function bookView(){
  clearInterval(tick); bkStop(); const st=bkSt();
  document.body.dataset.fs=st.fs; document.body.classList.toggle('bk-mask',!!st.mask);
  if(st.open&&BKMAP[st.open]) return bookRead(st.open);
  showTabs('book');
  const tot=BKALL.length, rd=BKALL.filter(c=>st.read[c.id]).length;
  const cur=st.sub&&BK.find(b=>b.sub===st.sub)?st.sub:BK[0]&&BK[0].sub;
  const last=st.last&&BKMAP[st.last]?BKMAP[st.last]:null;
  const nextUnread=BKALL.find(c=>!st.read[c.id]);
  const resume=last&&!st.read[last.id]?last:(nextUnread||last);
  const bms=BKALL.filter(c=>st.bm[c.id]), hls=BKALL.filter(c=>(st.hl[c.id]||[]).length);
  const streak=Object.values(st.read).filter(t=>Date.now()-t<864e5).length;
  let h=`<header class="top-h"><div><span class="eyebrow">교재</span><h1 class="title">하루 한 절씩,<br>핵심만 읽어요</h1></div></header>`;
  h+=`<label class="bk-search anim">${ico('search')}<input id="bkS" type="search" placeholder="조문·숫자·판례 검색 (예: 15일, 직접청구권)" value="${esc(st.q||'')}" autocomplete="off"></label><div id="bkSR"></div>`;
  h+=`<div class="bk-hero anim"><div class="bk-hero-t"><span>전체 진도${streak?` · 오늘 ${streak}절 읽음`:''}</span><b>${rd}<small>/${tot}절</small></b></div><div class="bk-bar"><i style="width:${tot?rd/tot*100:0}%"></i></div>`+
     (resume?`<button class="bk-resume" data-bk="${resume.id}"><span class="bk-cover s-${resume.bsub}"><b>${resume.bic}</b></span><span class="tx"><small>${last&&resume.id===last.id&&!st.read[last.id]?'이어 읽기':'다음 읽을 절'} · ${esc(sname(resume.bname))} ${resume.bno}절</small><b>${esc(resume.t)}</b><em>약 ${bkMin(resume)}분</em></span>${ico('chev','chev')}</button>`:'')+
     (rd===tot&&tot?`<p class="bk-done">🎉 모든 절을 읽었어요. 형광펜과 가리개 모드로 다시 훑어보세요.</p>`:'')+`</div>`;
  h+=bkDailyCard();
  if(bms.length||hls.length) h+=`<div class="bk-quick anim">${bms.length?`<button data-bkl="bm">${ico('bmk')}<b>북마크</b><small>${bms.length}절</small></button>`:''}${hls.length?`<button data-bkl="hl">${ico('pen')}<b>형광펜 모아보기</b><small>${hls.reduce((a,c)=>a+st.hl[c.id].length,0)}곳</small></button>`:''}</div>`;
  h+=`<div class="bk-shelf anim" role="tablist">${BK.map(b=>{const n=b.ch.length,r=b.ch.filter(c=>st.read[c.id]).length;return `<button role="tab" class="s-${b.sub}" aria-selected="${b.sub===cur}" data-bks="${b.sub}"><span class="bk-cover s-${b.sub}"><b>${b.ic}</b><i style="--p:${n?r/n*100:0}%"></i></span><b>${esc(sname(b.name).replace('자동차공제약관','공제약관'))}</b><small>${r}/${n}절</small></button>`;}).join('')}</div>`;
  const B=BK.find(b=>b.sub===cur);
  h+=`<div class="bk-seg anim" role="tablist"><button role="tab" aria-selected="${!st.sm}" data-bksm="0">목차</button><button role="tab" aria-selected="${!!st.sm}" data-bksm="1">📒 요약본</button></div>`;
  if(B&&st.sm){ h+=`<p class="bk-desc">핵심·숫자·함정·판례·표만 모았어요. 제목을 누르면 그 절 전체를 읽어요.${SCOPE?'':` · <a href="pdf/sum_${B.sub}.pdf" target="_blank" rel="noopener">PDF</a>`}</p><div class="bk-sumall anim">`+B.ch.map((c,i)=>`<section class="bk-art s-${B.sub}" style="padding:14px 16px;margin:0 0 12px"><button class="linkbtn" data-bk="${c.id}" style="text-align:left;padding:0"><h2 class="bk-h" style="font-size:18px;margin:0 0 6px">${i+1}. ${esc(c.t)}</h2></button><div class="bk-sum"><i>한 줄 요약</i><p>${bkInline(c.s)}</p></div>${c.b.map((r,j)=>'htkwfnj'.includes(r[0])?bkBlock(r,j,[]):'').join('')}<p class="bk-ref">근거 · ${esc(c.r)}</p></section>`).join('')+`</div>`; }
  else if(B){ h+=`<p class="bk-desc">${esc(B.desc)} · 전체 약 ${B.ch.reduce((a,c)=>a+bkMin(c),0)}분</p><div class="list anim bk-toc">`+B.ch.map((c,i)=>{const done=st.read[c.id], n=bkRel(c).length;
    return `<button class="row" data-bk="${c.id}"><span class="bk-no ${done?'on':''}">${done?'✓':i+1}</span><span class="tx"><span class="nm">${esc(c.t)}${st.bm[c.id]?' <i class="bk-bmi">🔖</i>':''}</span><span class="meta">${esc(c.s)}</span><span class="bk-tags"><em>약 ${bkMin(c)}분</em>${n?`<em class="q">관련 문제 ${n}개</em>`:''}${(st.hl[c.id]||[]).length?`<em class="h">형광펜 ${st.hl[c.id].length}</em>`:''}</span></span>${ico('chev','chev')}</button>`;}).join('')+`</div>`; }
  h+=`<p class="bk-foot">근거: 공제약관(2025. 8. 12.) · 자배법·시행령(2026. 9. 15.) · 상법 제4편 · 민법 · 대법원 판례. 시험 직전엔 원문 조항도 한 번씩 확인하세요.</p>`;
  app.innerHTML=h;
  app.querySelectorAll('[data-bks]').forEach(b=>b.onclick=()=>{ bkSt().sub=b.dataset.bks; save(); bookView(); });
  app.querySelectorAll('[data-bksm]').forEach(b=>b.onclick=()=>{ bkSt().sm=b.dataset.bksm==='1'?1:0; save(); bookView(); });
  app.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>bkOpen(b.dataset.bk));
  app.querySelectorAll('[data-bkl]').forEach(b=>b.onclick=()=>bkCollect(b.dataset.bkl));
  const inp=$('#bkS'), out=$('#bkSR');
  const run=()=>{ const q=inp.value.trim(); st.q=q; if(q.length<2){ out.innerHTML=''; return; }
    const re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');
    const hits=BKALL.map(c=>{ const tx=bkText(c), m=tx.search(re); return m<0?null:{c,snip:tx.slice(Math.max(0,m-24),m+q.length+40)}; }).filter(Boolean);
    out.innerHTML=hits.length?`<div class="list bk-sres">${hits.slice(0,12).map(({c,snip})=>`<button class="row" data-bk="${c.id}"><span class="tx"><span class="meta">${c.bic} ${esc(sname(c.bname))} · ${esc(c.t)}</span><span class="nm">…${esc(snip).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),m=>`<mark>${m}</mark>`)}…</span></span>${ico('chev','chev')}</button>`).join('')}</div>`:`<p class="bk-none">"${esc(q)}"이(가) 나오는 절이 없어요.</p>`;
    out.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>bkOpen(b.dataset.bk)); };
  inp.oninput=run; if(st.q) run();
  bkBindDaily(app,()=>bookView()); bkMorning();
}
function bkCollect(kind){ const st=bkSt();
  const items=kind==='bm'?BKALL.filter(c=>st.bm[c.id]).map(c=>`<button class="row" data-bkc="${c.id}"><span class="tx"><span class="meta">${c.bic} ${esc(sname(c.bname))} ${c.bno}절</span><span class="nm">${esc(c.t)}</span></span>${ico('chev','chev')}</button>`)
   :BKALL.filter(c=>(st.hl[c.id]||[]).length).flatMap(c=>st.hl[c.id].slice().sort((a,b)=>a-b).map(i=>c.b[i]?`<button class="row bk-hlrow" data-bkc="${c.id}" data-bi="${i}"><span class="tx"><span class="meta">${c.bic} ${esc(c.t)}</span><span class="nm">${esc(bkPlain(c.b[i]).replace(/[|\n;=]/g,' ').slice(0,90))}</span></span></button>`:''));
  sheet(`<div class="upd"><span class="upd-ic" style="font-size:24px">${kind==='bm'?'🔖':'🖍️'}</span><b>${kind==='bm'?'북마크한 절':'형광펜 모아보기'}</b><p>${kind==='bm'?'본문 위쪽 🔖 버튼으로 넣고 빼요.':'본문 문단을 길게 누르거나 ✏️ 모드에서 탭하면 칠해져요.'}</p></div><div class="list bk-coll">${items.join('')||'<p class="bk-none">아직 없어요.</p>'}</div>`,()=>{
    ov.querySelectorAll('[data-bkc]').forEach(b=>b.onclick=()=>{ const id=b.dataset.bkc, bi=b.dataset.bi; closeOv(); setTimeout(()=>{ bkOpen(id); if(bi!=null) setTimeout(()=>{ const el=app.querySelector(`[data-bi="${bi}"]`); if(el){ el.scrollIntoView({block:'center',behavior:'smooth'}); el.classList.add('flash'); } },350); },260); }); });
}
function bkOpen(id){ const st=bkSt(); st.open=id; st.last=id; st.sub=BKMAP[id].bsub; save(); go('book'); }
function bkToc(B,id){ const st=bkSt();
  sheet(`<div class="bk-sheet-h"><span class="bk-cover s-${B.sub}"><b>${B.ic}</b></span><div><b>${esc(B.name)}</b><small>${B.ch.filter(c=>st.read[c.id]).length}/${B.ch.length}절 읽음</small></div></div><div class="list bk-coll">${B.ch.map((c,i)=>`<button class="row ${c.id===id?'cur':''}" data-bkc="${c.id}"><span class="bk-no ${st.read[c.id]?'on':''}">${st.read[c.id]?'✓':i+1}</span><span class="tx"><span class="nm">${esc(c.t)}</span><span class="meta">약 ${bkMin(c)}분${st.bm[c.id]?' · 🔖':''}</span></span></button>`).join('')}</div>`,()=>{
    ov.querySelectorAll('[data-bkc]').forEach(b=>b.onclick=()=>{ closeOv(); setTimeout(()=>bkOpen(b.dataset.bkc),240); }); const c=ov.querySelector('.row.cur'); if(c) c.scrollIntoView({block:'center'}); });
}
/* 읽기 화면 */
function bookRead(id){
  hideTabs(); const st=bkSt(), c=BKMAP[id], B=BK.find(b=>b.sub===c.bsub), idx=B.ch.findIndex(x=>x.id===id);
  const prev=B.ch[idx-1], next=B.ch[idx+1], rel=bkRel(c), done=!!st.read[id], hl=st.hl[id]||[];
  const qid=rel.length?rel[(Number(dayKey9().replace(/-/g,''))+idx)%rel.length]:null, qq=qid&&byId[qid];
  let h=`<div class="bk-top"><button class="bk-ib" id="bkBack" aria-label="서재로">${ico('chev','back')}</button><button class="bk-tt" id="bkTocB"><small>${B.ic} ${esc(sname(B.name))}</small><span>${idx+1} / ${B.ch.length} ${ico('list','sm')}</span></button>
    <button class="bk-ib ${st.bm[id]?'on':''}" id="bkBm" aria-label="북마크">${ico('bmk')}</button><button class="bk-ib" id="bkMore" aria-label="보기 설정">가</button></div>
    <div class="bk-prog"><i id="bkRP" style="width:0"></i></div>`;
  h+=`<article class="bk-art anim s-${c.bsub}"><div class="bk-meta"><span class="eyebrow">${String(idx+1).padStart(2,'0')}절 · 약 ${bkMin(c)}분</span>${done?'<span class="bk-badge">읽음</span>':''}</div><h1 class="bk-h">${esc(c.t)}</h1>`;
  h+=`<div class="bk-sum"><i>한 줄 요약</i><p>${bkInline(c.s)}</p></div>`;
  h+=`<div class="bk-tools"><button id="bkMask" class="${st.mask?'on':''}">${ico('eye')}<span>${st.mask?'가리개 ON':'가리개'}</span></button><button id="bkPen" class="${st.pen?'on':''}">${ico('pen')}<span>형광펜</span></button><button id="bkTts">${ico('sound')}<span>듣기</span></button></div>`;
  const BD=bkBody(c,hl,rel,st); h+=BD.html;
  h+=`<p class="bk-ref">근거 · ${esc(c.r)}</p></article>`;
  const DY=bkDaily(), isD=DY.list.some(x=>x.id===id);
  if(isD) h+=`<div class="bk-dban ${DY.chk[id]?'on':''}" id="bkDB"><span>☀️</span><div><b>오늘 짚고 갈 곳</b><small>${esc(DY.list.find(x=>x.id===id).why)}</small></div><button id="bkDC" aria-pressed="${!!DY.chk[id]}">${DY.chk[id]?'확인함 ✓':'확인했어요'}</button></div>`;
  if(qq){ const a=st.qz[id];
    h+=`<section class="bk-quiz anim" id="bkQz"><div class="bk-qh"><i>✅ 확인 문제</i><small>읽은 내용을 바로 꺼내 보면 오래 남아요</small></div><p class="bk-qq">${esc(qq.q)}</p>${qq.case?`<p class="bk-qc">${esc(qq.case)}</p>`:''}
      <div class="bk-qo">${qq.opts.map((o,i)=>`<button data-qo="${i}"><b>${i+1}</b><span>${esc(o)}</span></button>`).join('')}</div><div class="bk-qf" id="bkQf"></div></section>`; }
  h+=`<div class="bk-act">${rel.length?`<button class="cta" id="bkQ">관련 문제 ${Math.min(rel.length,20)}개 이어서 풀기</button>`:''}<button class="cta ${rel.length?'ghost':''}" id="bkNext">${(isD&&!DY.chk[id]?'확인하고 ':'')+(next?(done?'다음 절 →':'다 읽었어요 · 다음 절 →'):'다 읽었어요 · 서재로')}</button>${prev?`<button class="linkbtn center" id="bkPrev">← 이전 절 · ${esc(prev.t)}</button>`:''}</div>`;
  app.innerHTML=h; document.body.dataset.view='book';
  const mark=()=>{ if(!st.read[id]){ st.read[id]=Date.now(); save(); } };
  const goTo=(t,dir)=>{ bkStop(); st.open=t; if(t) st.last=t; save(); const art=app.querySelector('.bk-art');
    const fin=()=>{ bkDir=dir||''; view='book'; render(); top(); };
    if(dir&&art&&!RM){ art.style.transition='transform .26s cubic-bezier(.4,0,.2,1),opacity .26s'; art.style.transform=`translateX(${dir==='l'?'-':''}${Math.min(innerWidth,760)*1.05}px) rotate(${dir==='l'?'-':''}3deg) scale(.95)`; art.style.opacity='0'; setTimeout(fin,230); } else if(dir) fin(); else go('book'); };
  $('#bkBack').onclick=()=>goTo(null);
  $('#bkTocB').onclick=()=>bkToc(B,id);
  $('#bkBm').onclick=e=>{ if(st.bm[id]) delete st.bm[id]; else st.bm[id]=Date.now(); save(); e.currentTarget.classList.toggle('on',!!st.bm[id]); toast(st.bm[id]?'북마크했어요 🔖':'북마크를 뺐어요'); buzz(8); };
  $('#bkMore').onclick=()=>sheet(`<div class="upd"><b>보기 설정</b></div><div class="bk-set"><span>글자 크기</span><div class="bk-segc">${['작게','보통','크게'].map((l,i)=>`<button data-fs="${i}" aria-pressed="${st.fs===i}">${l}</button>`).join('')}</div></div><p class="bk-tip">숫자 가리개: 숫자·기간이 가려지고, 탭하면 보여요. 시험 직전 암기 확인용.<br>형광펜: ✏️를 켜고 문단을 탭하거나, 언제든 문단을 길게 누르면 칠해져요.<br>좌우로 밀면 이전·다음 절로 넘어가요.</p>`,()=>{
    ov.querySelectorAll('[data-fs]').forEach(b=>b.onclick=()=>{ st.fs=+b.dataset.fs; save(); document.body.dataset.fs=st.fs; ov.querySelectorAll('[data-fs]').forEach(x=>x.setAttribute('aria-pressed',x===b)); }); });
  $('#bkMask').onclick=e=>{ st.mask=!st.mask; save(); document.body.classList.toggle('bk-mask',st.mask); const b=e.currentTarget; b.classList.toggle('on',st.mask); b.querySelector('span').textContent=st.mask?'가리개 ON':'가리개'; app.querySelectorAll('.bk-num.shown').forEach(n=>n.classList.remove('shown')); };
  $('#bkPen').onclick=e=>{ st.pen=!st.pen; save(); e.currentTarget.classList.toggle('on',st.pen); if(st.pen) toast('문단을 탭하면 형광펜이 칠해져요'); };
  const tts=$('#bkTts');
  tts.onclick=()=>{ const S=window.speechSynthesis; if(!S){ toast('이 기기는 듣기를 지원하지 않아요'); return; }
    if(S.speaking){ bkStop(); tts.classList.remove('on'); tts.querySelector('span').textContent='듣기'; return; }
    const parts=[c.t,c.s].concat(c.b.map(x=>x[0]==='t'?x.slice(2).split('\n').map(r=>r.split('|').filter(Boolean).join(', ')).join('. '):x[0]==='n'?x.slice(2).split(';').map(p=>p.replace('=',' ')).join('. '):bkPlain(x)));
    parts.forEach((p,i)=>{ const u=new SpeechSynthesisUtterance(p.replace(/[~∼]/g,'에서 ').replace(/·/g,', ')); u.lang='ko-KR'; u.rate=1.05; if(i===parts.length-1) u.onend=()=>{ tts.classList.remove('on'); tts.querySelector('span').textContent='듣기'; }; S.speak(u); });
    tts.classList.add('on'); tts.querySelector('span').textContent='멈춤'; };
  bkBindPops(id,BD.qs,st);
  const toggleHl=el=>{ const i=+el.dataset.bi, a=st.hl[id]||(st.hl[id]=[]); const k=a.indexOf(i); if(k<0) a.push(i); else a.splice(k,1); if(!a.length) delete st.hl[id]; save(); el.classList.toggle('hl',k<0); buzz(8); };
  app.querySelectorAll('.bk-b').forEach(el=>{ let t=null;
    el.addEventListener('click',e=>{ const n=e.target.closest('.bk-num'); if(st.mask&&n){ n.classList.toggle('shown'); return; } if(st.pen) toggleHl(el); });
    el.addEventListener('touchstart',()=>{ t=setTimeout(()=>{ t=null; toggleHl(el); },550); },{passive:true});
    ['touchend','touchmove','touchcancel'].forEach(ev=>el.addEventListener(ev,()=>{ if(t){ clearTimeout(t); t=null; } },{passive:true}));
    el.addEventListener('contextmenu',e=>{ e.preventDefault(); toggleHl(el); }); });
  const dc=$('#bkDC'); if(dc) dc.onclick=()=>{ const on=!bkDaily().chk[id]; bkDailyCheck(id,on); buzz(10); dc.textContent=on?'확인함 ✓':'확인했어요'; dc.setAttribute('aria-pressed',on); $('#bkDB').classList.toggle('on',on); const D=bkDaily(); if(on&&D.list.every(x=>D.chk[x.id])) toast('오늘 짚을 곳 완료! 수고했어요 👏'); else if(on){ const nx=D.list.find(x=>!D.chk[x.id]); if(nx) toast(`다음은 ‘${BKMAP[nx.id].t}’`); } };
  const qz=$('#bkQz');
  if(qz){ const show=pick=>{ const ok=pick===qq.ans; qz.querySelectorAll('[data-qo]').forEach(b=>{ const i=+b.dataset.qo; b.disabled=true; b.classList.toggle('ok',i===qq.ans); b.classList.toggle('no',i===pick&&!ok); });
      $('#bkQf').innerHTML=`<div class="bk-qr ${ok?'ok':'no'}"><b>${ok?'정답이에요! 🎉':`아쉬워요 · 정답 ${qq.ans+1}번`}</b><p>${hl(qq.exp)}</p></div>`; };
    if(st.qz[id]&&st.qz[id].q===qid) show(st.qz[id].p);
    qz.querySelectorAll('[data-qo]').forEach(b=>b.onclick=()=>{ const p=+b.dataset.qo; st.qz[id]={q:qid,p}; record(qq,p); save(); buzz(p===qq.ans?10:[20,40,20]); show(p); }); }
  $('#bkNext').onclick=()=>{ mark(); buzz(10); bkDailyCheck(id); if(next) goTo(next.id,'l'); else { toast(`${sname(B.name)} 교재를 다 읽었어요 🎉`); goTo(null); } };
  const pv=$('#bkPrev'); if(pv) pv.onclick=()=>goTo(prev.id,'r');
  const q=$('#bkQ'); if(q) q.onclick=()=>{ mark(); bkStop(); st.open=null; save(); start(shuffle(rel).slice(0,20),c.t,'practice',{mix:true}); };
  const rp=$('#bkRP'), onScroll=()=>{ if(!document.body.contains(rp)){ window.removeEventListener('scroll',onScroll); return; } const H=document.documentElement.scrollHeight-innerHeight; const p=H>0?Math.min(1,scrollY/H):1; rp.style.width=p*100+'%'; if(p>.92&&!st.read[id]){ mark(); const bd=app.querySelector('.bk-meta'); if(bd&&!bd.querySelector('.bk-badge')) bd.insertAdjacentHTML('beforeend','<span class="bk-badge">읽음</span>'); } };
  window.addEventListener('scroll',onScroll,{passive:true}); setTimeout(onScroll,50);
  const art=app.querySelector('.bk-art'); if(bkDir&&!RM){ art.classList.add(bkDir==='l'?'bk-in-r':'bk-in-l'); } bkDir='';
  document.querySelectorAll('.bk-peek').forEach(x=>x.remove());
  document.body.insertAdjacentHTML('beforeend',`${next?`<div class="bk-peek r" id="bkPkR"><small>다음 절</small><b>${esc(next.t)}</b><i>←</i></div>`:''}${prev?`<div class="bk-peek l" id="bkPkL"><i>→</i><small>이전 절</small><b>${esc(prev.t)}</b></div>`:''}`);
  app.querySelectorAll('.bk-tw').forEach(t=>t.classList.toggle('ovf',t.scrollWidth>t.clientWidth+4));
  const pkR=$('#bkPkR'), pkL=$('#bkPkL'), W=()=>Math.min(innerWidth,760);
  const paint=(d,anim)=>{ const tr=anim?'transform .34s cubic-bezier(.2,.9,.3,1.15),opacity .34s':'none';
    art.style.transition=tr; art.style.transform=d?`translateX(${d}px) rotate(${d/W()*1.6}deg) scale(${1-Math.min(.04,Math.abs(d)/W()*.06)})`:''; art.style.opacity=d?String(1-Math.min(.3,Math.abs(d)/W()*.5)):'';
    const pr=Math.min(1,Math.abs(d)/(W()*.28));
    if(pkR){ pkR.style.transition=tr; const on=d<0?pr:0; pkR.style.transform=`translate(${(1-on)*110}%,-50%)`; pkR.style.opacity=on; pkR.classList.toggle('ready',d<0&&pr>=1); }
    if(pkL){ pkL.style.transition=tr; const on=d>0?pr:0; pkL.style.transform=`translate(${-(1-on)*110}%,-50%)`; pkL.style.opacity=on; pkL.classList.toggle('ready',d>0&&pr>=1); } };
  const flip=dir=>{ if(dir==='l'&&next){ mark(); bkDailyCheck(id); buzz(8); [pkR,pkL].forEach(x=>x&&x.remove()); goTo(next.id,'l'); return true; } if(dir==='r'&&prev){ buzz(8); [pkR,pkL].forEach(x=>x&&x.remove()); goTo(prev.id,'r'); return true; } return false; };
  let x0=null,y0=null,t0=0,dx=0,lock=null,pid=null,lx=0,lt=0,vx=0;
  const skip=t=>{ if(t.closest('input,textarea,.bk-top')) return true; const tw=t.closest('.bk-tw'); return !!(tw&&tw.scrollWidth>tw.clientWidth+4); };
  art.onpointerdown=e=>{ if(e.button>0||skip(e.target)) return; art.classList.remove('bk-nudge','bk-in-r','bk-in-l','anim'); x0=e.clientX; y0=e.clientY; t0=lt=performance.now(); lx=x0; dx=0; vx=0; lock=null; pid=e.pointerId; };
  art.onpointermove=e=>{ if(x0==null||e.pointerId!==pid) return; const mx=e.clientX-x0, my=e.clientY-y0;
    if(lock==null&&(Math.abs(mx)>8||Math.abs(my)>8)){ lock=Math.abs(mx)>Math.abs(my)*1.15?'x':'y'; if(lock==='x'){ try{ art.setPointerCapture(pid); }catch(_){} document.body.classList.add('bk-drag'); } }
    if(lock!=='x') return; e.preventDefault(); const now=performance.now(); vx=(e.clientX-lx)/Math.max(1,now-lt); lx=e.clientX; lt=now;
    dx=mx; const edge=(dx<0&&!next)||(dx>0&&!prev); paint(edge?dx*0.22:dx,false); };
  const end=e=>{ if(x0==null||(e&&e.pointerId!==pid)) return; x0=null; document.body.classList.remove('bk-drag'); if(lock!=='x') return;
    const far=Math.abs(dx)>W()*.28, fast=Math.abs(vx)>.55&&Math.abs(dx)>36;
    if((far||fast)&&flip(dx<0?'l':'r')) return; paint(0,true); };
  art.onpointerup=end; art.onpointercancel=end;
  art.addEventListener('click',e=>{ if(Math.abs(dx)>8&&lock==='x'){ e.stopPropagation(); e.preventDefault(); dx=0; } },true);
  let wx=0,wt=null,wlock=false;
  app.onwheel=e=>{ if(wlock||Math.abs(e.deltaX)<Math.abs(e.deltaY)*1.3) return; art.classList.remove('anim','bk-in-r','bk-in-l'); e.preventDefault(); wx-=e.deltaX; const edge=(wx<0&&!next)||(wx>0&&!prev); paint(edge?wx*0.22:wx,false);
    clearTimeout(wt); if(Math.abs(wx)>W()*.22&&!edge){ wlock=true; flip(wx<0?'l':'r'); return; } wt=setTimeout(()=>{ wx=0; paint(0,true); },160); };
  if(!st.nudged&&next&&!RM){ st.nudged=1; save(); setTimeout(()=>{ if(!document.body.contains(art)) return; art.classList.add('bk-nudge'); toast('옆으로 밀면 다음 절로 넘어가요 👉'); setTimeout(()=>art.classList.remove('bk-nudge'),1400); },900); }
  document.onkeydown=e=>{ if(document.body.dataset.view!=='book'||!ov.hidden||!bkSt().open||/input|textarea/i.test((e.target||{}).tagName||'')) return; if(e.key==='ArrowRight'&&next){ mark(); goTo(next.id,'l'); } else if(e.key==='ArrowLeft'&&prev) goTo(prev.id,'r'); else if(e.key==='Escape') goTo(null); };
}
var _render2=render;
render=function(){ const s=store.sess;
  if(view==='book'&&!(s&&s.done)&&!(s&&!s.done&&(s.mode==='mock'))){ app.ontouchstart=app.ontouchend=app.ontouchmove=app.onwheel=null; document.body.dataset.view='book'; app.classList.remove('dsk'); return bookView(); }
  app.ontouchmove=null; app.onwheel=null; document.querySelectorAll('.bk-peek').forEach(x=>x.remove()); if(store.bk&&store.bk.open){ store.bk.open=null; } bkStop(); document.body.classList.remove('bk-mask');
  return _render2.apply(this,arguments); };
if(!tabbar.hidden){ const cur=tabbar.querySelector('[aria-current="true"]'); showTabs(cur?cur.dataset.tab:'home'); }
/* 오늘 아침 보충: 틀린 문제가 몰린 절을 매일 오전 9시 기준으로 3개 골라 알려 주고, 확인 체크하며 넘어간다 */
function bkWeak(){ const st=bkSt();
  const rows=BKALL.map(c=>{ const ids=bkRel(c), done=ids.filter(i=>store.ans[i]), wr=done.filter(i=>!store.ans[i].ok); return {c,n:ids.length,d:done.length,w:wr.length,acc:done.length?(done.length-wr.length)/done.length:null}; });
  let pick=rows.filter(r=>r.w>0).sort((a,b)=>b.w-a.w||(a.acc-b.acc));
  if(pick.length<3){ const subAcc=sid=>{ const r=rows.filter(x=>x.c.bsub===sid&&x.d); const d=r.reduce((a,x)=>a+x.d,0), w=r.reduce((a,x)=>a+x.w,0); return d?(d-w)/d:1; };
    const order=BK.map(b=>b.sub).sort((a,b)=>subAcc(a)-subAcc(b));
    const rest=rows.filter(r=>!pick.includes(r)&&!st.read[r.c.id]).sort((a,b)=>order.indexOf(a.c.bsub)-order.indexOf(b.c.bsub));
    pick=pick.concat(rest.length?rest:rows.filter(r=>!pick.includes(r))); }
  return pick.slice(0,3).map(r=>({id:r.c.id,why:r.w?`관련 문제 ${r.w}개 틀림${r.d?` · 정답률 ${Math.round(r.acc*100)}%`:''}`:(st.read[r.c.id]?'정답률이 낮은 과목이에요':'아직 안 읽은 단원이에요')}));
}
function bkDaily(){ const st=bkSt(), d=dayKey9(); if(!st.dly||st.dly.d!==d){ st.dly={d,list:bkWeak(),chk:{}}; save(); } return st.dly; }
function bkDailyCheck(id,force){ const st=bkSt(), D=bkDaily(); if(!D.list.some(x=>x.id===id)) return false; if(force===false) delete D.chk[id]; else D.chk[id]=Date.now(); save(); return true; }
function bkDailyCard(){ const D=bkDaily(); if(!D.list.length) return ''; const n=D.list.filter(x=>D.chk[x.id]).length, all=n===D.list.length;
  return `<div class="bk-daily anim ${all?'done':''}"><div class="bk-dh"><span>☀️</span><div><b>${all?'오늘 짚을 곳 완료 👏':'오늘 짚고 갈 곳'}</b><small>${all?'내일 아침 9시에 새로 골라 드릴게요':'틀린 문제에서 골랐어요'}</small></div><em>${n}/${D.list.length}</em></div>
    ${D.list.map(x=>{ const c=BKMAP[x.id]; if(!c) return ''; const on=!!D.chk[x.id]; return `<div class="bk-drow ${on?'on':''}"><button class="bk-chk" data-dchk="${x.id}" aria-pressed="${on}" aria-label="확인했어요">${on?'✓':''}</button><button class="bk-dgo" data-bk="${x.id}"><b>${c.bic} ${esc(c.t)}</b><small>${esc(x.why)}</small></button></div>`; }).join('')}</div>`; }
function bkBindDaily(root,rerender){ root.querySelectorAll('[data-dchk]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const id=b.dataset.dchk, D=bkDaily(); bkDailyCheck(id,D.chk[id]?false:true); buzz(10); if(bkDaily().list.every(x=>bkDaily().chk[x.id])) toast('오늘 짚을 곳 완료! 수고했어요 👏'); rerender(); });
  root.querySelectorAll('.bk-daily [data-bk]').forEach(b=>b.onclick=()=>bkOpen(b.dataset.bk)); }
function bkMorning(){ const st=bkSt(), D=bkDaily(); if(st.dlySeen===D.d||!D.list.length) return; const s=store.sess; if(s&&!s.done) return;
  setTimeout(()=>{ if(!ov.hidden||st.dlySeen===D.d||(document.body.dataset.view!=='home'&&document.body.dataset.view!=='book')) return; st.dlySeen=D.d; save();
    sheet(`<div class="upd"><span class="upd-ic" style="font-size:28px">☀️</span><b>좋은 아침이에요</b><p>지금까지 틀린 문제를 보고<br>오늘 짚고 갈 곳 ${D.list.length}가지를 골랐어요.</p></div>
      <div class="bk-mlist">${D.list.map((x,i)=>{const c=BKMAP[x.id];return `<div class="bk-mrow"><span>${i+1}</span><div><b>${c.bic} ${esc(c.t)}</b><small>${esc(x.why)}</small></div></div>`;}).join('')}</div>
      <button class="cta" id="bkMGo">바로 시작하기</button><button class="linkbtn center" id="bkMLater">나중에 할게요</button>`,()=>{
      $('#bkMGo').onclick=()=>{ closeOv(); const f=D.list.find(x=>!D.chk[x.id])||D.list[0]; setTimeout(()=>bkOpen(f.id),260); };
      $('#bkMLater').onclick=()=>closeOv(); }); },1600); }
var _home9=home;
home=function(){ const r=_home9.apply(this,arguments); try{ const card=bkDailyCard(); if(card){ const hd=app.querySelector('.top-h')||app.firstElementChild; const w=document.createElement('div'); w.innerHTML=card; const el=w.firstElementChild; if(hd&&hd.nextSibling) hd.parentNode.insertBefore(el,hd.nextSibling); else app.prepend(el); bkBindDaily(el,()=>{ view='home'; render(); }); } bkMorning(); }catch(e){} return r; };
setTimeout(()=>{ try{ if(view==='home'&&!app.querySelector('.bk-daily')&&!(store.sess&&!store.sess.done)) render(); }catch(e){} },0);

var releaseTimer=null, versionReloading=false;
function studyInProgress(){ return !!(store.sess&&!store.sess.done&&(view==='quiz'||store.sess.mode==='mock')); }
function applyPendingVersion(){
  const v=window.P2_PENDING_VERSION;
  if(!v||studyInProgress()||versionReloading) return;
  versionReloading=true; save();
  setTimeout(()=>{
    if(studyInProgress()){ versionReloading=false; return; }
    const k='promo2-reloaded-'+v;
    try{ if(sessionStorage.getItem(k)){versionReloading=false;return;} sessionStorage.setItem(k,'1'); }catch(e){}
    location.replace(location.pathname+'?v='+encodeURIComponent(v)+location.hash);
  },300);
}
window.P2RequestVersion=function(v){
  if(typeof v!=='string'||!/^\d{12}$/.test(v)||v===window.BUILD) return;
  window.P2_PENDING_VERSION=v; applyPendingVersion();
};
function checkReleaseBoundary(){
  clearTimeout(releaseTimer);
  const changed=refreshRelease();
  // 문항·답안·시험 타이머·열린 해설은 그대로 둔다. 다음 화면 전환 때 새 목록 사용.
  const s=store.sess;
  if(changed&&!(s&&s.done)&&view!=='quiz'&&view!=='bank'&&(!s||s.mode!=='mock'||s.done)&&ov.hidden) render();
  applyPendingVersion();
  releaseTimer=setTimeout(checkReleaseBoundary,msToSwitch()+100);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible') checkReleaseBoundary();});
window.addEventListener('focus',checkReleaseBoundary);
checkReleaseBoundary();
})();

/* 오프라인 지원 */
if('serviceWorker' in navigator && location.protocol==='https:' && !(function(){try{return window.self!==window.top;}catch(e){return true;}})()){ window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); }); }

/* 새 버전 자동 감지: 캐시된 옛 화면이면 최신으로 새로고침 */
(function(){ try{ if(!window.BUILD||location.protocol==='file:') return;
  fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{ if(!j||!j.v||j.v===window.BUILD) return;
    if(window.P2RequestVersion) window.P2RequestVersion(j.v); }).catch(()=>{});
}catch(e){} })();
