(function(root){
'use strict';
// 成就只读存档状态，判定确定性；解锁记录进入存档，可随存档迁移。
const C=typeof module!=='undefined'?require('./career.js'):root.Career;
const tierReached=(s,t)=>s.career.records.some(x=>C.byId(x.role)&&C.byId(x.role).tier>=t);
const LIST=[
 {id:'first_build',name:'初次动土',desc:'主持第一项建设工程。',test:s=>s.log.some(l=>l.text.startsWith('启动'))},
 {id:'school',name:'百年树人',desc:'教育覆盖率达到 60%。',test:(s,m)=>m.education>=60},
 {id:'clinic',name:'病有所医',desc:'医疗覆盖率达到 60%。',test:(s,m)=>m.health>=60},
 {id:'pop5000',name:'小镇初成',desc:'常住人口突破 5000 人。',test:s=>s.pop>=5000},
 {id:'pop20000',name:'人丁兴旺',desc:'常住人口突破 20000 人。',test:s=>s.pop>=20000},
 {id:'treasury',name:'家底殷实',desc:'可用财政余额达到 5000 万。',test:s=>s.cash>=5000},
 {id:'excellent',name:'考核优秀',desc:'获得一次年度考核优秀。',test:s=>s.reviews.some(r=>r.grade==='优秀')},
 {id:'party',name:'党委履新',desc:'出任党委岗位。',test:s=>s.career.records.some(x=>C.byId(x.role)&&C.byId(x.role).branch==='party')},
 {id:'county',name:'主政一方',desc:'晋升至县区级岗位。',test:s=>tierReached(s,1)},
 {id:'city',name:'治理地市',desc:'晋升至地市级岗位。',test:s=>tierReached(s,2)},
 {id:'province',name:'主政省级',desc:'晋升至省级岗位。',test:s=>tierReached(s,3)},
 {id:'central',name:'进京履职',desc:'晋升至中央岗位。',test:s=>tierReached(s,4)},
 {id:'top',name:'抵达终点',desc:'出任国务院总理或中共中央总书记。',test:s=>['premier','generalSecretary'].includes(s.career.role)},
 {id:'fullterm',name:'三十五年',desc:'完成 420 个月职业生涯。',test:s=>s.month>=C.LIMIT},
 {id:'clean',name:'清白履职',desc:'完成整个职业生涯且没有任何责任记录。',test:s=>s.month>=C.LIMIT&&s.risks.length===0},
 {id:'investor',name:'招商落地',desc:'促成一家企业签约运营。',test:s=>s.civic.firms.some(f=>f.status==='operating')},
 {id:'land',name:'土地盘活',desc:'土地建设专账累计支出达到 300 万。',test:s=>s.civic.landSpent>=300},
 {id:'promise',name:'一诺千金',desc:'累计完成三项年度民生承诺。',test:s=>s.civic.reports.reduce((n,r)=>n+r.success,0)>=3},
 {id:'scholar',name:'研修结业',desc:'完成一次专题研修。',test:s=>s.career.trainedUntil>0},
 {id:'repaid',name:'轻装前行',desc:'全额清偿一笔专项债本金。',test:s=>s.loans.some(l=>l.balance===0)},
 {id:'military',name:'军旅生涯',desc:'出任军队岗位。',test:s=>s.career.records.some(x=>C.byId(x.role)&&C.byId(x.role).branch==='military')},
 {id:'theater',name:'战区主官',desc:'晋升至战区级军队岗位。',test:s=>s.career.records.some(x=>{const r=C.byId(x.role);return r&&r.branch==='military'&&r.grade>=7;})},
 {id:'cmc',name:'军委履职',desc:'出任中央军委领导岗位。',test:s=>['cmcVice','cmcChair'].includes(s.career.role)}
];
const byId=id=>LIST.find(a=>a.id===id);
function check(s,m,log){const fresh=[];for(const a of LIST){if(s.achievements.some(x=>x.id===a.id))continue;let ok=false;try{ok=!!a.test(s,m);}catch{ok=false;}if(ok){s.achievements.push({id:a.id,month:s.month});fresh.push(a);if(log)log(s,'成就达成：'+a.name+'。');}}return fresh;}
function validate(s){if(!Array.isArray(s.achievements))s.achievements=[];if(s.achievements.length>LIST.length||new Set(s.achievements.map(x=>x.id)).size!==s.achievements.length)throw Error('成就数据不正确。');for(const x of s.achievements)if(!byId(x.id)||!Number.isInteger(x.month)||x.month<0||x.month>s.month)throw Error('成就记录不正确。');}
const api={LIST,byId,check,validate};if(typeof module!=='undefined')module.exports=api;else root.Achievements=api;
})(typeof globalThis!=='undefined'?globalThis:this);