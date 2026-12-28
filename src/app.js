'use strict';
/* ==================== 기본 도구 ==================== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const won=n=>n.toLocaleString('ko-KR'),pad=n=>String(n).padStart(2,'0'),pct=x=>(x*100).toFixed(1)+'%';
const ease=p=>p<.5?2*p*p:1-(2-2*p)**2/2,lerp=(a,b,p)=>a+(b-a)*p,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stage=$('#stage'),scene=$('#scene'),listBox=$('#list'),extra=$('#extra');
let S=1,LIVE=[];

/* 화면 크기가 달라도 같은 배치를 유지한다. 최소 1366×720 기준으로 확대·축소한다. */
function fit(){
  S=Math.min(innerWidth/1366,innerHeight/720)||1;
  stage.style.width=innerWidth/S+'px';stage.style.height=innerHeight/S+'px';stage.style.transform=`scale(${S})`;
  LIVE.forEach(v=>v.layout());
}
addEventListener('resize',fit);
function at(t,fx=.5,fy=.5){
  if(!(t instanceof Element))return t;
  const r=t.getBoundingClientRect();return{x:(r.left+r.width*fx)/S,y:(r.top+r.height*fy)/S};
}

/* ==================== 자료 ==================== */
const SRC={},SIZE={},KEEP=[];
for(const f in IMG64){
  const s=atob(IMG64[f]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  SIZE[f]=u.length;SRC[f]=URL.createObjectURL(new Blob([u],{type:'image/jpeg'}));
  const m=new Image();m.src=SRC[f];KEEP.push(m);
}
const R=DATA.receipts,BUD=DATA.budgets,TOTAL=Object.values(BUD).reduce((a,b)=>a+b,0);
const byKey=k=>(a,b)=>a[k]<b[k]?-1:a[k]>b[k]?1:0,one=s=>R.find(r=>r.status===s);
const OK=R.filter(r=>r.status==='ok').sort(byKey('date')),LATE=one('late');
const HOLD=['duplicate','period','unreadable','unplanned'].map(one),[DUP,EARLY,BLUR,SNACK]=HOLD;
const TWIN=OK.find(r=>r.ref===DUP.ref),FIRST15=R.filter(r=>r!==LATE).sort(byKey('file'));
const VERDICT={duplicate:'제외',period:'제외',unreadable:'보류',unplanned:'보류'};
const WHY={duplicate:`증빙 ${pad(OK.indexOf(TWIN)+1)}과 같은 거래`,period:'4월 1일 이전 거래',unreadable:'금액 재확인 필요',unplanned:'예산 항목 확인 필요'};
function ledger(st){
  if(st==='blank')return[];
  const use=st==='final'?[...OK,LATE]:OK;
  return[...use.map((r,i)=>({no:i+1,r,v:'반영',why:''})),...HOLD.map(r=>({no:0,r,v:VERDICT[r.status],why:WHY[r.status]}))];
}
function sums(st){
  const L=ledger(st),use=L.filter(e=>e.v==='반영'),cat={},add=a=>a.reduce((s,e)=>s+e.r.amount,0);
  for(const k in BUD){const u=use.filter(e=>e.r.category===k);cat[k]={n:u.length,sum:add(u)};}
  const sum=add(use);
  return{cat,sum,bal:TOTAL-sum,photos:L.length,ok:use.length,out:L.filter(e=>e.v==='제외').length,hold:L.filter(e=>e.v==='보류').length};
}
const PLAN='01_동아리_운영계획서.hwpx';
const XF={blank:'02_사업비_정산보고서_양식.xlsx',before:'추가전_사업비_정산보고서.xlsx',final:'최종_사업비_정산보고서.xlsx'};
const HF={blank:'03_지출_증빙자료_양식.hwpx',before:'추가전_지출_증빙자료.hwpx',final:'최종_지출_증빙자료.hwpx'};
const DOCS=[PLAN,XF.blank,HF.blank];
const OTHERS=['가정통신문 12월.hwpx','겨울방학 일정.xlsx','교과 협의록.hwpx','교실 배치도.png','급식표 12월.pdf','기말고사 시간표.xlsx','독서 기록.hwpx','동아리 명단.xlsx','보충수업 안내.hwpx','생활 규정.pdf','수업 자료.pptx','안전교육 자료.pdf','졸업식 식순.hwpx','체험학습 안내.hwpx','출석부 양식.xlsx','회의록 12월.hwpx'];
const DESK=['내 PC','휴지통','2026 학급','수행평가 최종.hwpx','수행평가 최종_진짜.hwpx'],WORK='동아리 정산';

/* ==================== 그림 기호 ==================== */
const line=(d,v='0 0 16 16')=>`<svg viewBox="${v}"><path d="${d}"/></svg>`;
const I={
  app:'<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#1d1d1d"/><path d="M6 8l4 4-4 4M12.5 16.5H18" stroke="#fff" stroke-width="2" fill="none"/></svg>',
  folder:'<svg viewBox="0 0 48 40"><path d="M2 4h16l4 5h24v28H2z" fill="#d8a53a"/><path d="M2 13h44v24H2z" fill="#f4cd68"/></svg>',
  photos:'<svg viewBox="0 0 48 40"><path d="M2 4h16l4 5h24v28H2z" fill="#d8a53a"/><path d="M12 7h22v18H12z" fill="#fffdf6" stroke="#b9ad90"/><path d="M16 11h14M16 14.5h9" stroke="#a79b80" stroke-width="1.3"/><path d="M2 17h44v20H2z" fill="#f4cd68"/></svg>',
  pc:'<svg viewBox="0 0 48 42"><path d="M3 3h42v28H3z" fill="#5d8fb3" stroke="#e6edf1" stroke-width="3"/><path d="M19 32h10l2 7H17z" fill="#cfd8dd"/></svg>',
  bin:'<svg viewBox="0 0 48 42"><path d="M12 9h24l-3 31H15z" fill="#dfe7ea" stroke="#fff"/><path d="M9 5h30v4H9z" fill="#f5f8f9"/><path d="M19 14l1 21M24 14v21M29 14l-1 21" stroke="#9fb0b8" stroke-width="1.6"/></svg>',
  web:'<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="11" fill="#e9f2fa" stroke="#1d5f9e" stroke-width="2"/><path d="M3 14h22M14 3c-9 7-9 15 0 22M14 3c9 7 9 15 0 22" stroke="#1d5f9e" stroke-width="1.6" fill="none"/></svg>',
  win:'<svg viewBox="0 0 24 24" width="24" height="24"><path d="M2 2h9.4v9.4H2zM12.6 2H22v9.4h-9.4zM2 12.6h9.4V22H2zM12.6 12.6H22V22h-9.4z" fill="#1667b7"/></svg>',
  file:(t,c)=>`<svg viewBox="0 0 40 50"><path d="M4 1h23l9 9v39H4z" fill="#fff" stroke="#8d9499"/><path d="M27 1v9h9" fill="#e6eaed" stroke="#8d9499"/><path d="M10 16h19M10 21h19M10 26h12" stroke="#c0c6cb" stroke-width="1.7"/><path d="M0 31h40v13H0z" fill="${c}"/><text x="20" y="41.3" font-size="10.4" font-weight="700" fill="#fff" text-anchor="middle" font-family="Arial,sans-serif">${t}</text></svg>`,
  back:line('M9.5 3L4 8l5.500 5M4 8h10'),fwd:line('M6.500 3L12 8l-5.500 5M12 8H2').replace('<svg','<svg class="off"'),upd:line('M8 13V3M3.500 7L8 3l4.500 4'),rel:line('M13 8a5 5 0 1 1-1.600-3.700M13 2v3h-3'),
  up:line('M8 13V3M3.500 7L8 2.800 12.500 7'),stop:'<svg viewBox="0 0 16 16"><path d="M3 3h10v10H3z" fill="#fff"/></svg>',copy:line('M5.500 5.500h8v8h-8zM3 10.500H2.500v-8h8V3'),
  min:line('M1 7h11','0 0 13 13'),max:line('M1.500 1.500h10v10h-10z','0 0 13 13'),res:line('M1.500 4h7.500v7.500H1.500zM4 4V1.500h7.500V9H9','0 0 13 13'),x:line('M1.500 1.500l10 10M11.500 1.500l-10 10','0 0 13 13')
};
I.dir=I.folder;I.agent=I.app;
const CTL=`<span class="ctl"><i>${I.min}</i><i>${I.max}</i><i>${I.x}</i></span>`;
const CTLM=`<span class="ctl"><i>${I.min}</i><button data-act="max" aria-label="이 창 크게 보기">${I.max}</button><i>${I.x}</i></span>`;
const EXT={hwpx:['HWPX','#2a62a8'],xlsx:['XLSX','#1f6e43'],pdf:['PDF','#b3261e'],pptx:['PPTX','#b8481b'],png:['PNG','#566570']};
const img=(f,alt='')=>`<img src="${SRC[f]}" alt="${esc(alt)}" draggable="false">`;
const icon=n=>SRC[n]?img(n,n):EXT[n.split('.').pop()]?I.file(...EXT[n.split('.').pop()]):({'내 PC':I.pc,'휴지통':I.bin,'에이전트':I.app,'영수증 15':I.photos}[n]||I.folder);
const label=n=>SRC[n]?esc(n):esc(n).replace(/_/g,'_<wbr>');
const box=(r,k)=>{const b=BOX[r.file][k];return`<i class="bx" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%"></i>`;};
const photo=(r,ks=[])=>`<figure class="ph">${img(r.file,`${r.store} 영수증 사진`)}${ks.map(k=>box(r,k)).join('')}</figure>`;

/* ==================== 장면 시간표 ==================== */
class TL{
  constructor(){this.q=[];this.t=0;this.c=0;this.len=0;this.over=false;this.k=1;}
  _p(d,fn,e){this.q.push({s:this.c,d,fn,e,i:this.q.length});this.len=Math.max(this.len,this.c+d);return this;}
  wait(ms){this.c+=ms*this.k;this.len=Math.max(this.len,this.c);return this;}
  do(fn){return this._p(0,fn);}
  go(d,fn,e){d*=this.k;this._p(d,fn,e);this.c+=d;return this;}
  seal(){this.q.sort((a,b)=>a.s-b.s||a.i-b.i);return this;}
  run(dt){
    this.t+=dt;
    for(const x of this.q){
      if(x.f)continue;if(x.s>this.t)break;
      const p=x.d?Math.min(1,(this.t-x.s)/x.d):1,first=!x.on;x.on=true;
      if(p>=1)x.f=true;
      x.fn(x.e?x.e(p):p,first);
    }
    if(this.t>=this.len)this.over=true;
  }
  move(t,ms=650){let a,b;return this.go(ms,(p,first)=>{if(first){a={...mouse.pos};b=at(t());}mouse.set(lerp(a.x,b.x,p),lerp(a.y,b.y,p));},ease);}
  click(n=1){for(let i=0;i<n;i++)this.do(ring).wait(n>1?170:230);return this;}
}
const mouse={pos:{x:0,y:0},n:$('#cursor'),g:null,
  show(x,y){this.n.hidden=false;this.set(x,y);},hide(){this.n.hidden=true;this.carry(null);},
  set(x,y){this.pos={x,y};const t=`translate(${x}px,${y}px)`;this.n.style.transform=t;if(this.g)this.g.style.transform=t;},
  carry(g){if(this.g)this.g.remove();this.g=g;if(g){stage.append(g);this.set(this.pos.x,this.pos.y);}}};
function ring(){
  if(stage.classList.contains('instant'))return;
  const r=el('<i class="ring"></i>');r.style.left=mouse.pos.x+'px';r.style.top=mouse.pos.y+'px';stage.append(r);setTimeout(()=>r.remove(),420);
}

/* ==================== 바탕화면과 탐색기 ==================== */
const clock=()=>{const d=new Date(),h=d.getHours();return`${h<12?'오전':'오후'} ${h%12||12}:${pad(d.getMinutes())}<br>${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
function desk(names,apps=['web','dir']){
  const n=el(`<div class="desk"><div class="icons"></div><div class="task">${I.win}<span class="srch">검색</span>${apps.map(a=>`<span class="ti" data-t="${a}">${I[a]}</span>`).join('')}<span class="ck2">${clock()}</span></div></div>`);
  const D={el:n,
    add(nm){const d=el(`<div class="di" data-n="${esc(nm)}">${icon(nm)}<span class="nm">${label(nm)}</span></div>`);$('.icons',n).append(d);return d;},
    icon:nm=>$$('.di',n).find(d=>d.dataset.n===nm),app:a=>$(`[data-t=${a}]`,n),put(w){n.append(w);return w;}};
  names.forEach(D.add);scene.append(n);return D;
}
const place=(x,y,w,h)=>`style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"`;
function explorer({t,path,x,y,w,h,n=5,th=84,bar=false}){
  const e=el(`<section class="win ex" ${place(x,y,w,h)}><header class="tb">${I.folder}<span class="t">${t}</span>${CTL}</header><div class="nav">${I.back}${I.fwd}${I.upd}<div class="path">${path.map(esc).join('<b>›</b>')}</div></div><div class="files" style="--n:${n};--th:${th}px"></div><footer class="st0"></footer></section>`);
  const F=$('.files',e),one=nm=>`<div class="fi" data-n="${esc(nm)}"><div class="ic">${icon(nm)}</div><span class="nm${SRC[nm]?' ba':''}">${label(nm)}</span></div>`;
  const X={el:e,F,
    set(a){F.innerHTML=(a.length?a.map(one).join(''):'<p class="empty">이 폴더는 비어 있습니다.</p>')+(bar?'<i class="sbar" style="top:8px;height:52%"></i>':'');X.count();},
    add(nm){const d=el(one(nm)),p=$('.empty',F);if(p)p.remove();F.prepend(d);X.count();return d;},
    count(){
      const a=$$('.fi',F),s=a.filter(d=>d.classList.contains('sel')),z=s.reduce((q,d)=>q+(SIZE[d.dataset.n]||0),0);
      $('.st0',e).innerHTML=`<span>${a.length}개 항목</span>${s.length?`<span>${s.length}개 항목 선택함${z?` ${(Math.floor(z/10485.76)/100).toFixed(2)}MB`:''}</span>`:''}`;
    },
    at:nm=>$$('.fi',F).find(d=>d.dataset.n===nm)};
  X.set([]);return X;
}
function newFolder(tl,spot,add,name){
  let m,d;const k=v=>$(`[data-k=${v}]`,m),nm=()=>$('.nm',d);
  tl.move(spot,550).click()
    .do(()=>{m=el('<div class="menu0"><p>보기<i>›</i></p><p>정렬 기준<i>›</i></p><p>새로 고침</p><p data-k="new">새로 만들기<i>›</i></p><p>속성</p></div>');m.style.left=mouse.pos.x+'px';m.style.top=mouse.pos.y+'px';scene.append(m);}).wait(200)
    .move(()=>k('new'),380).do(()=>{k('new').classList.add('h');m.append(el('<div class="menu0"><p data-k="dir">폴더</p><p>바로 가기</p><p>텍스트 문서</p></div>'));}).wait(150)
    .move(()=>k('dir'),380).do(()=>k('dir').classList.add('h')).click()
    .do(()=>{m.remove();d=add('새 폴더');nm().classList.add('edit','caret');}).wait(280)
    .go(name.length*80,p=>{nm().textContent=name.slice(0,Math.round(p*name.length));}).wait(220)
    .do(()=>{nm().className='nm';nm().textContent=name;d.dataset.n=name;}).wait(120);
}
function pick(tl,X,a,b,ms=650){
  let n,p,q;
  tl.move(()=>{const c=at(X.at(a),0,0);return{x:c.x-4,y:c.y-3};},480).go(ms,(k,first)=>{
    if(first){p={...mouse.pos};q=at(X.at(b),1,1);n=el('<i class="band"></i>');scene.append(n);}
    const x=lerp(p.x,q.x-3,k),y=lerp(p.y,q.y-3,k);mouse.set(x,y);
    Object.assign(n.style,{left:p.x+'px',top:p.y+'px',width:x-p.x+'px',height:y-p.y+'px'});
    $$('.fi',X.F).forEach(d=>{const c=at(d);d.classList.toggle('sel',c.x<x&&c.y<y);});X.count();
    if(k===1)n.remove();
  },ease).wait(180);
}
const pile=(a,to)=>el(`<div class="ghost"><div class="st">${a.slice(0,3).reverse().map(icon).join('')}</div><b>${a.length}</b><span>→ ${to}(으)로 이동</span></div>`);
const drag=(tl,from,g,to,drop,ms=850)=>tl.move(from,360).do(()=>mouse.carry(g())).wait(120).move(to,ms).wait(260).do(()=>{mouse.carry(null);drop();}).wait(380);

/* ==================== 에이전트 창 ==================== */
function agent({slim=false,folder=WORK}={}){
  const n=el(`<section class="win fill agent"><header class="tb">${I.app}<span class="t">동아리 사업비 정산</span>${CTL}</header><div class="ab"><div class="chat"><div class="log"></div><div class="ask"><div class="txt"></div><div class="ft"><span class="chip">${I.folder}<span></span></span><i class="send"></i></div></div></div>${slim?'':'<div class="view"><div class="tabs"></div><div class="vb"></div></div>'}</div></section>`);
  const log=$('.log',n),txt=$('.txt',n),send=$('.send',n),chip=$('.chip',n);let work=false;
  const A={el:n,chat:$('.chat',n),askBox:$('.ask',n),chip,
    down(){log.scrollTop=1e6;},
    put(h){const d=el(h);log.append(d);A.down();return d;},
    folder(f){chip.classList.toggle('new',!f);$('span',chip).textContent=f||'폴더 연결';},
    btn(){send.innerHTML=work?I.stop:I.up;send.classList.toggle('idle',!work&&txt.classList.contains('none'));},
    busy(b){work=b;A.btn();},
    type(s){txt.textContent=s||'추가로 요청할 내용 입력';txt.classList.toggle('none',!s);txt.classList.toggle('caret',!!s);A.btn();A.down();},
    say(s){return A.put(`<p class="say">${esc(s)}</p>`);},
    line(v,s,on=false){const d=A.put('<div class="ln"><b></b><span></span></div>'),o={set(v,s,on=false){$('b',d).textContent=v;$('span',d).textContent=s;d.classList.toggle('on',on);A.down();}};o.set(v,s,on);return o;},
    me(s,cp){
      A.put(`<div class="me${cp?'':' s'}">${esc(s)}</div>`);if(!cp)return;
      A.put(`<button class="copy">${I.copy}<span>복사</span></button>`).onclick=e=>copy(e.currentTarget,s);
    },
    quote(s,from){A.put(`<blockquote class="quote">${esc(s)}<small>${esc(from)}</small></blockquote>`);},
    tabs(a,k=0){$('.tabs',n).innerHTML=a.map((t,i)=>`<span${i===k?' class="on"':''}>${esc(t)}</span>`).join('');},
    view(h){const v=$('.vb',n);v.innerHTML=h;return v;}};
  A.folder(folder);A.type('');return A;
}
async function copy(b,s){
  let ok=true;
  try{await navigator.clipboard.writeText(s);}
  catch{const t=el('<textarea style="position:fixed;opacity:0"></textarea>');t.value=s;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove();}
  const l=$('span',b);l.textContent=ok?'복사했습니다':'문장을 끌어서 복사해 주세요';setTimeout(()=>{l.textContent='복사';},1800);
}
function talk(tl,A,s,gap=260){
  const w=s.split(' ');let p;
  return tl.go(clamp(w.length*55,250,1000),(q,first)=>{if(first)p=A.say('');p.textContent=w.slice(0,Math.max(1,Math.round(q*w.length))).join(' ');A.down();}).wait(gap);
}
function ask(tl,A,i){
  const s=PROMPTS[i];
  return tl.go(clamp(s.length*13,1400,3000),p=>A.type(s.slice(0,Math.round(p*s.length)))).wait(380).do(()=>{A.type('');A.me(s,true);A.busy(true);}).wait(450);
}
const split=(a,b)=>{const d=el('<div class="split"></div>');d.append(a,b);return d;};
const RT=(list,blank)=>`<table class="rt"><colgroup><col style="width:12%"><col style="width:21.500%"><col><col style="width:16%"><col style="width:16%"></colgroup><thead><tr><th>거래일</th><th>구입처</th><th>품목</th><th>거래번호</th><th class="r">금액</th></tr></thead><tbody>${list.map(r=>`<tr><td>${r.date.slice(5)}</td><td>${r.store}</td><td>${r.item}</td><td>${r.ref}</td><td class="r">${r.amount==null?'':won(r.amount)}</td></tr>`).join('')}${'<tr><td></td><td></td><td></td><td></td><td class="r"></td></tr>'.repeat(blank)}</tbody></table>`;
const cellsRT=r=>({store:[[1,r.store]],when:[[0,r.date.slice(5)],[3,r.ref]],item:[[2,r.item]],total:[[4,r.amount==null?'':won(r.amount)]]});
const treeHTML=(list=FIRST15)=>`<div class="tree"><h3>${I.folder}${WORK}</h3>${[[PLAN,'운영계획서'],[XF.blank,'제출 양식'],[HF.blank,'제출 양식']].map(([f,t])=>`<p>${icon(f)}${esc(f)}<span>${t}</span></p>`).join('')}<p>${I.folder}영수증<span>사진 ${list.length}장</span></p><div class="thumbs">${list.map(r=>img(r.file,r.file)).join('')}</div></div>`;
const planHTML=()=>`<div class="plan"><h3>2026학년도 STEAM 동아리 운영계획서</h3><h4>01 운영 개요</h4><p>학생들이 센서와 모터를 활용해 학교생활의 불편을 줄일 시제품을 만든다.</p><p data-k="period"><b>사업 기간</b>2026년 4월 1일부터 11월 30일까지</p><p><b>교부 예산</b>${won(TOTAL)}원</p><h4>02 항목별 예산과 사용 범위</h4>${Object.entries({'재료비':'센서, 모터, 회로 기판, 목재, 아크릴판, 필라멘트 등','도서구입비':'전자회로와 제품 설계 수업에 사용할 도서','인쇄비':'탐구 노트, 발표 패널, 전시 포스터와 작품 설명 카드'}).map(([k,t])=>`<p data-k="budget"><b>${k}</b><b>${won(BUD[k])}원</b>${t}</p>`).join('')}<h4>03 지출 증빙과 정산 기준</h4><p>사업 기간과 예산 항목에 맞는 지출만 반영한다.</p><p>${RULE.same}</p><p>${RULE.out}</p><p>금액이 불분명하거나 계획에 없는 지출은 확인할 때까지 합계에 넣지 않는다.</p></div>`;
const RULE={same:'구입처와 거래번호가 같으면 일자와 금액도 대조해 같은 거래를 한 번만 반영한다.',out:'중복 사진과 기간 밖의 거래는 제외하고 사유를 남긴다.'};

/* ==================== 엑셀 창 ==================== */
const LC={B:['증빙 번호',.8],C:['지출 일자',1.05],D:['구입처',1.12],E:['품목',1.75],F:['예산 항목',.96],G:['금액(원)',.92],H:['처리',.62],I:['거래번호',.86],J:['원본 파일명',2.4],K:['검토 사유',1.62]};
const LMODE={half:'BCDEGHI',split:'BCDEFGHIK',full:'BCDEFGHIJK'},CA={B:'m',C:'m',G:'r',H:'m',I:'m'};
const cellsOf=e=>({B:e.no?pad(e.no):'',C:e.r.date,D:e.r.store,E:e.r.item,F:e.r.category||'',G:e.r.amount==null?'':won(e.r.amount),H:e.v,I:e.r.ref,J:e.r.file,K:e.why});
function sumCells(st){
  const s=sums(st),o={};let r=8;
  for(const k in BUD){const c=s.cat[k];Object.assign(o,{['B'+r]:k,['C'+r]:won(BUD[k]),['D'+r]:won(c.sum),['E'+r]:won(BUD[k]-c.sum),['F'+r]:pct(c.sum/BUD[k]),['G'+r]:String(c.n)});r++;}
  return Object.assign(o,{B11:'합계',C11:won(TOTAL),D11:won(s.sum),E11:won(s.bal),F11:pct(s.sum/TOTAL),G11:String(s.ok),B16:s.photos+'장',C16:s.ok+'장',D16:s.out+'장',E16:s.hold+'장'});
}
const CHANGED=(()=>{const a=sumCells('before'),b=sumCells('final');return Object.keys(b).filter(k=>a[k]!==b[k]);})();
const FX={C11:'=SUM(C8:C10)',D11:'=SUM(D8:D10)',E11:'=SUM(E8:E10)',F11:'=IFERROR(D11/C11,"n.a.")',G11:'=SUM(G8:G10)',B16:'=COUNTA(증빙대장!$J$6:$J$21)'};
for(const r of[8,9,10])Object.assign(FX,{['D'+r]:`=SUMIFS(증빙대장!$G$6:$G$21,증빙대장!$F$6:$F$21,B${r},증빙대장!$H$6:$H$21,"반영")`,['E'+r]:`=C${r}-D${r}`,['F'+r]:`=IFERROR(D${r}/C${r},"n.a.")`,['G'+r]:`=COUNTIFS(증빙대장!$F$6:$F$21,B${r},증빙대장!$H$6:$H$21,"반영")`});
for(const c of'CDE')FX[c+16]=`=COUNTIF(증빙대장!$H$6:$H$21,${c}15)`;
class Excel{
  constructor(o){
    Object.assign(this,{stage:'blank',sheet:'led',mode:'split',hl:false,link:false,max:false},o);
    this.rows=ledger(this.stage);
    this.el=el(`<section class="win fill xl"><header class="tb"><span class="t"></span>${this.max?CTLM:CTL}</header><div class="mn"><span>파일</span><b>홈</b><span>삽입</span><span>페이지 레이아웃</span><span>수식</span><span>데이터</span><span>검토</span><span>보기</span></div><div class="fx"><b></b><i>fx</i><span></span></div><div class="grid"></div><div class="sheets" data-hit><button data-sheet="sum">정산보고서</button><button data-sheet="led">증빙대장</button></div></section>`);
    this.g=$('.grid',this.el);this.title(XF[this.stage]);
    $('.sheets',this.el).onclick=e=>{const b=e.target.closest('button');if(b)(this.onSheet||(s=>this.go(s)))(b.dataset.sheet);};
    this.go(this.sheet);
  }
  title(t){$('.t',this.el).textContent=t;}
  go(s,cell){
    this.sheet=s;$$('.sheets button',this.el).forEach(b=>b.classList.toggle('on',b.dataset.sheet===s));
    s==='led'?this.led():this.sum();
    this.c={};$$('[data-a]',this.g).forEach(n=>{this.c[n.dataset.a]=n;});
    if(s==='led')for(let i=0;i<16;i++)this.paint(i);
    this.select(cell||(s==='led'?'B6':'D11'));
  }
  frame(cls,w,rows,body){
    this.g.className='grid '+cls;this.g.style.gridTemplateColumns='36px '+w.map(x=>`minmax(0,${x}fr)`).join(' ');this.g.style.gridTemplateRows=rows;
    this.g.innerHTML='<i class="hd"></i>'+this.cols.map(c=>`<i class="hd">${c}</i>`).join('')+body;
  }
  wide(r,cls,t){return`<i class="hd">${r}</i><div class="c nb ${cls}" style="grid-column:2/-1">${t}</div>`;}
  led(){
    const W=this.wide;this.cols=[...LMODE[this.mode]];
    let h=W('','','')+W(2,'t1','영수증별 처리 내역 (연수용 가상 자료)')+W(3,'t2','증빙대장')+W('','','')+'<i class="hd">5</i>'+this.cols.map(c=>`<div class="c th">${LC[c][0]}</div>`).join('');
    for(let r=6;r<22;r++)h+=`<i class="hd">${r}</i>`+this.cols.map(c=>`<div class="c ${CA[c]||''}${r%2?' bd':''}" data-a="${c+r}"></div>`).join('');
    this.frame('led',this.cols.map(c=>LC[c][1]),'22px 8px 32px 25px 8px 30px repeat(16,minmax(22px,32px))',h);
  }
  sum(){
    const W=this.wide,v=sumCells(this.stage);this.cols=[...'BCDEFG'];
    const row=(r,cls)=>`<i class="hd">${r}</i>`+this.cols.map(c=>c+r in v?`<div class="c ${c==='B'&&r<16?'':'r'} ${cls}${c==='C'&&r<11?' bg':''}${this.hl&&CHANGED.includes(c+r)?' y':''}" data-a="${c+r}">${v[c+r]}</div>`:'<div class="c nb"></div>').join('');
    const head=(r,a)=>`<i class="hd">${r}</i>`+a.map(t=>`<div class="c th">${t}</div>`).join('')+'<div class="c nb"></div>'.repeat(6-a.length);
    this.frame('sum',[1.25,1.2,1.2,1.15,.9,1],'22px 10px 40px 30px 10px 32px 10px 34px repeat(4,minmax(30px,42px)) 10px 32px 10px 34px minmax(30px,42px) 10px 28px 28px',
      W('','','')+W(2,'t1','2026 STEAM 동아리 운영비 정산 (연수용 가상 자료)')+
      '<i class="hd">3</i><div class="c nb t2" style="grid-column:2/4">정산보고서</div><div class="c nb" style="grid-column:4/6">2026. 4. 1. ~ 11. 30.</div><div class="c nb r nt" style="grid-column:6/8">금액 단위 원</div>'+
      W('','','')+W(5,'sec','01 항목별 집행 현황')+W('','','')+head(7,['예산 항목','예산액','집행액','잔액','집행률','반영 건수'])+row(8,'')+row(9,'')+row(10,'')+row(11,'tt')+
      W('','','')+W(13,'sec','02 영수증 사진 검토 현황')+W('','','')+head(15,['전체 사진','반영','제외','보류'])+row(16,'')+W('','','')+
      W(18,'nt','제외와 보류 사유는 증빙대장에 기록합니다. 보류 건은 확인할 때까지 집행액에서 뺍니다.')+
      (this.mode==='half'?'':W(20,'nt','예산은 동아리 운영계획서의 항목별 금액을 따릅니다. 지출 내역은 영수증 원본 파일명으로 대조할 수 있습니다.')));
  }
  paint(i){
    if(this.sheet!=='led')return;
    const e=this.rows[i],t=e?cellsOf(e):{};
    for(const c of this.cols){
      const n=this.c[c+(i+6)];n.classList.remove('out','hold','y');
      if(c==='B'&&e&&e.no&&this.link)n.innerHTML=`<button class="lk" data-no="${e.no}" aria-label="증빙 ${e.no}번 한글 쪽 보기">${t.B}</button>`;else n.textContent=t[c]||'';
      if(c==='H'&&e&&e.v!=='반영')n.classList.add(e.v==='제외'?'out':'hold');
      if(this.hl&&e&&e.r===LATE)n.classList.add('y');
    }
  }
  select(a,fx){
    if(this.cur)this.cur.classList.remove('sel');
    this.cur=this.c[a];if(this.cur)this.cur.classList.add('sel');
    $('.fx b',this.el).textContent=a;$('.fx span',this.el).textContent=fx??(this.sheet==='sum'&&FX[a])??'';
    if(fx===undefined&&!(this.sheet==='sum'&&FX[a])&&this.cur)$('.fx span',this.el).textContent=this.cur.textContent;
  }
  typeRow(tl,i,e,ms){
    const t=cellsOf(e),r=i+6;
    return tl.go(ms,p=>{
      if(p===1){this.rows[i]=e;this.paint(i);if(this.sheet==='led')this.select((e.why&&this.c['K'+r]?'K':'I')+r);return;}
      if(this.sheet!=='led')return;
      const cs=this.cols.filter(c=>t[c]);let n=Math.round(p*cs.reduce((a,c)=>a+t[c].length,0));
      for(const c of cs){const m=clamp(n,0,t[c].length);n-=t[c].length;if(m)this.c[c+r].textContent=t[c].slice(0,m);if(n<=0){this.select(c+r,t[c].slice(0,m));break;}}
    });
  }
}

/* ==================== 한글 창 ==================== */
const G=(d,x='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="#3f4a54" stroke-width="1.4">${x}<path d="${d}"/></svg>`;
const RIB=[
  ['그림',G('M3 17l5-6 4 4 3-3 6 6','<path d="M2.500 4.500h19v15h-19z" fill="#d9ecfb"/><circle cx="8" cy="8.500" r="1.800" fill="#f2b233" stroke="none"/>')],
  ['표',G('M2.500 9.500h19M2.500 14.500h19M9 5v14.500M15.500 5v14.500','<path d="M2.500 4.500h19v15h-19z" fill="#fff"/><path d="M2.500 4.500h19v4h-19z" fill="#2f6fb5"/>')],
  ['차트',G('M2.500 20.500h19','<path d="M4.500 12h3.500v8h-3.500zM10.500 5h3.500v15h-3.500zM16.500 9h3.500v11h-3.500z" fill="#2f7fd0" stroke="none"/>')],
  ['글맵시',G('M2.500 5.500l19-2v15l-19 2z','<text x="12" y="16" font-size="9" font-weight="700" fill="#2166ab" stroke="none" text-anchor="middle">가나</text>')],
  ['수식',G('M3 13l2.500-1 3 7 4-15h9','<text x="13" y="17.500" font-size="11" fill="#3f4a54" stroke="none" font-style="normal">x</text>')],0,
  ['누름틀',G('M6 4H3v16h3M18 4h3v16h-3M9.500 6.500h5M9.500 17.500h5M12 6.500v11').replace('#3f4a54','#c23b2c')],0,
  ['각주',G('M7 7h10M7 10h10','<path d="M4.500 2.500h15v19h-15z" fill="#fff"/><path d="M5 14.500h14v6.500H5z" fill="#4d9a63" stroke="none"/>')],
  ['미주',G('M10 8h7M10 11h7M10 14h7','<path d="M3.500 2.500h13v17h-13z" fill="#fff"/><path d="M7.500 5h13v17h-13z" fill="#e8f2ea"/>')],
  ['메모',G('M15 20.500v-5h6','<path d="M3 3.500h18v12l-6 5H3z" fill="#f6cf5b"/>')],0,
  ['책갈피',G('M5 2.500h14v19H5z','<path d="M9 3h6v9l-3-2.500L9 12z" fill="#2f6fb5" stroke="none"/>')],
  ['하이퍼링크',G('M2.500 12h19M12 2.500c-7 6-7 13 0 19M12 2.500c7 6 7 13 0 19','<circle cx="12" cy="12" r="9.500"/>')],
  ['문자표',G('M5 5l14 14M19 5L5 19','<circle cx="12" cy="4.500" r="1.300" fill="#3f4a54"/><circle cx="12" cy="19.500" r="1.300" fill="#3f4a54"/><circle cx="4.500" cy="12" r="1.300" fill="#3f4a54"/><circle cx="19.500" cy="12" r="1.300" fill="#3f4a54"/>')]];
const SHAPES='<svg viewBox="0 0 88 40" fill="none" stroke="#4b5560"><path d="M3 4h12v9H3zM25 4h12v9H25zM71 4l12 10M3 24c3-8 9-8 12 0M27 20h11l-2 7H25zM49 27c3-10 8 2 13-7M71 19l12 10M5 32l9 7M27 32l9 7M49 33h6v5h7M71 33h6v5h7"/><circle cx="55" cy="8.500" r="5"/></svg>';
const FMT=['M4 1.500h6l3 3v10H4z','M1.500 4h5l1.500 2h6.500v7.500h-13z','M2 2h10l2 2v10H2zM4.500 2v4h6V2M4.500 14v-5h7v5','M4 6V2h8v4M2 6h12v6H2zM4 10h8v4.500H4z','M5.500 3L2.500 6l3 3M2.500 6h7a3.500 3.500 0 0 1 0 7H7'].map(d=>line(d)).join('');
const FIELDS=[['date','지출 일자'],['store','구입처'],['amount','금액'],['category','예산 항목'],['item','품목'],['ref','거래번호']];
const newPage=()=>el(`<article class="pg"><p class="s">2026 STEAM 동아리 / 연수용 가상 자료</p><h3><span>지출 증빙자료</span><span data-w="no">증빙 번호 <b class="e" data-f="no"></b></span></h3><dl>${FIELDS.map(([f,t])=>`<div><dt>${t}</dt><dd data-f="${f}"></dd></div>`).join('')}</dl><div class="slot"><span>영수증 사진을 이곳에 넣으세요.</span><small>원본 비율을 유지하고 결제금액이 보이게 배치합니다.</small></div><p class="src">엑셀의 반영 순서에 따라 한 쪽에 한 건씩 작성합니다.</p><p class="tot"><span>총 반영 건수 <b class="e" data-f="cnt"></b></span><span>집행액 <b class="e" data-f="sum"></b></span><span>잔액 <b class="e" data-f="bal"></b></span></p></article>`);
const pf=(p,f)=>$(`[data-f=${f}]`,p),pageText=d=>({no:pad(d.no),date:d.r.date,store:d.r.store,amount:won(d.r.amount)+'원',category:d.r.category,item:d.r.item,ref:d.r.ref});
function typeText(p,d,q){
  const t=pageText(d),ks=Object.keys(t);let n=Math.round(q*ks.reduce((a,k)=>a+t[k].length,0));
  for(const k of ks){const m=clamp(n,0,t[k].length),b=pf(p,k);n-=t[k].length;b.textContent=t[k].slice(0,m);b.classList.toggle('e',!m&&k==='no');b.classList.toggle('caret',q<1&&n<=0&&m>0&&n>-t[k].length);}
}
function putPhoto(p,d){const s=$('.slot',p);s.classList.add('f');s.innerHTML=img(d.r.file,`${d.r.store} 영수증 사진`);}
function putTail(p,d){
  const s=sums(d.st),v={cnt:s.ok+'건',sum:won(s.sum)+'원',bal:won(s.bal)+'원'};
  $('.src',p).textContent=`원본 파일 ${d.r.file}`;
  for(const k in v){const b=pf(p,k);b.textContent=v[k];b.className=d.st==='final'?'chg':'';}
}
function fullPage(d){
  const p=newPage();typeText(p,d,1);putPhoto(p,d);putTail(p,d);
  if(d.r===LATE)[$('[data-w=no]',p),...$$('dd',p)].forEach(n=>n.classList.add('chg'));
  return p;
}
const pagesOf=st=>ledger(st).filter(e=>e.no).map(e=>({no:e.no,r:e.r,st}));
class Hwp{
  constructor(o){
    Object.assign(this,{file:'',scroll:0,zoom:0,pages:[],step:1,max:false},o);
    this.el=el(`<section class="win fill hw"><header class="tb"><svg viewBox="0 0 22 22"><path d="M1 1h10v10H1zM11 11h10v10H11z" fill="#1b63c4"/><path d="M11 1h10v10H11zM1 11h10v10H1z" fill="#6fa8ea"/></svg><span class="t"></span><span class="login">로그인</span>${this.max?CTLM:CTL}</header><div class="mn">${['파일','편집','보기','입력','서식','쪽','보안','검토','도구'].map(t=>`<span${t==='입력'?' class="on"':''}>${t}</span>`).join('')}</div><div class="rib"><div class="sh">${SHAPES}</div>${RIB.map(r=>r?`<div>${r[1]}${r[0]}</div>`:'<div class="sp"></div>').join('')}</div><div class="fmt">${FMT}<span class="sl">바탕글</span><span class="sl">대표</span><span class="sl" style="min-width:104px">함초롬돋움</span><span class="sl">10.0 pt</span><b>가</b><u>가</u><s>가</s><span style="border-bottom:3px solid #c9211a;line-height:1.1">가</span>${line('M2 3.500h12M2 8h12M2 12.500h12')}${line('M2 3.500h12M2 8h8M2 12.500h12')}${line('M2 3.500h12M4 8h8M2 12.500h12')}</div><div class="hr"><div>${Array.from({length:15},(_,i)=>`<i style="left:${7.2+(i+1)*5.71}%">${i+1}</i>`).join('')}</div></div><div class="hb"><div class="vr">${Array.from({length:16},(_,i)=>`<i>${i+1}</i>`).join('')}</div><div class="area"></div><div class="sbv" data-hit><i></i><button data-d="-1" style="bottom:22px" aria-label="이전 쪽">${line('M4 10l4-4 4 4')}</button><button data-d="1" style="bottom:0" aria-label="다음 쪽">${line('M4 6l4 4 4-4')}</button></div></div><div class="dt"><span>‹</span><span>›</span><b></b><span>+</span></div><div class="sts"><b class="pn"></b><span>1단</span><span>1줄</span><span>1칸</span><span>문자 입력</span><span>1/1 구역</span><span>삽입</span><em>변경 내용 [기록 중지]</em><span class="z"><u></u><span></span></span></div></section>`);
    this.area=$('.area',this.el);this.title(this.file,true);
    this.area.addEventListener('wheel',e=>this.to(this.scroll+e.deltaY/S),{passive:true});
    $('.sbv',this.el).onclick=e=>{const b=e.target.closest('button');if(b)this.page(this.now()+ +b.dataset.d);};
    LIVE.push(this);
  }
  title(f,saved){$('.t',this.el).textContent=`${f} - 한글`;const b=$('.dt b',this.el);b.textContent=f;b.classList.toggle('un',!saved);}
  add(p){this.pages.push(p);this.area.append(p);this.layout();return p;}
  fill(ps){this.pages.push(...ps);this.area.append(...ps);this.layout();}
  now(){return Math.round(this.scroll/this.step)+1;}
  page(n){this.to((clamp(n,1,this.pages.length)-1)*this.step);}
  to(y){this.scroll=y;this.layout();}
  layout(){
    const W=this.area.clientWidth,H=this.area.clientHeight,n=this.pages.length;if(!W||!n)return;
    const k=clamp((H-20)/500,.6,1.35),step=this.step=707*k+18,z=this.zoom;
    this.scroll=clamp(this.scroll,0,(n-1)*step);
    const c=6,g=14,gw=Math.min((W-40-g*(c-1))/c,(H-34-g)/2/1.414),gk=gw/500,gx=(W-gw*c-g*(c-1))/2,x0=(W-500*k)/2;
    this.pages.forEach((p,i)=>{
      const x=lerp(x0,gx+i%c*(gw+g),z),y=lerp(8+i*step-this.scroll,16+Math.floor(i/c)*(gw*1.414+g),z),s=lerp(k,gk,z);
      p.style.transform=`translate(${x}px,${y}px) scale(${s})`;p.style.visibility=y>H||y+707*s<0?'hidden':'';
    });
    const r=$('.hr div',this.el);r.style.left=18+lerp(x0,gx,z)+'px';r.style.width=lerp(500*k,gw,z)+'px';this.el.classList.toggle('far',z>.3);
    $('.pn',this.el).textContent=`${z>.5?1:this.now()}/${n}쪽`;
    $('.z span',this.el).textContent=Math.round(lerp(100,gk/k*100,z))+'%';$('.z u',this.el).style.setProperty('--z',lerp(.6,.25,z));
    const th=Math.max(26,(H-60)/n),b=$('.sbv i',this.el);b.style.height=(n>1&&z<.5?th:H-60)+'px';b.style.top=8+(n>1&&z<.5?this.scroll/((n-1)*step)*(H-60-th):0)+'px';
  }
}

/* ==================== 장면 ==================== */
function sIntro(tl){
  const n=el('<section class="intro"><div><p>연말 업무 정리, 결산보고서<br>작성하기 힘드시죠?</p><p>별거 아닌데<br>은근히 시간은 소요되고</p><p>보다 간편하게<br>할 수 있는 방법은 없을까요?</p></div><footer>서울공업고등학교 교원 연수<br>미림마이스터고등학교 이대형</footer></section>');
  scene.append(n);tl.wait(500);
  $$('p',n).forEach((p,i,a)=>tl.do(()=>{if(i)a[i-1].classList.remove('now');p.classList.add('in','now');}).wait(i<2?2500:900));
}
/* 에이전트 업무 흐름 4단계. 도입부에서 소개하고, 단계가 바뀔 때마다 제목으로 다시 보여 준다. */
const STAGES=[['설치하기','데스크톱 앱을 내려받아 설치합니다.'],['모으기','필요한 자료만 한 폴더에 모으고, 그 폴더만 열어 줍니다.'],['맡기기','기준과 결과물의 형식, 하지 말아야 할 일까지 알려 줍니다.'],['확인하기','결과를 원본과 대조하고, 부족하면 다시 맡깁니다.']];
function sFlow(tl){
  const n=el(`<section class="intro flow"><div><h1>에이전트 업무 흐름 4단계</h1><ol>${STAGES.map(([t,d],i)=>`<li><i>${i+1}</i><b>${t}</b><span>${d}</span></li>`).join('')}</ol></div></section>`);
  scene.append(n);tl.wait(700);
  $$('li',n).forEach(l=>tl.do(()=>l.classList.add('in')).wait(1100));
}
function title(tl,g){
  const[t,d]=STAGES[g-1],n=el(`<section class="title"><h1><i>${g}</i>단계 ${t}</h1><p>${d}</p></section>`);
  scene.append(n);tl.wait(2800).do(()=>n.classList.add('out')).wait(300).do(()=>n.remove());tl.lead=tl.c;
}
function sInstall(tl){
  const D=desk(DESK),P=agent({folder:'업무 폴더'});let d,s;
  P.me('이 폴더의 자료로 할 일을 정리해 줘.',true);P.line('읽음','회의록 12월.hwpx');P.line('읽음','동아리 명단.xlsx');P.say('세 가지 할 일이 있습니다.');P.tabs(['업무 폴더']);
  P.view(`<div class="tree">${['회의록 12월.hwpx','동아리 명단.xlsx','급식표 12월.pdf'].map(f=>`<p>${icon(f)}${f}</p>`).join('')}</div>`);
  const b=D.put(el(`<section class="win br" ${place(150,20,1120,560)}><header class="tb"><span class="btab">에이전트 내려받기</span><span class="t"></span>${CTL}</header><div class="nav">${I.back}${I.fwd}${I.rel}<div class="path">agent.example/download</div></div><div class="page"><div><h2>데스크톱 에이전트</h2><p>내 컴퓨터의 폴더를 연결해 파일 작업을 맡기는 프로그램입니다.</p><span class="dlb">Windows용 내려받기</span><small>설치 파일 128MB</small></div><div class="prev"></div></div></section>`));
  $('.prev',b).append(P.el);D.app('web').classList.add('on');mouse.show(620,520);
  const q=(c,r)=>()=>$(c,r());
  tl.wait(700).move(q('.dlb',()=>b),800).do(()=>$('.dlb',b).classList.add('dn')).click()
    .do(()=>{$('.dlb',b).classList.remove('dn');d=el('<div class="dlp"><b>에이전트_설치.exe</b><div class="pbar"><i></i></div><span></span></div>');$('.page',b).append(d);}).wait(200)
    .go(1700,p=>{$('.pbar i',d).style.width=p*100+'%';$('span',d).textContent=`${Math.round(p*128)}MB / 128MB`;})
    .do(()=>{$('.pbar',d).remove();$('span',d).className='lnk';$('span',d).textContent='파일 열기';}).wait(350)
    .move(q('.lnk',()=>d),700).click()
    .do(()=>{s=D.put(el(`<section class="win setup" ${place(420,160,540,290)}><header class="tb">${I.app}<span class="t">에이전트 설치</span>${CTL}</header><div class="in"><h3>설치할 위치</h3><div class="fld">C:\\Program Files\\Agent</div><p>필요한 공간 412MB</p></div><div class="btns"><span class="bt">취소</span><span class="bt p">설치</span></div></section>`));}).wait(650)
    .move(q('.p',()=>s),600).click()
    .do(()=>{$('.in',s).innerHTML='<h3>설치하고 있습니다</h3><div class="pbar"><i></i></div><p></p>';$('.p',s).style.visibility='hidden';})
    .go(2000,p=>{$('.pbar i',s).style.width=p*100+'%';$('.in p',s).textContent=`파일 복사 ${Math.round(p*100)}%`;})
    .do(()=>{$('.in',s).innerHTML='<h3>설치를 마쳤습니다</h3><p>바탕 화면에 바로 가기를 만들었습니다.</p>';$('.p',s).style.visibility='';$('.p',s).textContent='마침';$('.bt',s).style.visibility='hidden';}).wait(450)
    .move(q('.p',()=>s),450).click()
    .do(()=>{s.remove();b.remove();D.app('web').classList.remove('on');D.add('에이전트');D.app('dir').after(el(`<span class="ti" data-t="agent">${I.agent}</span>`));}).wait(450)
    .move(()=>at(D.icon('에이전트'),.9,.42),750).do(()=>D.icon('에이전트').classList.add('sel')).wait(500);
}
function sGather(tl){
  const D=desk([...DESK,'에이전트'],['web','dir','agent']),names=FIRST15.map(r=>r.file);let a,b;mouse.show(640,420);tl.k=.8;
  tl.wait(450);newFolder(tl,()=>({x:430,y:210}),D.add,WORK);
  tl.move(()=>D.icon(WORK),600).do(()=>D.icon(WORK).classList.add('sel')).click(2)
    .do(()=>{D.icon(WORK).classList.remove('sel');b=explorer({t:WORK,path:['내 PC','바탕 화면',WORK],x:720,y:84,w:624,h:470,n:4});D.put(b.el);D.app('dir').classList.add('on');}).wait(450)
    .move(()=>D.app('dir'),600).click()
    .do(()=>{a=explorer({t:'다운로드',path:['내 PC','다운로드'],x:112,y:22,w:580,h:572,bar:true});a.set([...DOCS,...names,...OTHERS]);D.put(a.el);}).wait(550);
  pick(tl,{at:n=>a.at(n),get F(){return a.F;},count:()=>a.count()},DOCS[0],DOCS[2],520);
  drag(tl,()=>a.at(DOCS[1]),()=>pile(DOCS,WORK),()=>at(b.F,.5,.42),()=>{b.set(DOCS);a.set([...names,...OTHERS]);});
  newFolder(tl,()=>at(b.F,.42,.66),n=>b.add(n),'영수증');
  pick(tl,{at:n=>a.at(n),get F(){return a.F;},count:()=>a.count()},names[0],names[14],800);
  drag(tl,()=>a.at(names[7]),()=>pile(names,'영수증'),()=>{const d=b.at('영수증');return at(d,.55,.5);},()=>{a.set(OTHERS);const d=b.at('영수증');d.classList.remove('sel');$('.ic',d).innerHTML=I.photos;},950);
  tl.move(()=>({x:1120,y:500}),600).wait(300);
}
function sConnect(tl){
  const D=desk([...DESK,'에이전트',WORK],['web','dir','agent']);let A,g;mouse.show(560,380);
  tl.wait(400).move(()=>D.icon('에이전트'),700).do(()=>D.icon('에이전트').classList.add('sel')).click(2)
    .do(()=>{A=agent({folder:''});A.tabs(['파일']);A.view('<p class="none0">폴더를 연결하면 파일이 이곳에 보입니다.</p>');A.el.classList.add('over');scene.append(A.el);}).wait(700)
    .move(()=>A.chip,750).click()
    .do(()=>{g=el(`<section class="win dlg" ${place(470,120,600,400)}><header class="tb"><span class="t">폴더 선택</span>${CTL}</header><div class="nav">${I.back}${I.fwd}${I.upd}<div class="path">내 PC<b>›</b>바탕 화면</div></div><div class="row"><div class="side"><p class="on">바탕 화면</p><p>다운로드</p><p>문서</p></div><div class="files" style="--n:3;--th:84px">${['2026 학급',WORK].map(n=>`<div class="fi" data-n="${n}"><div class="ic">${I.folder}</div><span class="nm">${n}</span></div>`).join('')}</div></div><div class="btns"><span class="bt p">폴더 선택</span><span class="bt">취소</span></div></section>`);scene.append(g);}).wait(550)
    .move(()=>$(`[data-n="${WORK}"]`,g),600).do(()=>$(`[data-n="${WORK}"]`,g).classList.add('sel')).click()
    .move(()=>$('.p',g),550).click()
    .do(()=>{g.remove();A.folder(WORK);}).wait(500).do(()=>mouse.hide());
  let l;
  tl.go(clamp(PROMPTS[0].length*13,1400,3000),p=>A.type(PROMPTS[0].slice(0,Math.round(p*PROMPTS[0].length)))).wait(380)
    .do(()=>{A.type('');A.me(PROMPTS[0],true);A.busy(true);}).wait(450)
    .do(()=>{l=A.line('읽는 중',WORK,true);}).wait(500).do(()=>{l.set('읽음',WORK);A.tabs(['파일']);A.view(treeHTML());$('.thumbs').style.visibility='hidden';}).wait(400)
    .do(()=>{l=A.line('읽는 중',WORK+'/영수증',true);}).wait(450).do(()=>{l.set('읽음',WORK+'/영수증');$('.thumbs').style.visibility='';}).wait(400);
  let p;const s=`운영계획서 1개, 제출 양식 2개, 영수증 사진 ${FIRST15.length}장이 있습니다. 파일은 수정하지 않았습니다.`,w=s.split(' ');
  tl.go(700,(q,first)=>{if(first)p=A.say('');p.textContent=w.slice(0,Math.max(1,Math.round(q*w.length))).join(' ');A.down();}).do(()=>A.busy(false)).wait(200);
}
function sRead(tl){
  const A=agent();scene.append(A.el);A.tabs(['파일']);A.view(treeHTML());A.say(`운영계획서 1개, 제출 양식 2개, 영수증 사진 ${FIRST15.length}장이 있습니다.`);
  let l,fig,rows;const mark=k=>$$(`[data-k=${k}]`,A.el).forEach(n=>n.classList.add('bxo'));
  tl.wait(400);ask(tl,A,1);talk(tl,A,'계획서부터 확인하고 사진을 차례로 읽겠습니다.');
  tl.do(()=>{l=A.line('읽는 중',PLAN,true);A.tabs([PLAN]);A.view(planHTML());}).wait(600).do(()=>mark('period')).wait(700).do(()=>mark('budget')).wait(1100).do(()=>l.set('읽음',PLAN))
    .do(()=>{const v=A.view(`<div class="rd"><figure class="ph"></figure>${RT([],FIRST15.length)}</div>`);fig=$('.ph',v);rows=$$('tbody tr',v);});
  FIRST15.forEach((r,i)=>{
    const t=[430,260,190][i]||0,fill=cellsRT(r);
    const show=k=>{fig.insertAdjacentHTML('beforeend',box(r,k));fill[k].forEach(([c,s])=>{rows[i].children[c].textContent=s;});};
    tl.do(()=>{l=A.line('읽는 중',`영수증/${r.file} (${i+1}/${FIRST15.length})`,true);A.tabs(['영수증/'+r.file,PLAN]);fig.innerHTML=img(r.file,`${r.store} 영수증 사진`);rows[i].classList.add('on');}).wait(t?320:130);
    if(t)Object.keys(fill).forEach(k=>tl.do(()=>show(k)).wait(t));else tl.do(()=>Object.keys(fill).forEach(show)).wait(r===BLUR?900:260);
    tl.do(()=>{l.set('읽음','영수증/'+r.file);if(r===BLUR)A.line('비움','금액이 흐려서 읽을 수 없음');rows[i].classList.remove('on');});
  });
  tl.do(()=>A.busy(false)).wait(1700);
}
let askA=null;
function question(A){
  A.askBox.hidden=true;
  const q=el(`<div class="q" role="group" aria-label="두 번째 사진 처리"><h3>두 번째 사진을 어떻게 처리할까요?</h3>${[['반영','정산서에 넣기'],['제외','빼고 사유 적기'],['보류','확인할 때까지 빼 두기']].map(([v,t],i)=>`<button data-v="${v}"><i>${i+1}</i><b>${v}</b><span>${t}</span></button>`).join('')}</div>`);
  q.onclick=e=>{const b=e.target.closest('button');if(b)answer(b.dataset.v);};A.chat.append(q);A.down();
}
function sAsk(tl){
  const A=askA=agent(),s=sums('before');scene.append(A.el);A.tabs([`확인할 사진 1/${HOLD.length}`]);
  const v=A.view(`<div class="two">${[TWIN,DUP].map(r=>`<figure><h4>${r.file}</h4>${photo(r)}</figure>`).join('')}</div>`);
  tl.do(()=>A.line('읽음',`영수증 사진 ${s.photos}장`)).wait(250);
  talk(tl,A,`${s.photos}장을 모두 읽었습니다. ${s.ok}장은 계획서 기준에 맞고, ${HOLD.length}장은 선생님 확인이 필요합니다.`,350);
  talk(tl,A,'먼저 이 두 장입니다. 파일 이름은 다르지만 구입처, 거래일, 거래번호, 금액이 모두 같습니다.',200);
  tl.do(()=>$$('.ph',v).forEach((f,i)=>f.insertAdjacentHTML('beforeend',box([TWIN,DUP][i],'when')))).wait(500).do(()=>question(A)).wait(100);
}
function answer(v){
  if(!STEPS[idx].choice)return;
  if(playing)skip();
  if(v==='제외'){start(idx+1);return;}
  const A=askA,tl=T=new TL();$('.q',A.el).remove();A.askBox.hidden=false;A.busy(true);
  tl.do(()=>A.me(v,false)).wait(400);talk(tl,A,'계획서에는 이렇게 적혀 있습니다.',150);
  if(v==='반영'){
    tl.do(()=>A.quote(RULE.same,'운영계획서 03 지출 증빙과 정산 기준')).wait(700);
    talk(tl,A,`두 장을 모두 반영하면 같은 ${won(DUP.amount)}원이 두 번 들어갑니다. 다시 골라 주세요.`,200);
  }else{
    tl.do(()=>A.quote(RULE.out,'운영계획서 03 지출 증빙과 정산 기준')).wait(700);
    talk(tl,A,'거래번호와 금액이 모두 읽혀서 더 확인할 것이 없습니다. 다시 골라 주세요.',200);
  }
  tl.do(()=>{A.busy(false);question(A);}).seal();playing=true;born=performance.now();paintBar();
}
function sRest(tl){
  const A=agent(),rest=HOLD.slice(1),s=sums('before');scene.append(A.el);A.busy(true);A.me('제외',false);
  A.tabs([`확인할 사진 2~${HOLD.length}/${HOLD.length}`]);
  const v=A.view(`<div class="three">${rest.map(r=>`<figure style="visibility:hidden"><h4>${r.file}</h4>${photo(r)}<span class="bdg ${VERDICT[r.status]==='제외'?'out':'hold'}">${VERDICT[r.status]}</span><p></p></figure>`).join('')}</div>`),f=$$('.three>figure',v);
  const why=['3월 24일 거래입니다. 사업 기간은 4월 1일부터입니다.','금액이 흐려서 읽을 수 없습니다.','간식비는 계획서 예산 항목에 없습니다.'],where=['when','total','item'];
  tl.wait(300);talk(tl,A,'같은 거래이므로 한 번만 반영하고, 이 사진은 제외했습니다.');talk(tl,A,'나머지 3장은 계획서 기준에 맞춰 정리하겠습니다.',300);
  rest.forEach((r,i)=>tl.do(()=>{f[i].style.visibility='';$('.bdg',f[i]).style.visibility='hidden';}).wait(350).do(()=>$('.ph',f[i]).insertAdjacentHTML('beforeend',box(r,where[i]))).wait(500)
    .do(()=>{$('.bdg',f[i]).style.visibility='';$('p',f[i]).textContent=why[i];A.line(VERDICT[r.status],r.file);}).wait(650));
  tl.do(()=>A.put('<div style="height:10px"></div>'));talk(tl,A,`반영 ${s.ok}장, 제외 ${s.out}장, 보류 ${s.hold}장입니다. 바꿀 것이 있으면 말씀해 주세요.`,100);tl.do(()=>A.busy(false));
}
const result=st=>{const s=sums(st);return`반영 ${s.ok}건, 집행액 ${won(s.sum)}원, 잔액 ${won(s.bal)}원`;};
function sExcel(tl){
  const A=agent({slim:true}),x=new Excel({}),L=ledger('before'),s=sums('before');let l;scene.append(split(A.el,x.el));
  A.say(`확인해 주신 대로 ${s.out}장은 제외, ${s.hold}장은 보류로 두었습니다.`);
  tl.wait(500);ask(tl,A,2);talk(tl,A,'양식을 복사해 날짜순으로 적겠습니다.');
  tl.do(()=>{A.line('복사',XF.blank);x.title(XF.before);}).wait(400).do(()=>{l=A.line('작성 중','',true);});
  L.forEach((e,i)=>{tl.do(()=>l.set('작성 중',`증빙대장 ${i+1}번째 줄 (${i+1}/${L.length})`,true));x.typeRow(tl,i,e,[1900,1100,560,420][i]||(e.no?230:480)).wait(i<2?160:40);});
  tl.do(()=>l.set('작성',`증빙대장 ${L.length}줄 (${L.length}/${L.length})`)).wait(1100)
    .do(()=>{A.line('확인','정산보고서 시트의 집계 수식');x.stage='before';x.go('sum','D8');}).wait(800);
  ['D9','D10','D11','E11'].forEach(c=>tl.do(()=>{if(x.sheet==='sum')x.select(c);}).wait(480));
  tl.do(()=>A.line('저장','결과/'+XF.before)).wait(250);talk(tl,A,`엑셀을 저장했습니다. ${result('before')}입니다.`,100);tl.do(()=>A.busy(false));
}
function sHwp(tl){
  const A=agent({slim:true}),h=new Hwp({file:HF.blank}),P=pagesOf('before');let l;scene.append(split(A.el,h.el));h.add(newPage());
  A.say(`엑셀을 저장했습니다. ${result('before')}입니다.`);
  tl.wait(500);ask(tl,A,3);talk(tl,A,`증빙대장에서 반영한 ${P.length}건을 순서대로 옮기겠습니다.`);
  tl.do(()=>A.line('읽음','결과/'+XF.before)).wait(350).do(()=>{A.line('복사',HF.blank);h.title(HF.before,false);}).wait(350).do(()=>{l=A.line('작성 중','',true);});
  P.forEach((d,i)=>{
    let p,y;
    if(i)tl.do(()=>{p=h.add(newPage());y=h.scroll;}).go(i<3?340:180,q=>h.to(lerp(y,i*h.step,q)),ease);else tl.do(()=>{p=h.pages[0];});
    tl.do(()=>l.set('작성 중',`증빙 ${pad(d.no)} (${d.no}/${P.length}쪽)`,true)).go(i?i===1?800:200:2600,q=>typeText(p,d,q)).wait(i?40:300)
      .do(()=>putPhoto(p,d)).wait(i?i===1?350:110:700).do(()=>putTail(p,d)).wait(i?i===1?350:80:1100);
  });
  tl.wait(300).go(900,q=>{h.zoom=q;h.layout();},ease).wait(300)
    .do(()=>{l.set('작성',`증빙 01~${P.length} (${P.length}/${P.length}쪽)`);A.line('저장','결과/'+HF.before);h.title(HF.before,true);}).wait(250);
  talk(tl,A,`${P.length}쪽을 모두 작성했습니다.`,100);tl.do(()=>A.busy(false));
}
function sCheck(tl){
  const A=agent(),P=pagesOf('before'),s=sums('before');let l;scene.append(A.el);A.say(`${P.length}쪽을 모두 작성했습니다.`);A.tabs(['번호별 대조']);
  const v=A.view(`<div class="ck"><div><h4>영수증 사진</h4><div class="cp"></div></div><div><h4>엑셀 증빙대장</h4><table data-hit><thead><tr><th style="width:44px">번호</th><th style="width:72px">거래번호</th><th>금액(원)</th><th style="width:48px">대조</th></tr></thead><tbody>${P.map(d=>`<tr><td>${pad(d.no)}</td><td>${d.r.ref}</td><td>${won(d.r.amount)}</td><td></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">합계</td><td>${won(s.sum)}</td><td></td></tr></tfoot></table></div><div><h4>한글 증빙자료</h4><div class="mini"></div></div></div>`);
  const tr=$$('tbody tr',v),show=(i,m)=>{
    const d=P[i],p=fullPage(d);$('.cp',v).innerHTML=photo(d.r,m?['when','total']:[]);$('.mini',v).replaceChildren(p);
    if(m)[pf(p,'no'),pf(p,'amount'),pf(p,'ref')].forEach(n=>n.classList.add('mk'));
    tr.forEach((r,j)=>r.classList.toggle('on',m&&i===j));
  };
  $('tbody',v).onclick=e=>{const i=tr.indexOf(e.target.closest('tr'));if(i>=0&&!playing)show(i,true);};
  show(0,false);tl.wait(500);ask(tl,A,4);
  [`영수증 사진 ${s.photos}장`,'결과/'+XF.before,'결과/'+HF.before].forEach(f=>tl.do(()=>A.line('읽음',f)).wait(300));
  tl.do(()=>{l=A.line('대조 중','',true);});
  P.forEach((d,i)=>tl.do(()=>{l.set('대조 중',`증빙 ${pad(d.no)} (${d.no}/${P.length})`,true);show(i,true);}).wait([1500,900,650][i]||330).do(()=>{tr[i].lastChild.textContent='일치';}).wait([500,250][i]||110));
  tl.do(()=>{l.set('대조',`증빙 01~${P.length} (${P.length}/${P.length})`);$('tfoot td:last-child',v).textContent='일치';A.put('<div style="height:8px"></div>');});
  talk(tl,A,`반영한 ${P.length}건은 번호, 거래번호, 금액, 사진이 모두 맞습니다. 누락은 없습니다.`);
  talk(tl,A,`중복 사진은 한 번만 반영했습니다. ${BLUR.file}는 금액을 읽을 수 없어 확인하지 못했습니다.`);
  talk(tl,A,`집행액은 ${won(s.sum)}원, 잔액은 ${won(s.bal)}원입니다. 파일은 수정하지 않았습니다.`,100);tl.do(()=>A.busy(false));
}
function sLate(tl){
  const D=desk([...DESK,'에이전트',WORK],['web','dir','agent']),names=FIRST15.map(r=>r.file),f=LATE.file,a0=sums('before'),b0=sums('final');let A,l,x,h,t,box0;
  D.app('dir').classList.add('on');
  const a=explorer({t:'다운로드',path:['내 PC','다운로드'],x:112,y:22,w:580,h:560,bar:true}),b=explorer({t:'영수증',path:['내 PC','바탕 화면',WORK,'영수증'],x:716,y:46,w:634,h:524,n:6,th:66});
  a.set(OTHERS);b.set(names);D.put(a.el);D.put(b.el);mouse.show(700,600);
  tl.wait(700).do(()=>{t=D.put(el(`<div class="toast">${img(f,'새로 받은 영수증 사진')}<div>사진 1장을 받았습니다<b>선생님, 영수증이 한 장 더 있어요.</b>${f}</div></div>`));a.set([f,...OTHERS]);a.at(f).classList.add('sel');a.count();}).wait(1900).do(()=>t.remove());
  drag(tl,()=>a.at(f),()=>pile([f],'영수증'),()=>at(b.F,.62,.72),()=>{a.set(OTHERS);b.set([...names,f]);b.at(f).classList.add('sel');b.count();},950);
  tl.wait(900).do(()=>{
    mouse.hide();scene.replaceChildren();A=agent();A.tabs(['파일']);A.view(treeHTML([...FIRST15,LATE]));A.say(`집행액은 ${won(a0.sum)}원, 잔액은 ${won(a0.bal)}원입니다.`);scene.append(A.el);
  }).wait(400);
  const s=PROMPTS[5];
  tl.go(3000,p=>A.type(s.slice(0,Math.round(p*s.length)))).wait(380).do(()=>{A.type('');A.me(s,true);A.busy(true);}).wait(450)
    .do(()=>{l=A.line('읽는 중',`영수증/${f} (16/16)`,true);A.tabs(['영수증/'+f]);A.view(`<div class="rd">${photo(LATE)}${RT(FIRST15,1)}</div>`);$('.rt tr:last-child',A.el).classList.add('new');}).wait(500);
  ['store','when','item','total'].forEach(k=>tl.do(()=>{$('.ph',A.el).insertAdjacentHTML('beforeend',box(LATE,k));cellsRT(LATE)[k].forEach(([c,q])=>{$('tbody tr:last-child',A.el).children[c].textContent=q;});}).wait(300));
  tl.do(()=>l.set('읽음','영수증/'+f)).wait(200);
  [`거래번호 ${LATE.ref}, 기존 목록에 없음`,'사업 기간 안의 거래',`예산 항목 ${LATE.category}`].forEach(q=>tl.do(()=>A.line('확인',q)).wait(420));
  const say=(q,g=200)=>{const w=q.split(' ');let p;tl.go(clamp(w.length*55,250,1000),(k,first)=>{if(first)p=A.say('');p.textContent=w.slice(0,Math.max(1,Math.round(k*w.length))).join(' ');A.down();}).wait(g);};
  say(`새 거래입니다. 증빙 ${b0.ok}번으로 반영하겠습니다.`,500);
  tl.do(()=>{
    x=new Excel({stage:'before'});x.title(XF.final);x.hl=true;$('.view',A.el).remove();box0=split(A.el,x.el);scene.replaceChildren(box0);A.line('복사',XF.before);l=A.line('작성 중',`증빙대장 ${b0.ok}번째 줄`,true);x.select('B17');A.down();
  }).wait(700).do(()=>{x.rows.splice(OK.length,0,undefined);for(let i=0;i<16;i++)x.paint(i);}).wait(350);
  tl.go(1500,p=>{
    const e={no:b0.ok,r:LATE,v:'반영',why:''},c=cellsOf(e),i=OK.length,ks=x.cols.filter(k=>c[k]);
    if(p===1){x.rows[i]=e;x.paint(i);if(x.sheet==='led')x.select('I'+(i+6));return;}
    if(x.sheet!=='led')return;
    let n=Math.round(p*ks.reduce((q,k)=>q+c[k].length,0));
    for(const k of ks){const m=clamp(n,0,c[k].length);n-=c[k].length;if(m)x.c[k+(i+6)].textContent=c[k].slice(0,m);if(n<=0){x.select(k+(i+6),c[k].slice(0,m));break;}}
  }).wait(900).do(()=>{l.set('작성',`증빙대장 ${b0.ok}번째 줄`);x.go('sum','D11');}).wait(700).do(()=>{x.stage='final';x.go('sum','D11');A.line('저장','최종/'+XF.final);}).wait(1500)
    .do(()=>{h=new Hwp({file:HF.final});x.el.replaceWith(h.el);h.title(HF.final,false);h.fill(pagesOf('final').slice(0,-1).map(fullPage));h.page(OK.length);A.line('복사',HF.before);l=A.line('작성 중',`증빙 ${b0.ok} (${b0.ok}/${b0.ok}쪽)`,true);}).wait(700);
  let p,y;const d=pagesOf('final').pop();
  tl.do(()=>{p=h.add(newPage());y=h.scroll;}).go(420,q=>h.to(lerp(y,(h.pages.length-1)*h.step,q)),ease).go(1300,q=>typeText(p,d,q)).wait(150).do(()=>putPhoto(p,d)).wait(400).do(()=>putTail(p,d)).wait(400)
    .do(()=>{l.set('작성',`증빙 ${b0.ok} (${b0.ok}/${b0.ok}쪽)`);A.line('저장','최종/'+HF.final);h.title(HF.final,true);}).wait(300);
  say(`집행액은 ${won(a0.sum)}원에서 ${won(b0.sum)}원으로 늘고, 잔액은 ${won(a0.bal)}원에서 ${won(b0.bal)}원으로 줄었습니다.`);
  say('앞서 만든 파일은 그대로 두었습니다.',100);tl.do(()=>A.busy(false));
}

/* 전후 비교: 빈 양식, 추가 전, 최종 가운데 두 시점을 나란히 본다 */
const PAIR={form:['blank','before','빈 양식과 추가 전'],final:['before','final','추가 전과 최종']};
function pairBar(on,set){
  extra.innerHTML=Object.entries(PAIR).map(([k,v])=>`<button data-p="${k}" class="${k===on?'on':''}">${v[2]}</button>`).join('');
  extra.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(playing)skip();set(b.dataset.p);$$('button',extra).forEach(n=>n.classList.toggle('on',n===b));};
}
function pairMax(d,resize){
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-act=max]');if(!b)return;
    const i=[...d.children].indexOf(b.closest('.win')),big=!d.classList.contains('m'+i);
    d.classList.remove('m0','m1');if(big)d.classList.add('m'+i);
    $$('[data-act=max]',d).forEach(n=>{n.innerHTML=big?I.res:I.max;n.setAttribute('aria-label',big?'나란히 보기':'이 창 크게 보기');});resize(big);
  });
}
function sCmpX(tl){
  const d=el('<div class="pair"></div>');let W=[],sheet='led';scene.append(d);
  const go=s=>{if(playing)skip();sheet=s;W.forEach(w=>w.go(s));};
  const make=(k,hl)=>{
    const big=/m\d/.test(d.className);
    W=PAIR[k].slice(0,2).map(st=>{const w=new Excel({stage:st,sheet,mode:big?'full':'half',max:true,link:st!=='blank',hl:hl&&st==='final'});w.onSheet=go;return w;});
    d.replaceChildren(...W.map(w=>w.el));if(big)$$('[data-act=max]',d).forEach(n=>{n.innerHTML=I.res;});
  };
  make('final',false);pairBar('final',k=>make(k,true));pairMax(d,big=>W.forEach(w=>{w.mode=big?'full':'half';w.go(w.sheet);}));
  d.addEventListener('click',e=>{const b=e.target.closest('[data-no]');if(b)start(STEPS.findIndex(s=>s.k==='cmph'),'end',+b.dataset.no);});
  tl.wait(900).do(()=>{W[1].hl=true;W[1].paint(OK.length);W[1].select('G'+(OK.length+6));}).wait(2800).do(()=>{W[1].hl=false;sheet='sum';W.forEach(w=>w.go('sum','D11'));W[1].hl=true;}).wait(700);
  CHANGED.forEach(a=>tl.do(()=>W[1].c[a].classList.add('y')).wait(170));
}
function sCmpH(tl,no){
  const d=el('<div class="pair"></div>');let W=[];scene.append(d);
  const make=(k,hl)=>{
    LIVE=[];W=PAIR[k].slice(0,2).map(st=>{const h=new Hwp({file:HF[st],max:true});h.el.classList.toggle('hl',hl&&st==='final');h.st=st;return h;});
    d.replaceChildren(...W.map(h=>h.el));if(/m\d/.test(d.className))$$('[data-act=max]',d).forEach(n=>{n.innerHTML=I.res;});
    W.forEach(h=>h.fill(h.st==='blank'?[newPage()]:pagesOf(h.st).map(fullPage)));
  };
  const last=()=>W.forEach(h=>h.page(no||h.pages.length));
  make('final',false);pairBar('final',k=>{make(k,true);if(k==='final')last();});pairMax(d,()=>W.forEach(h=>h.layout()));
  tl.wait(700).go(1200,p=>W.forEach(h=>h.to(p*(h.pages.length-1)*h.step)),ease).do(last).wait(400).do(()=>W[1].el.classList.add('hl')).wait(300);
}

/* ==================== 진행 ==================== */
const STEPS=[
  {k:'intro',g:0,t:'시작',run:sIntro},{k:'flow',g:0,t:'4단계 소개',run:sFlow},
  {k:'install',g:1,t:'앱 설치',run:sInstall},{k:'gather',g:2,t:'자료 모으기',run:sGather},{k:'connect',g:2,t:'폴더 연결',run:sConnect},
  {k:'read',g:3,t:'영수증 읽기',run:sRead,chain:true},{k:'ask',g:3,t:'확인할 사진',run:sAsk,choice:true},{k:'rest',g:3,t:'확인할 사진',s:'나머지 3장',run:sRest},
  {k:'excel',g:3,t:'파일 작성',s:'엑셀',run:sExcel},{k:'hwp',g:3,t:'파일 작성',s:'한글',run:sHwp},{k:'check',g:4,t:'대조',run:sCheck},
  {k:'late',g:4,t:'추가 영수증',s:'한 장 더',run:sLate},{k:'cmpx',g:4,t:'추가 영수증',s:'엑셀 전후',run:sCmpX},{k:'cmph',g:4,t:'추가 영수증',s:'한글 전후',run:sCmpH}];
const opens=i=>i>0&&STEPS[i].g!==STEPS[i-1].g,nameOf=s=>s.t+(s.s?` (${s.s})`:'');
let idx=0,playing=false,T=null,speed=1,born=0;
const nextB=$('#btn-next'),prevB=$('#btn-prev'),listB=$('#btn-list');
const jump=()=>{stage.classList.add('instant');T.run(Infinity);playing=false;stage.classList.remove('instant');document.getAnimations().forEach(a=>a.finish());};
function paintBar(){
  const s=STEPS[idx];$('#where').innerHTML=s.g?`<b>${s.g}단계 ${STAGES[s.g-1][0]}</b>${nameOf(s)}`:'';
  nextB.textContent=playing?'건너뛰기':'다음';nextB.classList.toggle('busy',playing);nextB.disabled=!playing&&idx===STEPS.length-1;prevB.disabled=idx===0;
  try{sessionStorage.setItem('pos',JSON.stringify([s.k,playing]));}catch{}
}
function start(i,mode='play',opt){
  idx=i;mouse.hide();scene.replaceChildren();extra.replaceChildren();extra.onclick=null;LIVE=[];$$('.ring',stage).forEach(n=>n.remove());showList(false);
  T=new TL();playing=true;born=performance.now();if(opens(i))title(T,STEPS[i].g);STEPS[i].run(T,opt);T.seal();
  if(mode==='end')jump();
  paintBar();
}
function skip(){
  if(T.lead>T.t){T.run(T.lead-T.t);born=performance.now();return;}   // 제목만 넘기고 장면은 처음부터 보여 준다
  jump();
  if(STEPS[idx].chain)start(idx+1,'end');else paintBar();
}
function next(){
  if(!listBox.hidden){showList(false);return;}
  if(playing){if(performance.now()-born>500)skip();return;}   // 두 번 눌러도 막 시작한 장면이 지나가지 않는다
  if(STEPS[idx].choice){const q=$('.q');q.classList.add('nudge');setTimeout(()=>q.classList.remove('nudge'),450);return;}
  if(idx<STEPS.length-1)start(idx+1);
}
function prev(){if(!listBox.hidden){showList(false);return;}if(idx)start(idx-1,'end');}
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);const dt=Math.min(100,now-last);last=now;   // 다른 창에 다녀와도 멈춘 자리에서 이어진다
  if(!playing)return;T.run(dt*speed);
  if(T.over){playing=false;if(STEPS[idx].chain)start(idx+1);else paintBar();}
}
function showList(on){
  listBox.hidden=!on;if(!on)return;
  listBox.innerHTML=STEPS.map((s,i)=>i?`<button role="menuitem" data-i="${i}"${i===idx?' class="now"':''}><span>${opens(i)?`${s.g} ${STAGES[s.g-1][0]}`:i===1?'도입':''}</span>${nameOf(s)}</button>`:'').join('')+'<button role="menuitem" class="again" data-i="0">처음부터 다시 하기</button>';
}
listBox.onclick=e=>{const b=e.target.closest('button');if(b)start(+b.dataset.i);};
nextB.onclick=next;prevB.onclick=prev;listB.onclick=()=>showList(listBox.hidden);
/* 화면 아무 곳이나 누르면 다음. 다른 창에서 돌아오며 누른 첫 클릭은 넘기지 않는다. */
let back=-1e9;addEventListener('focus',()=>{back=performance.now();});
stage.addEventListener('click',e=>{
  if(e.composedPath().some(n=>n.matches&&n.matches('button,#bar,#list,[data-hit]')))return;   // 누른 뒤 그림이 바뀌는 버튼도 걸러진다
  if(performance.now()-back<400||String(getSelection()))return;
  next();
});
addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});   // 누른 단추가 Space, Enter에 다시 눌리지 않게 한다
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key,on=e.target.closest&&e.target.closest('button');
  if(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown'){e.preventDefault();next();}
  else if(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp'||k==='Backspace'){e.preventDefault();prev();}
  else if((k===' '||k==='Enter')&&!on){e.preventDefault();next();}
  else if(k==='Escape')showList(false);
  else if('123'.includes(k)&&STEPS[idx].choice&&!playing)answer(['반영','제외','보류'][k-1]);
});
fit();
let pos=null;try{pos=JSON.parse(sessionStorage.getItem('pos'));}catch{}
const saved=pos?STEPS.findIndex(s=>s.k===pos[0]):-1;if(saved>=0)start(saved,pos[1]?'play':'end');else start(0);
requestAnimationFrame(loop);
window.demo={STEPS,start,next,prev,answer,finish:()=>jump(),peek(i,ms){start(i);playing=false;T.run(ms);document.getAnimations().forEach(a=>a.finish());},set speed(v){speed=v;},get idx(){return idx;},get playing(){return playing;},get len(){return T.len;},get lead(){return T.lead||0;},get t(){return T.t;}};
