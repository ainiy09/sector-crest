// Authored GLB clips, sampled against the actual weapon timers (including reload upgrades).
let skIskraRig=null;
const skIskraMotion={fire:null,reload:null,draw:null,sounds:[]};
function skIskraUnbind(){
  if(skIskraRig){skIskraRig.mixer.stopAllAction();skIskraRig.mixer.uncacheRoot(skIskraRig.view)}
  skIskraRig=null;
}
function skIskraBind(view){
  const clips=Object.fromEntries((zn.weaponClips[0]||[]).map(c=>[c.name,c]));
  skIskraRig={view,mixer:new Do(view),clips,active:null,muzzle:view.getObjectByName("IskraMuzzle"),slide:view.getObjectByName("IskraSlide")};
  skIskraSample();
}
function skIskraCue(key,volume=.55){
  if(wn||!sn||sn.state!=="running")return;
  const source=skPlayClip(sn,"iskra:"+key,sn.currentTime+.002,volume,1,0,sn.destination,null,0,()=>{
    const i=skIskraMotion.sounds.indexOf(source);if(i>=0)skIskraMotion.sounds.splice(i,1);
  });
  if(source)skIskraMotion.sounds.push(source);
}
function skIskraCancel(){
  skIskraMotion.fire=skIskraMotion.reload=skIskraMotion.draw=null;
  for(const source of skIskraMotion.sounds){try{source.stop()}catch{}}
  skIskraMotion.sounds.length=0;
  skIskraSample();
}
function skIskraReset(){skIskraCancel()}
function skIskraStartDraw(){
  skIskraMotion.fire=null;skIskraMotion.draw={age:0};skIskraSample();
}
function skIskraStartFire(empty){
  skIskraMotion.draw=null;skIskraMotion.fire={age:0,empty};skIskraSample();
}
function skIskraStartReload(empty){
  const remaining=skIskraMotion.fire?Math.max(0,.14-skIskraMotion.fire.age):0;
  skIskraMotion.draw=null;
  skIskraMotion.reload={total:un,lead:Math.min(remaining,un*.2),empty,phase:0,events:new Set()};
  skIskraSample();
}
function skIskraUpdate(dt){
  if(ht!=="play"||O.index!==0)return;
  if(skIskraMotion.fire){skIskraMotion.fire.age+=dt;if(skIskraMotion.fire.age>=.14)skIskraMotion.fire=null}
  if(skIskraMotion.draw){skIskraMotion.draw.age+=dt;if(skIskraMotion.draw.age>=.32)skIskraMotion.draw=null}
  const reload=skIskraMotion.reload;
  if(reload){
    reload.phase=Wi.clamp((reload.total-un-reload.lead)/Math.max(.001,reload.total-reload.lead),0,1);
    const markers=Vt[0].animation.reloadEvents;
    for(const [name,key,volume] of [["magOut","magout",.36],["magIn","magin",.50],["boltBack","boltback",.62],["boltRelease","boltrelease",.70]]){
      if((!reload.empty&&name.startsWith("bolt"))||reload.events.has(name)||reload.phase<markers[name])continue;
      reload.events.add(name);skIskraCue(key,volume);
    }
    if(!un)skIskraMotion.reload=null;
  }
  skIskraSample();
}
function skIskraSample(){
  const rig=skIskraRig;if(!rig||O.index!==0)return;
  const names=Vt[0].animation;
  let name=names.idle,phase=0;
  if(skIskraMotion.fire){const f=skIskraMotion.fire;name=f.empty?names.emptyFire:names.fire;phase=f.age/.14}
  else if(skIskraMotion.reload){const r=skIskraMotion.reload;name=r.empty?names.emptyReload:names.reload;phase=r.phase}
  else if(skIskraMotion.draw){name=names.draw;phase=skIskraMotion.draw.age/.32}
  else if(!O.rounds){name=names.emptyFire;phase=1}
  const clip=rig.clips[name];if(!clip)return;
  if(rig.active?.getClip()!==clip){
    rig.active?.stop();rig.active=rig.mixer.clipAction(clip);rig.active.reset().setLoop(2200,1);rig.active.clampWhenFinished=true;rig.active.play();
  }
  rig.active.enabled=true;rig.active.paused=true;rig.active.time=Wi.clamp(phase,0,1)*clip.duration;
  rig.mixer.update(0);
  if(name===names.draw&&!O.rounds&&rig.slide)rig.slide.position.z=names.slideTravel;
}
function skIskraMuzzleWorld(out){
  if(O.index!==0||!skIskraRig?.muzzle)return false;
  At.updateMatrixWorld(true);skIskraRig.muzzle.getWorldPosition(out);return true;
}
function skIskraMuzzleFlash(){
  if(O.index!==0||!skIskraRig?.muzzle)return;
  const point=new L();if(skIskraMuzzleWorld(point))ha.position.copy(At.worldToLocal(point));
}
