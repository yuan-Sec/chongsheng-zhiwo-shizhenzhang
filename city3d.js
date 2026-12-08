/* Local, dependency-free orthographic 3D renderer. World-space meshes share the simulation grid. */
(function(root){
'use strict';
const colors={service:'#d4c99f',home:'#e3cbb0',shop:'#e6b56c',factory:'#869299',school:'#e5dcbb',clinic:'#d9e7e6',hall:'#eadfcd',park:'#438966',power:'#818c9d',water:'#68a7ba',tech:'#9cacbf'};
function shade(hex,k){return '#'+hex.slice(1).match(/../g).map(v=>Math.round(Math.min(255,parseInt(v,16)*k)).toString(16).padStart(2,'0')).join('');}
class City3D{
 constructor(host,onSelect){
  this.host=host;this.onSelect=onSelect;this.reset();
  host.innerHTML='<div class="camera-controls"><button data-camera="left" aria-label="向左旋转">↶</button><button data-camera="right" aria-label="向右旋转">↷</button><button data-camera="in" aria-label="放大">＋</button><button data-camera="out" aria-label="缩小">−</button><button data-camera="reset">全景复位</button><span>拖动旋转 · 滚轮缩放 · Shift 拖动平移</span></div><canvas tabindex="0" aria-label="三维城市地图，可拖动旋转；精确键盘建设请切换平面视图"></canvas><div class="scene-caption">立体城市 · 点击地块查看或建设</div>';
  this.canvas=host.querySelector('canvas');this.ctx=this.canvas.getContext('2d');
  host.querySelector('.camera-controls').onclick=e=>{const a=e.target.dataset.camera;if(!a)return;if(a==='reset')this.reset();else if(a==='left')this.yaw-=Math.PI/8;else if(a==='right')this.yaw+=Math.PI/8;else this.zoom=Math.max(.55,Math.min(5,this.zoom*(a==='in'?1.2:1/1.2)));this.draw();};
  this.canvas.onpointerdown=e=>{this.drag={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false};this.canvas.setPointerCapture(e.pointerId);};
  this.canvas.onpointermove=e=>{const d=this.drag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(e.clientX-d.ox,e.clientY-d.oy)>5)d.moved=true;if(d.moved){if(e.shiftKey){this.panX+=dx;this.panY+=dy;}else{this.yaw+=dx*.008;this.pitch=Math.max(.35,Math.min(1.25,this.pitch+dy*.006));}this.draw();}d.x=e.clientX;d.y=e.clientY;};
  this.canvas.onpointerup=e=>{const d=this.drag;this.drag=null;if(d&&!d.moved){const r=this.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(let k=this.faces.length-1;k>=0;k--){const f=this.faces[k];if(this.inside(x,y,f.points)){this.onSelect(f.cell);break;}}}};
  this.canvas.onpointercancel=()=>this.drag=null;
  this.canvas.onwheel=e=>{e.preventDefault();this.zoom=Math.max(.55,Math.min(5,this.zoom*Math.exp(-e.deltaY*.001)));this.draw();};
  this.canvas.addEventListener('wheel',this.canvas.onwheel,{passive:false});this.canvas.onwheel=null;
  this.canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')this.reset();if(e.key==='ArrowLeft')this.yaw-=.15;if(e.key==='ArrowRight')this.yaw+=.15;if(e.key==='ArrowUp')this.pitch=Math.min(1.25,this.pitch+.1);if(e.key==='ArrowDown')this.pitch=Math.max(.35,this.pitch-.1);if(e.key==='+')this.zoom=Math.min(5,this.zoom*1.2);if(e.key==='-')this.zoom=Math.max(.55,this.zoom/1.2);this.draw();}};
  new ResizeObserver(()=>this.draw()).observe(host);
 }
 reset(){this.yaw=-.65;this.pitch=.75;this.zoom=1;this.panX=0;this.panY=0;}
 render(state,selected,layer){this.state=state;this.selected=selected;this.layer=layer;this.draw();}
 project(x,y,z){const s=this.state,X=x-s.width/2,Y=y-s.height/2,c=Math.cos(this.yaw),n=Math.sin(this.yaw),a=X*c-Y*n,b=X*n+Y*c;return [this.w/2+a*this.scale+this.panX,this.h*.48+(b*Math.sin(this.pitch)-z*Math.cos(this.pitch))*this.scale+this.panY,b*Math.cos(this.pitch)+z*Math.sin(this.pitch)];}
 face(vertices,color,cell,stroke){const p=vertices.map(v=>this.project(...v));this.faces.push({points:p,color,cell,stroke,depth:p.reduce((n,v)=>n+v[2],0)/p.length});}
 box(x,y,z,w,d,h,color,cell){const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+d,z],e=[x,y+d,z],A=[x,y,z+h],B=[x+w,y,z+h],C=[x+w,y+d,z+h],E=[x,y+d,z+h];this.face([a,b,B,A],shade(color,.74),cell);this.face([b,c,C,B],shade(color,.84),cell);this.face([c,e,E,C],shade(color,.68),cell);this.face([e,a,A,E],shade(color,.92),cell);this.face([A,B,C,E],color,cell);}
 quad(x,y,z,w,d,color,cell,stroke){this.face([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],color,cell,stroke);}
 // 坡屋顶：脊线沿 x 方向的双坡面 + 两端山墙
 gable(x,y,z,w,d,h,color,cell){const r=z+h;this.face([[x,y,z],[x+w,y,z],[x+w,y+d/2,r],[x,y+d/2,r]],shade(color,.88),cell);this.face([[x,y+d,z],[x+w,y+d,z],[x+w,y+d/2,r],[x,y+d/2,r]],shade(color,.72),cell);this.face([[x,y,z],[x,y+d,z],[x,y+d/2,r]],shade(color,.94),cell);this.face([[x+w,y,z],[x+w,y+d,z],[x+w,y+d/2,r]],shade(color,.66),cell);}
 cyl(x,y,z,r,h,color,cell,seg=8){const top=[];for(let k=0;k<seg;k++){const a0=k/seg*Math.PI*2,a1=(k+1)/seg*Math.PI*2;const p0=[x+Math.cos(a0)*r,y+Math.sin(a0)*r],p1=[x+Math.cos(a1)*r,y+Math.sin(a1)*r];this.face([[p0[0],p0[1],z],[p1[0],p1[1],z],[p1[0],p1[1],z+h],[p0[0],p0[1],z+h]],shade(color,.72+.2*Math.abs(Math.cos((a0+a1)/2))),cell);top.push([p0[0],p0[1],z+h]);}this.face(top,color,cell);}
 tree(x,y,z,cell){this.box(x-.03,y-.03,z,.06,.06,.22,'#8c7053',cell);this.cyl(x,y,z+.18,.14,.3,'#448769',cell,6);}
 flag(x,y,z,cell){this.box(x,y,z,.025,.025,.5,'#9aa4a8',cell);this.face([[x+.02,y,z+.48],[x+.26,y,z+.44],[x+.26,y,z+.32],[x+.02,y,z+.36]],'#c23b2e',cell);}
 shadow(x,y,w,d,cell){this.quad(x+.1,y+.1,.004,w,d,'rgba(28,40,34,.16)',cell);}
 inside(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])hit=!hit;}return hit;}
 draw(){
  if(!this.state||this.host.hidden||!this.host.clientWidth)return;
  const s=this.state,c=this.canvas,ctx=this.ctx;this.w=this.host.clientWidth;this.h=Math.max(340,Math.min(620,innerHeight*.56));const dpr=Math.min(devicePixelRatio||1,2);c.width=Math.round(this.w*dpr);c.height=Math.round(this.h*dpr);c.style.height=this.h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
  const bg=ctx.createLinearGradient(0,0,0,this.h);bg.addColorStop(0,'#d8e7e5');bg.addColorStop(1,'#eff0df');ctx.fillStyle=bg;ctx.fillRect(0,0,this.w,this.h);
  const co=Math.abs(Math.cos(this.yaw)),si=Math.abs(Math.sin(this.yaw));this.scale=Math.min((this.w-32)/(s.width*co+s.height*si),(this.h-75)/((s.width*si+s.height*co)*Math.sin(this.pitch)+2))*this.zoom;this.faces=[];
  const linked=Game.metrics(s).linked,proposed=new Set([...s.projects,...s.civic.parcels.filter(p=>p.status!=='sold'),...s.civic.promises.filter(p=>p.status==='active')].map(p=>p.cell));
  const isRoad=(x,y)=>x>=0&&y>=0&&x<s.width&&y<s.height&&s.cells[y*s.width+x].type==='road';
  const detail=this.scale>=12;
  s.cells.forEach((cell,i)=>{
   const x=i%s.width,y=Math.floor(i/s.width),t=cell.type;
   const bridgeCol=x===14||x===15;
   let ground=t==='river'?'#76b6c5':t==='road'?(bridgeCol?'#76b6c5':'#8f9a90'):(x+y)%2?'#aac49b':'#b4cda5';
   if(this.selected===i)ground='#e5b15f';
   this.face([[x,y,0],[x+1,y,0],[x+1,y+1,0],[x,y+1,0]],ground,i,this.selected===i?'#c07f22':'#91ab96');
   if(t==='river'){this.quad(x+.15,y+.3,.012,.7,.05,'#b5d9de',i);this.quad(x+.3,y+.62,.012,.55,.04,'#a3cfd6',i);return;}
   if(t==='road'){
    // 整格路面自动连成网络；桥面加护栏
    const deck=bridgeCol?'#8a7a5f':'#6f777c';
    this.quad(x,y,.015,1,1,deck,i);
    if(bridgeCol){const horiz=isRoad(x-1,y)||isRoad(x+1,y);if(horiz){this.box(x,y+.02,.02,1,.05,.1,'#a3906f',i);this.box(x,y+.93,.02,1,.05,.1,'#a3906f',i);}else{this.box(x+.02,y,.02,.05,1,.1,'#a3906f',i);this.box(x+.93,y,.02,.05,1,.1,'#a3906f',i);}}
    else if(detail){const h=isRoad(x-1,y)||isRoad(x+1,y),v=isRoad(x,y-1)||isRoad(x,y+1);if(h&&!v)this.quad(x+.18,y+.47,.02,.28,.06,'#d9c27a',i);if(v&&!h)this.quad(x+.47,y+.18,.02,.06,.28,'#d9c27a',i);}
    if(this.layer==='roads'&&linked.has(i))this.quad(x+.3,y+.3,.025,.4,.4,'rgba(120,220,160,.45)',i);
    return;
   }
   if(t==='empty'){if(proposed.has(i)){this.quad(x+.15,y+.15,.01,.7,.7,'#d9ac68',i);this.box(x+.2,y+.2,.01,.6,.6,.05,'#c79a55',i);}else if(detail&&(x*7+y*13)%11===0){this.quad(x+.4,y+.45,.008,.12,.1,'#9dbb8c',i);}return;}
   let col=colors[t]||'#ddd5bb';if(cell.wait)col='#c7b58d';if(this.layer==='services'&&!['school','clinic','water','power','hall'].includes(t))col='#aab5ac';
   const height={home:.5,shop:.42,factory:.42,hall:.6,school:.4,clinic:.68,power:.4,water:.2,tech:1.15,service:.35}[t]||.5;
   if(t==='park'){
    this.quad(x+.06,y+.06,.008,.88,.88,'#749858',i);
    this.cyl(x+.62,y+.6,.01,.2,.03,'#68a7ba',i,8);
    this.tree(x+.28,y+.3,.01,i);this.tree(x+.7,y+.28,.01,i);
    if(detail)this.box(x+.2,y+.68,.01,.3,.08,.08,'#a3906f',i);
    return;
   }
   this.shadow(x+.16,y+.16,.68,.68,i);
   if(cell.wait){
    // 在建：条纹地基 + 塔吊
    this.quad(x+.14,y+.14,.01,.72,.72,'#c7b58d',i);
    this.box(x+.16,y+.16,.02,.68,.68,height*.5,'#b7a678',i);
    this.box(x+.78,y+.78,.02,.07,.07,height+.55,'#d6a443',i);
    this.box(x+.3,y+.79,height+.5,.55,.05,.05,'#d6a443',i);
    this.box(x+.78,y+.79,height+.5,.2,.05,.05,'#b8862f',i);
    this.box(x+.34,y+.8,height+.2,.02,.02,.3,'#8a8f94',i);
    return;
   }
   if(t==='home'){this.box(x+.18,y+.18,.02,.64,.64,height,col,i);this.gable(x+.14,y+.14,height+.02,.72,.72,.26,'#b5755b',i);if(detail){this.box(x+.44,y+.17,.02,.14,.02,.24,'#7a5b40',i);this.box(x+.26,y+.17,.3,.12,.012,.12,'#547480',i);this.box(x+.6,y+.17,.3,.12,.012,.12,'#547480',i);}}
   else if(t==='shop'){this.box(x+.16,y+.16,.02,.68,.68,height,col,i);this.box(x+.13,y+.13,height+.02,.74,.74,.07,'#627e86',i);this.box(x+.16,y+.14,height-.14,.68,.03,.12,'#c2542f',i);this.face([[x+.16,y+.13,.26],[x+.84,y+.13,.26],[x+.84,y+.02,.18],[x+.16,y+.02,.18]],'#d9825f',i);if(detail)this.box(x+.3,y+.15,.02,.3,.012,.2,'#547480',i);}
   else if(t==='factory'){this.box(x+.14,y+.16,.02,.72,.68,height,col,i);for(let k=0;k<3;k++)this.gable(x+.14+k*.24,y+.16,height+.02,.24,.68,.14,'#6b7880',i);this.cyl(x+.72,y+.3,height+.02,.07,.5,'#69717a',i,6);if(detail)this.box(x+.2,y+.15,.02,.4,.012,.16,'#4a5560',i);}
   else if(t==='hall'){this.box(x+.16,y+.2,.02,.68,.6,height,col,i);this.box(x+.13,y+.17,height+.02,.74,.66,.08,'#b5755b',i);for(let k=0;k<4;k++)this.box(x+.2+k*.16,y+.16,.02,.06,.06,height*.8,'#f2ead8',i);this.box(x+.16,y+.14,height*.8,.68,.08,.06,'#d9cdb4',i);this.flag(x+.78,y+.7,height+.1,i);}
   else if(t==='school'){this.box(x+.16,y+.22,.02,.68,.56,height,col,i);this.gable(x+.13,y+.19,height+.02,.74,.62,.2,'#c9a13c',i);this.quad(x+.16,y+.06,.008,.68,.14,'#d9c27a',i);this.flag(x+.2,y+.1,height+.22,i);if(detail)this.box(x+.3,y+.21,.24,.3,.012,.12,'#547480',i);}
   else if(t==='clinic'){this.box(x+.16,y+.16,.02,.68,.68,height,'#eef4f3',i);this.box(x+.13,y+.13,height+.02,.74,.74,.07,'#627e86',i);this.box(x+.44,y+.24,height+.09,.12,.48,.03,'#ba665e',i);this.box(x+.26,y+.42,height+.09,.48,.12,.03,'#ba665e',i);if(detail)this.box(x+.42,y+.15,.02,.16,.012,.22,'#ba665e',i);}
   else if(t==='power'){this.box(x+.16,y+.4,.02,.68,.44,height,col,i);this.cyl(x+.36,y+.26,.02,.16,.5,'#9aa4ad',i,8);this.cyl(x+.68,y+.26,.02,.13,.42,'#8d979f',i,8);this.box(x+.7,y+.6,height+.02,.08,.08,.3,'#69717a',i);}
   else if(t==='water'){this.cyl(x+.34,y+.34,.02,.24,.34,'#68a7ba',i,10);this.cyl(x+.72,y+.6,.02,.14,.24,'#5b93a5',i,8);this.box(x+.5,y+.44,.06,.24,.06,.06,'#8d979f',i);this.quad(x+.14,y+.14,.008,.72,.72,'#9fb8ac',i);}
   else if(t==='tech'){this.box(x+.2,y+.2,.02,.6,.6,height,'#bdd5d9',i);this.box(x+.24,y+.24,height+.02,.52,.52,.1,'#8fb3ba',i);this.box(x+.46,y+.46,height+.12,.04,.04,.34,'#69717a',i);if(detail)for(let z=.2;z<height-.1;z+=.22){this.box(x+.2,y+.19,z,.6,.012,.1,'#547480',i);this.box(x+.19,y+.2,z,.012,.6,.1,'#547480',i);}}
   else if(t==='service'){this.box(x+.2,y+.24,.02,.6,.52,height,col,i);this.box(x+.17,y+.21,height+.02,.66,.58,.06,'#627e86',i);this.box(x+.2,y+.22,height-.12,.6,.03,.1,'#2f6b52',i);}
   else{this.box(x+.16,y+.16,.02,.68,.68,height,col,i);this.box(x+.13,y+.13,height+.02,.74,.74,.09,'#627e86',i);}
   // 失联警示灯
   if(![...linked].some(j=>Math.abs(j%s.width-x)+Math.abs(Math.floor(j/s.width)-y)===1))this.box(x+.46,y+.46,height+.14,.08,.08,.1,'#c23b2e',i);
   // 路边停车（确定性布置）
   if(detail&&(t==='shop'||t==='home')&&i%3===0&&isRoad(x,y+1)){const cc=['#b8434a','#3f6ea8','#d9d9d9'][i%3];this.box(x+.3,y+1.3,.02,.34,.16,.1,cc,i);this.box(x+.36,y+1.32,.12,.2,.12,.07,shade(cc,.8),i);}
   if(this.selected===i)this.box(x+.05,y+.05,.02,.1,.1,.18,'#e09a37',i);
  });
  this.faces.sort((a,b)=>a.depth-b.depth);
  for(const f of this.faces){let minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;for(const p of f.points){if(p[0]<minX)minX=p[0];if(p[0]>maxX)maxX=p[0];if(p[1]<minY)minY=p[1];if(p[1]>maxY)maxY=p[1];}if(maxX<0||minX>this.w||maxY<0||minY>this.h)continue;ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();if(f.stroke){ctx.strokeStyle=f.stroke;ctx.lineWidth=.4;ctx.stroke();}}
  ctx.fillStyle='#37574e';ctx.font='12px Microsoft YaHei';ctx.fillText(s.width+' × '+s.height+' · '+Math.round(this.zoom*100)+'%',14,this.h-16);
 }
}
root.City3D=City3D;
})(globalThis);