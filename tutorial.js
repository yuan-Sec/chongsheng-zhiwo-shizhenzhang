'use strict';
// 新手引导：分步卡片 + 目标高亮；等待真实操作触发推进，可跳过、可退出。
const Tutorial=(()=>{
 const STEPS=[
  {target:'#stats',text:'欢迎就任临江镇。顶部是你的治理仪表盘：可用财政、人口、满意度、月度结余与声誉，任何操作都会在这里留下反馈。'},
  {target:'#mapview',text:'中央是城市地图，可切换 3D 与平面。底部建设栏选中建筑后，点击道路旁的空地动工；建筑需要 1–3 个月完工，未连通道路的建筑不提供效益。'},
  {target:'#tools',text:'现在动手试试：在底部选择「学校」（180 万），点击道路旁的一块空地建设。学校建成后再招录教师，教育覆盖才会上升。',wait:'build'},
  {target:'[data-tab="people"]',text:'打开右侧「人事」页，为建成后的学校提交教师招聘（8 万办理费，2 个月后到岗）。编制不足时先申请分类增编。',wait:'hire'},
  {target:'#next',text:'点击「推进下月」完成月度结算：收入先保工资与运转，再付民生、利息与工程款。每 2 个月出现一件治理事件，3 个月内要处理。',wait:'advance'},
  {target:'[data-tab="events"]',text:'「事件」页处理居民来信与治理议题。不同选择影响财政、满意度与声誉；个别选项会留下责任记录，影响日后任用考察。'},
  {target:'[data-tab="finance"]',text:'「财政」页分三本账：一般财力、专项项目资金、土地建设专账，互不挪用。建设受年度预算与三个月基本支出预留约束。'},
  {target:'[data-tab="career"]',text:'「任职」页列出每条晋升路径还缺什么条件。满足后还要经过考察与任职程序逐月推进，不是分数到了就立刻升级。'},
  {target:'#viewBrief',text:'引导完成。顶部「个人简报」管理健康、住房与家庭；县级以后解锁「辖区治理」。每五年归档阶段报告，生涯最长 35 年。祝履新顺利。'}
 ];
 let step=-1,card=null,ring=null;
 function build(){
  card=document.createElement('div');card.id='tutorial-card';card.hidden=true;
  ring=document.createElement('div');ring.id='tutorial-ring';ring.hidden=true;
  document.body.append(card,ring);
 }
 function place(){
  if(step<0||!card||card.hidden)return;
  const t=STEPS[step].target&&document.querySelector(STEPS[step].target);
  if(t&&t.offsetParent!==null){const r=t.getBoundingClientRect();ring.hidden=false;ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px';}
  else ring.hidden=true;
 }
 function renderStep(){
  const s=STEPS[step];
  card.innerHTML=`<div class="tut-head"><strong>新手引导 · ${step+1} / ${STEPS.length}</strong><button id="tut-exit" aria-label="退出引导">×</button></div><p>${s.text}</p><div class="tut-actions">${s.wait?'<span class="muted">完成上述操作后自动继续</span><button id="tut-skip">跳过此步</button>':'<button id="tut-next" class="primary">'+(step===STEPS.length-1?'开始治理':'下一步')+'</button>'}</div>`;
  card.querySelector('#tut-exit').onclick=()=>finish();
  const next=card.querySelector('#tut-next');if(next)next.onclick=()=>{AudioSys.play('click');advance();};
  const skip=card.querySelector('#tut-skip');if(skip)skip.onclick=()=>{AudioSys.play('click');advance();};
  place();
 }
 function advance(){step++;if(step>=STEPS.length)return finish();renderStep();}
 function finish(){step=-1;if(card)card.hidden=true;if(ring)ring.hidden=true;uiSettings.tutorialDone=true;Store.setSettings(uiSettings);}
 function start(){if(uiSettings.tutorialDone)return;if(!card)build();step=0;card.hidden=false;AudioSys.play('alert');renderStep();}
 function notify(flag){if(step<0||card.hidden)return;const s=STEPS[step];if(s.wait&&s.wait===flag){AudioSys.play('success');advance();}}
 function active(){return step>=0&&card&&!card.hidden;}
 window.addEventListener('resize',place);
 return {start,notify,finish,active,place};
})();