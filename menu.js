'use strict';
// 主菜单与游戏流程外壳：标题画面、暂停、设置、存档位、成就馆、关于。
// 运行时引用 app.js 的全局状态（state、activeSlot、uiSettings、render 等）。
const Menu=(()=>{
 const VERSION='7.1.0';
 let latestSlot=null,titleEl,pauseEl,menuEl,menuBody;
 function h(html){const d=document.createElement('div');d.innerHTML=html;return d.firstElementChild;}
 function build(){
  titleEl=h(`<div id="title-screen" class="overlay title-screen"><div class="title-bg"></div><div class="title-inner">
   <div class="title-logo"><h1>临江履新</h1><p>城市治理模拟 · LINJIANG CIVIC SIM</p></div>
   <nav class="title-buttons">
    <button id="btn-continue" class="primary">继续履职</button>
    <button id="btn-new">新的生涯</button>
    <button id="btn-load">读取存档</button>
    <button id="btn-achv">成就</button>
    <button id="btn-settings">设置</button>
    <button id="btn-about">关于</button>
    <button id="btn-quit" hidden>退出游戏</button>
   </nav>
   <div class="title-foot"><span>v${VERSION} · 架空城市 · 独立实现</span><span id="title-saveinfo"></span></div>
  </div></div>`);
  pauseEl=h(`<div id="pause-overlay" class="overlay" hidden><div class="pause-card"><h2>暂停</h2><p class="muted">游戏为回合制，暂停期间时间不会推进。</p>
   <div class="pause-buttons"><button id="pause-resume" class="primary">继续履职</button><button id="pause-save">保存进度</button><button id="pause-load">读取存档</button><button id="pause-settings">设置</button><button id="pause-achv">成就</button><button id="pause-title">返回主菜单</button><button id="pause-quit" hidden>退出游戏</button></div></div></div>`);
  menuEl=h(`<div id="menu-overlay" class="overlay" hidden><div class="menu-card"><button class="menu-close" aria-label="关闭">×</button><div id="menu-body"></div></div></div>`);
  document.body.append(titleEl,pauseEl,menuEl);
  menuBody=menuEl.querySelector('#menu-body');
  titleEl.querySelector('#btn-continue').onclick=()=>{AudioSys.play('click');if(latestSlot)loadSlot(latestSlot);};
  titleEl.querySelector('#btn-new').onclick=()=>{AudioSys.play('start');hideTitle();scenarioDialog();};
  titleEl.querySelector('#btn-load').onclick=()=>{AudioSys.play('click');openPanel('load');};
  titleEl.querySelector('#btn-achv').onclick=()=>{AudioSys.play('click');openPanel('achv');};
  titleEl.querySelector('#btn-settings').onclick=()=>{AudioSys.play('click');openPanel('settings');};
  titleEl.querySelector('#btn-about').onclick=()=>{AudioSys.play('click');openPanel('about');};
  titleEl.querySelector('#btn-quit').onclick=()=>quit();
  pauseEl.querySelector('#pause-resume').onclick=()=>{AudioSys.play('click');togglePause(false);};
  pauseEl.querySelector('#pause-save').onclick=()=>{AudioSys.play('click');openPanel('save');};
  pauseEl.querySelector('#pause-load').onclick=()=>{AudioSys.play('click');openPanel('load');};
  pauseEl.querySelector('#pause-settings').onclick=()=>{AudioSys.play('click');openPanel('settings');};
  pauseEl.querySelector('#pause-achv').onclick=()=>{AudioSys.play('click');openPanel('achv');};
  pauseEl.querySelector('#pause-title').onclick=()=>{AudioSys.play('click');togglePause(false);showTitle();};
  pauseEl.querySelector('#pause-quit').onclick=()=>quit();
  menuEl.querySelector('.menu-close').onclick=()=>{AudioSys.play('click');closePanel();};
  menuEl.addEventListener('click',e=>{if(e.target===menuEl)closePanel();});
  document.addEventListener('keydown',e=>{
   if(e.key!=='Escape')return;
   if(!titleEl.hidden)return;
   if(!menuEl.hidden){closePanel();return;}
   if($('dialog').open){$('dialog').close();return;}
   togglePause();
  });
  if(Store.isDesktop()){titleEl.querySelector('#btn-quit').hidden=false;pauseEl.querySelector('#pause-quit').hidden=false;}
 }
 function quit(){if(window.desktopAPI)desktopAPI.quit();else toast('浏览器版请直接关闭标签页。');}
 async function refreshSlots(){const list=await Store.list();latestSlot=list.length?list.sort((a,b)=>b.meta.savedAt-a.meta.savedAt)[0].slot:null;
  const btn=titleEl.querySelector('#btn-continue');btn.disabled=!latestSlot;
  titleEl.querySelector('#title-saveinfo').textContent=latestSlot?`最近存档：第 ${Math.floor(list[0].meta.month/12)+1} 年 · ${list[0].meta.role}`:'尚无存档';
  return list;}
 async function showTitle(){await refreshSlots();titleEl.hidden=false;pauseEl.hidden=true;closePanel();}
 function hideTitle(){titleEl.hidden=true;}
 function togglePause(force){const show=force===undefined?pauseEl.hidden:force;pauseEl.hidden=!show;if(show)AudioSys.play('click');}
 function closePanel(){menuEl.hidden=true;}
 async function loadSlot(slot){
  try{const payload=await Store.load(slot);if(!payload||!payload.state)return toast('该存档位为空。');
   const restored=G.validate(payload.state);
   state=restored;activeSlot=slot;selected=null;tool='inspect';const lmil=G.Career.current(state).branch==='military';tab=lmil?'overview':state.level>0?'career':'overview';worldView=lmil||state.level>0?'region':'map';lastTier=state.level;syncAchv();
   hideTitle();togglePause(false);closePanel();city3d.reset();persist();render();AudioSys.play('success');toast('已载入存档位 '+slot+'。');
   if(state.ended)Summary.show();
  }catch(err){toast('存档读取失败：'+err.message);}
 }
 async function saveToSlot(slot){
  try{await Store.save(slot,state);activeSlot=slot;AudioSys.play('coin');toast('已保存到存档位 '+slot+'。');if(!menuEl.hidden)openPanel('save');}
  catch(err){toast('保存失败：'+err.message);}
 }
 async function openPanel(kind){
  menuEl.hidden=false;
  if(kind==='settings')return renderSettings();
  if(kind==='achv')return renderAchievements();
  if(kind==='about')return renderAbout();
  const list=await Store.list(),mode=kind==='save'?'save':'load';
  let html=`<h2>${mode==='save'?'保存进度':'读取存档'}</h2><p class="muted">${mode==='save'?'选择存档位写入当前进度；已有存档将被覆盖。':'载入后将替换当前进度，可先保存。'}</p><div class="slot-list">`;
  for(let i=1;i<=Store.SLOTS;i++){const item=list.find(x=>x.slot===i),m=item&&item.meta;
   html+=`<div class="slot-card ${i===activeSlot?'current':''}"><div class="slot-info"><strong>存档位 ${i}${i===activeSlot?' · 当前':''}</strong>${m?`<span>第 ${Math.floor(m.month/12)+1} 年 ${m.month%12+1} 月 · ${escape(m.role)} · ${fmt(m.pop)} 人${m.ended?' · 已结束':''}</span><small>${new Date(m.savedAt).toLocaleString('zh-CN')}</small>`:'<span class="muted">空</span>'}</div><div class="slot-actions">${mode==='save'?`<button data-slot-save="${i}" class="primary">保存</button>`:`<button data-slot-load="${i}" class="primary" ${m?'':'disabled'}>载入</button>`}${m?`<button data-slot-del="${i}" class="danger">删除</button>`:''}</div></div>`;}
  html+='</div>';menuBody.innerHTML=html;
  menuBody.querySelectorAll('[data-slot-save]').forEach(b=>b.onclick=()=>saveToSlot(Number(b.dataset.slotSave)));
  menuBody.querySelectorAll('[data-slot-load]').forEach(b=>b.onclick=()=>{AudioSys.play('click');loadSlot(Number(b.dataset.slotLoad));});
  menuBody.querySelectorAll('[data-slot-del]').forEach(b=>b.onclick=async()=>{const slot=Number(b.dataset.slotDel);if(b.dataset.armed){await Store.remove(slot);AudioSys.play('demolish');toast('存档位 '+slot+' 已删除。');openPanel(kind);}else{b.dataset.armed='1';b.textContent='确认删除？';}});
 }
 function renderSettings(){
  const s=uiSettings;
  menuBody.innerHTML=`<h2>设置</h2>
   <h3>音频</h3>
   ${[['master','主音量'],['sfx','音效'],['music','音乐']].map(([k,label])=>`<label class="field"><span>${label}<strong>${Math.round(s[k]*100)}%</strong></span><input type="range" data-setting="${k}" min="0" max="100" value="${Math.round(s[k]*100)}"></label>`).join('')}
   <label class="check"><input type="checkbox" data-setting="muted" ${s.muted?'checked':''}> 全部静音</label>
   <h3>画面与辅助</h3>
   <label class="check"><input type="checkbox" data-setting="reduceMotion" ${s.reduceMotion?'checked':''}> 减少动画（跟随系统偏好时自动生效）</label>
   <label class="check"><input type="checkbox" data-setting="achievementToast" ${s.achievementToast?'checked':''}> 成就解锁提示</label>
   <h3>游戏</h3>
   <label class="check"><input type="checkbox" data-setting="autosave" ${s.autosave?'checked':''}> 每次操作后自动存档</label>
   <div class="actions"><button id="settings-tutorial">重新开启新手引导</button><button id="settings-close" class="primary">完成</button></div>`;
  menuBody.querySelectorAll('[data-setting]').forEach(el=>{
   const key=el.dataset.setting;
   const handler=()=>{const val=el.type==='checkbox'?el.checked:Number(el.value)/100;uiSettings[key]=val;
    if(['master','sfx','music','muted'].includes(key)){AudioSys.set(key,val);if(key!=='muted')AudioSys.play('click');}
    if(key==='reduceMotion')document.body.classList.toggle('reduce-motion',val||matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(el.type==='range')el.closest('label').querySelector('strong').textContent=el.value+'%';
    Store.setSettings(uiSettings);};
   el.addEventListener('input',handler);el.addEventListener('change',handler);
  });
  menuBody.querySelector('#settings-tutorial').onclick=()=>{if(state&&state.career&&G.Career.current(state).branch==='military')return toast('军队路线暂无城建新手引导，请查看「部队治理」页与入职指南。');uiSettings.tutorialDone=false;Store.setSettings(uiSettings);closePanel();togglePause(false);hideTitle();Tutorial.start();};
  menuBody.querySelector('#settings-close').onclick=()=>{AudioSys.play('click');closePanel();};
 }
 function renderAchievements(){
  const unlocked=new Map(state.achievements.map(x=>[x.id,x.month]));
  menuBody.innerHTML=`<h2>成就</h2><p class="muted">已解锁 ${unlocked.size} / ${G.Achievements.LIST.length}。成就随存档记录，读取其他存档会显示对应进度。</p><div class="achv-grid">`+
   G.Achievements.LIST.map(a=>{const got=unlocked.has(a.id);return `<div class="achv ${got?'got':''}"><strong>${got?'★':'☆'} ${escape(a.name)}</strong><span>${escape(a.desc)}</span>${got?`<small>第 ${unlocked.get(a.id)} 月达成</small>`:'<small>未达成</small>'}</div>`;}).join('')+'</div>';
 }
 function renderAbout(){
  menuBody.innerHTML=`<h2>关于 · 临江履新</h2>
   <p>版本 v${VERSION} · ${Store.isDesktop()?'桌面版':'浏览器版'}</p>
   <p>一款架空治理模拟：从镇长或排长起步，在城建、财政、人事、民生与事件之间权衡，或沿独立的军队职业线治军带兵，经历最长 35 年的职业生涯。全部数值、地图、事件与音频为本项目原创。</p>
   <h3>制作</h3><p class="muted">规则引擎 / 界面 / 音频：临江履新项目组。参考《设身处地》公开玩法说明独立实现，未使用原作源码、美术与事件原文。</p>
   <h3>声明</h3><p class="muted">本游戏为虚构模拟，岗位、程序与数值均为游戏参数，不代表现实任用规则，也不能用于预测现实政策结果。金额统一为万元（虚构游戏数值）。</p>
   <div class="actions"><button id="about-close" class="primary">返回</button></div>`;
  menuBody.querySelector('#about-close').onclick=()=>closePanel();
 }
 async function boot(){
  build();
  await Store.init();
  uiSettings=await Store.getSettings();
  for(const k of ['master','sfx','music','muted'])AudioSys.set(k,uiSettings[k]);
  document.body.classList.toggle('reduce-motion',uiSettings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches);
  await showTitle();
 }
 function afterNewGame(){
  Store.list().then(list=>{const free=[1,2,3].find(i=>!list.some(x=>x.slot===i));activeSlot=free||1;persist();});
  if(!uiSettings.tutorialDone&&G.Career.current(state).branch!=='military')setTimeout(()=>Tutorial.start(),400);
 }
 return {VERSION,boot,showTitle,hideTitle,togglePause,openPanel,closePanel,loadSlot,saveToSlot,afterNewGame,refreshSlots};
})();