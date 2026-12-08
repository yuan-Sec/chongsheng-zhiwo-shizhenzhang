'use strict';
// 存储适配：桌面端走 Electron 本地文件，浏览器走 localStorage；接口统一为异步。
const Store=(()=>{
 const desktop=window.desktopAPI||null,SLOTS=3,PREFIX='linjiang-slot-',SETTINGS_KEY='linjiang-settings',LEGACY='linjiang-save-v1';
 const DEFAULT_SETTINGS={master:.8,sfx:.9,music:.45,muted:false,reduceMotion:false,autosave:true,tutorialDone:false,achievementToast:true};
 function meta(s){const r=window.Game?Game.Career.current(s):null;return {month:s.month,pop:s.pop,role:r?r.title:'镇长',tier:r?r.tier:0,ended:s.ended||null,savedAt:Date.now(),version:s.version};}
 async function init(){
  if(desktop)return;
  try{const legacy=localStorage.getItem(LEGACY);if(legacy&&!localStorage.getItem(PREFIX+'1')){const s=JSON.parse(legacy);localStorage.setItem(PREFIX+'1',JSON.stringify({meta:meta(s),state:s}));localStorage.removeItem(LEGACY);}}catch{}
 }
 async function list(){
  if(desktop)return desktop.list();
  const out=[];for(let i=1;i<=SLOTS;i++){try{const raw=localStorage.getItem(PREFIX+i);if(raw)out.push({slot:i,meta:JSON.parse(raw).meta});}catch{}}return out;
 }
 async function load(slot){
  if(desktop)return desktop.load(slot);
  const raw=localStorage.getItem(PREFIX+slot);if(!raw)return null;return JSON.parse(raw);
 }
 async function save(slot,state){
  const payload={meta:meta(state),state};
  if(desktop)return desktop.save(slot,payload);
  localStorage.setItem(PREFIX+slot,JSON.stringify(payload));return true;
 }
 async function remove(slot){
  if(desktop)return desktop.remove(slot);
  localStorage.removeItem(PREFIX+slot);return true;
 }
 async function getSettings(){
  let raw=null;
  if(desktop)raw=await desktop.getSettings();else{try{raw=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'null');}catch{}}
  return {...DEFAULT_SETTINGS,...(raw||{})};
 }
 async function setSettings(obj){
  if(desktop)return desktop.setSettings(obj);
  localStorage.setItem(SETTINGS_KEY,JSON.stringify(obj));return true;
 }
 function isDesktop(){return !!desktop;}
 return {SLOTS,DEFAULT_SETTINGS,init,list,load,save,remove,getSettings,setSettings,isDesktop};
})();
if(typeof module!=='undefined')module.exports=Store;