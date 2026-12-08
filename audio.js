'use strict';
// 原创合成音频：全部由 WebAudio 振荡器实时生成，不使用任何第三方素材。
const AudioSys=(()=>{
 let ctx=null,master=null,sfxBus=null,musicBus=null,musicTimer=null,chordIdx=0;
 const settings={master:.8,sfx:.9,music:.45,muted:false};
 function ensure(){if(ctx)return true;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);sfxBus=ctx.createGain();sfxBus.connect(master);musicBus=ctx.createGain();musicBus.connect(master);apply();}catch{return false;}return true;}
 function apply(){if(!ctx)return;master.gain.value=settings.muted?0:settings.master;sfxBus.gain.value=settings.sfx;musicBus.gain.value=settings.music*.6;}
 function unlock(){if(ensure()&&ctx.state==='suspended')ctx.resume().catch(()=>{});if(!settings.muted&&settings.music>0)startMusic();}
 function tone(freq,dur,type='sine',vol=.25,delay=0,glide=0){if(!ctx)return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(glide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+glide),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(sfxBus);o.start(t);o.stop(t+dur+.05);}
 const SFX={
  click(){tone(620,.06,'triangle',.14);},
  hover(){tone(880,.03,'sine',.05);},
  build(){tone(392,.1,'triangle',.22);tone(523,.14,'triangle',.2,.08);},
  coin(){tone(988,.07,'sine',.18);tone(1319,.12,'sine',.16,.06);},
  error(){tone(196,.2,'sawtooth',.1,0,-60);},
  success(){[523,659,784].forEach((f,i)=>tone(f,.16,'triangle',.18,i*.09));},
  alert(){tone(440,.12,'square',.08);tone(415,.16,'square',.08,.14);},
  turn(){tone(330,.12,'sine',.14);tone(415,.14,'sine',.12,.09);},
  unlock(){[784,988,1175,1568].forEach((f,i)=>tone(f,.22,'sine',.16,i*.1));},
  demolish(){tone(160,.25,'sawtooth',.12,0,-90);},
  start(){[262,330,392,523].forEach((f,i)=>tone(f,.3,'triangle',.16,i*.12));}
 };
 function play(name){if(settings.muted||!SFX[name])return;if(!ensure())return;unlock();try{SFX[name]();}catch{}}
 // 环境音乐：五声音阶慢速和声垫，每 8 秒一个和弦，实时生成。
 const CHORDS=[[130.8,196,261.6,329.6],[110,164.8,220,261.6],[98,146.8,196,246.9],[87.3,130.8,174.6,220]];
 const MELODY=[523.2,587.3,659.3,784,880,784,659.3,587.3];
 function scheduleChord(){if(!ctx||settings.muted)return;try{const t=ctx.currentTime,chord=CHORDS[chordIdx%CHORDS.length];chordIdx++;
  for(const f of chord){const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();o.type='triangle';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=600;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+2.5);g.gain.linearRampToValueAtTime(0,t+8);o.connect(lp);lp.connect(g);g.connect(musicBus);o.start(t);o.stop(t+8.2);}
  const m=ctx.createOscillator(),mg=ctx.createGain();m.type='sine';m.frequency.value=MELODY[chordIdx%MELODY.length];mg.gain.setValueAtTime(0,t+1);mg.gain.linearRampToValueAtTime(.03,t+1.6);mg.gain.exponentialRampToValueAtTime(.0001,t+5);m.connect(mg);mg.connect(musicBus);m.start(t+1);m.stop(t+5.2);}catch{}}
 function startMusic(){if(musicTimer||!ensure())return;scheduleChord();musicTimer=setInterval(scheduleChord,8000);}
 function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}}
 function set(key,val){if(!(key in settings))return;settings[key]=key==='muted'?!!val:Math.max(0,Math.min(1,Number(val)||0));apply();if(key==='muted'||key==='music'){if(settings.muted||settings.music<=0)stopMusic();else startMusic();}}
 function get(){return {...settings};}
 return {play,set,get,unlock,startMusic,stopMusic};
})();
if(typeof module!=='undefined')module.exports=AudioSys;