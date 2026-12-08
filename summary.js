'use strict';
// 生涯结算回顾：结局全屏报告，含履历时间线、考核曲线、成就与人口趋势。
const Summary=(()=>{
 let el=null;
 function show(){
  if(!el){el=document.createElement('div');el.id='summary-overlay';el.className='overlay';document.body.appendChild(el);}
  const s=state,C=G.Career,r=C.current(s),years=Math.floor(s.month/12),grades={优秀:0,良好:0,合格:0,不合格:0};
  s.reviews.forEach(x=>{grades[x.grade]=(grades[x.grade]||0)+1;});
  const maxScore=Math.max(1,...s.reviews.map(x=>x.score)),maxPop=Math.max(1,...s.history.map(x=>x.pop));
  el.innerHTML=`<div class="summary-card">
   <div class="summary-head"><span class="summary-kicker">生涯结算</span><h2>${escape(s.ended||'职业生涯已结束')}</h2>
   <p>${escape(r.title)} · ${C.GRADES[r.grade]} · 履职 ${s.month} 个月（${years} 年）</p></div>
   <div class="summary-grid">
    <div><small>最终人口</small><strong>${fmt(s.pop)}</strong><span>人</span></div>
    <div><small>最终声誉</small><strong>${fmt(s.reputation)}</strong><span>/ 100</span></div>
    <div><small>年度考核</small><strong>${s.reviews.length}</strong><span>份 · 优秀 ${grades['优秀']} / 良好 ${grades['良好']}</span></div>
    <div><small>责任记录</small><strong>${s.risks.length}</strong><span>${s.risks.length?'留有责任档案':'清白履职'}</span></div>
    <div><small>成就</small><strong>${s.achievements.length}</strong><span>/ ${G.Achievements.LIST.length} 项</span></div>
    <div><small>任职段数</small><strong>${s.career.records.length}</strong><span>段履历</span></div>
   </div>
   <div class="summary-cols">
    <section><h3>履历时间线</h3><div class="summary-scroll">${[...s.career.records].reverse().map(x=>`<div class="log"><strong>${escape(C.byId(x.role).title)}</strong><small>第 ${x.start} 月 — ${x.end===null?'结束':'第 '+x.end+' 月'} · ${escape(x.reason)}</small></div>`).join('')}</div></section>
    <section><h3>年度考核曲线</h3>${s.reviews.length?`<div class="chart summary-chart" aria-label="年度考核趋势">${s.reviews.map(x=>`<span style="height:${x.score/maxScore*100}%" title="第${x.year}年 ${x.grade} ${Math.round(x.score)}分"></span>`).join('')}</div>`:'<p class="muted">无考核记录。</p>'}
    <h3>人口趋势（最近 ${s.history.length} 月）</h3>${s.history.length?`<div class="chart summary-chart" aria-label="人口趋势">${s.history.map(x=>`<span style="height:${x.pop/maxPop*100}%" title="第${x.month}月 ${x.pop}人"></span>`).join('')}</div>`:'<p class="muted">无历史数据。</p>'}</section>
   </div>
   <div class="summary-actions"><button id="sum-export">导出完整履历</button><button id="sum-browse">查看台账</button><button id="sum-new" class="primary">开启新生涯</button><button id="sum-title">返回主菜单</button></div>
  </div>`;
  el.hidden=false;AudioSys.play('success');
  el.querySelector('#sum-export').onclick=()=>exportSave();
  el.querySelector('#sum-browse').onclick=()=>{el.hidden=true;};
  el.querySelector('#sum-new').onclick=()=>{el.hidden=true;Menu.hideTitle();scenarioDialog();};
  el.querySelector('#sum-title').onclick=()=>{el.hidden=true;Menu.showTitle();};
 }
 function hide(){if(el)el.hidden=true;}
 return {show,hide};
})();