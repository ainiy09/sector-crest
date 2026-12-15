// Три Шовника: групповой распылитель, жук и направленный лекарь.
const skShovnikClouds = [];
const skShovnikSpawnSettings = skContent.enemies.healer.spawn;
function skShovnikSpawn(wave, slot) {
  const s = skShovnikSpawnSettings;
  if (wave + 1 < s.startWave || Math.floor(slot * s.share) === Math.floor((slot - 1) * s.share)) return null;
  return s.variants[(Math.floor(slot * s.share) - 1 + wave) % s.variants.length];
}
function skPrepareShovnik(asset, id) {
  if (El[id].shovnikRole !== "bug") { skPrepareNewActor(asset,id); return; }
  let skin;
  asset.scene.traverse(n => { if (n.isSkinnedMesh) { skin=n; n.frustumCulled=false; n.userData.sectorSkin=true; } });
  if (!skin) throw new Error("У Шовника-жука отсутствует скелет");
  zn.rigs[id] = {scene:asset.scene, clips:{}, partition:skGruntPartition(skin), scale:El[id].height/El[id].modelHeight};
}
function skInitShovnikBug(e, model) {
  const root=Lp(model.scene); root.scale.setScalar(model.scale); e.body.add(root);
  let skin; root.traverse(n=>{if(n.isSkinnedMesh)skin=n});
  e.gruntRig={root,skin,model,removed:new Set(),action:null,name:"procedural-shovnik-bug"};
  e.mixer=new Do(root); root.updateWorldMatrix(true,true);
  const rest=new Map();
  root.traverse(n=>{if(n.isBone)rest.set(n,{p:n.position.clone(),q:n.quaternion.clone()})});
  const legs=e.kind.skeleton.legs.map((names,index)=>{
    const bones=names.map(n=>root.getObjectByName(n));
    if(bones.some(b=>!b))throw new Error("Не найдена нога Шовника: "+names.join(", "));
    return {bones,index,foot:root.worldToLocal(bones[2].getWorldPosition(new L()))};
  });
  e.shovnikBugRig={rest,legs};
  // The headless shell uses torso hit volumes, without human leg/crawl volumes.
  for(const key of skPoseKeys)e.parts[key]=null;
}
function skAnimateShovnikBug(e) {
  const rig=e.shovnikBugRig, root=e.gruntRig.root;
  for(const [bone,rest] of rig.rest){bone.position.copy(rest.p);bone.quaternion.copy(rest.q)}
  const phase=e.gaitPhase, moving=e.motionWeight;
  const jump=e.vault ? Math.sin(Math.PI*Wi.clamp(e.vault.time/e.vault.duration,0,1)) : 0;
  const attack=e.bugAction ? Math.sin(Math.PI*Wi.clamp(e.bugAction.time/e.bugAction.duration,0,1)) : 0;
  const climb=!!e.mesh.position.climb;
  e.body.position.y=Math.cos(phase*2)*.025*moving+Math.sin(st*3+e.phase)*.006;
  e.body.rotation.set((climb?-1.1:0)-attack*.22+Math.sin(phase)*.025*moving,0,Math.sin(phase)*.035*moving);
  root.updateWorldMatrix(true,true);
  for(const leg of rig.legs){
    const stride=phase+([0,3].includes(leg.index)?0:Math.PI), target=leg.foot.clone();
    target.z+=Math.cos(stride)*.115*moving;
    target.y+=Math.max(0,Math.sin(stride))*.085*moving+.16*jump;
    target.x*=1-.15*jump;
    if(climb){target.y+=Math.sin(stride)*.12;target.z+=.10}
    if(leg.index<2){target.y+=attack*.16;target.z+=attack*.23}
    skSpiderLegPose(root,leg,root.localToWorld(target));
  }
  const tail=root.getObjectByName(e.kind.skeleton.tail), rest=rig.rest.get(tail);
  if(tail&&rest)tail.quaternion.copy(rest.q).multiply(new jt().setFromAxisAngle(new L(1,0,0),Math.sin(st*3+e.phase)*.045+attack*.18));
  root.updateWorldMatrix(true,true);
}
function skAnimateShovnik(e,dt) {
  if(e.shovnikBugRig){skAnimateShovnikBug(e);return}
  const roles=e.kind.animations, action=e.healAction;
  let name=roles.idle, loop=true, phase=null, rate=1;
  if(e.vault){
    name=e.vault.climbType==="Jumping_Down"?roles.drop:roles.jump;
    if(Math.hypot(e.vault.dx,e.vault.dz)>2.7&&e.vault.climbType!=="Jumping_Down")name=roles.longJump;
    phase=.17+.62*Wi.clamp(e.vault.time/e.vault.duration,0,1);loop=false;
  }else if(e.mesh.position.climb){
    name=roles.ladder;rate=e.mesh.position.climb.target>=e.mesh.position.y?1.3:-1.3;
  }else if(e.ladderExitAt>st&&roles.ladderFinish){name=roles.ladderFinish;phase=.68+.31*(1-(e.ladderExitAt-st)/.52);loop=false;
  }else if(action&&roles.heal){name=roles.heal[action.variant%roles.heal.length];phase=Wi.clamp(action.time/action.duration,0,.999);loop=false;
  }else if(e.attack>0&&e.gruntAttack){name=e.gruntAttack.name;phase=1-e.attack/e.attackMax;loop=false;
  }else if(e.flinch>0){name=roles.back;phase=.15+.5*(1-Wi.clamp(e.flinch/.17,0,1));loop=false;
  }else if(!action&&e.animSpeed>.15){
    const options=e.animSpeed>2.2?roles.run:roles.walk;name=options[Math.floor(e.phase*10)%options.length];rate=Wi.clamp(e.animSpeed/(e.animSpeed>2.2?3.5:1.55),.45,1.5);
  }
  const clip=skGruntAction(e,name,loop);
  if(clip){clip.paused=phase!==null;if(phase!==null)clip.time=Wi.clamp(phase,0,.9999)*clip.getClip().duration;else clip.setEffectiveTimeScale(rate);e.mixer.update(dt)}
  e.body.position.y=e.crawl?.23:0;e.body.rotation.set(e.crawl?1.15:0,0,Math.max(0,e.hitEnd-st)*.3*(e.hitSide||1));
  if(action&&e.kind.shovnikRole==="spray"){
    const root=e.gruntRig.root, arm=skGruntBone(root,"RightArm"), elbow=skGruntBone(root,"RightForeArm"), hand=skGruntBone(root,"RightHand");
    root.updateWorldMatrix(true,true);
    const target=action.target.mesh.position.clone().add(new L(0,action.target.height*.55,0));
    if(arm&&elbow)skMatriAim(root,arm,elbow,target);
    if(elbow&&hand)skMatriAim(root,elbow,hand,target);
    root.updateWorldMatrix(true,true);
  }
}
const skShovnikMistCanvas=document.createElement("canvas");
skShovnikMistCanvas.width=skShovnikMistCanvas.height=64;
{
  const ctx=skShovnikMistCanvas.getContext("2d"), gradient=ctx.createRadialGradient(32,32,1,32,32,31);
  gradient.addColorStop(0,"rgba(255,255,255,.75)");gradient.addColorStop(.4,"rgba(255,255,255,.4)");gradient.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
}
const skShovnikMistMap=new vs(skShovnikMistCanvas);skShovnikMistMap.colorSpace=Mt;
const skShovnikMistGeometry=new pi(1,1);
function skShovnikMist(count) {
  const group=new $e(), material=new Tt({map:skShovnikMistMap,color:0x44baff,transparent:true,opacity:.32,depthWrite:false,side:qt});
  for(let i=0;i<count;i++){const puff=new je(skShovnikMistGeometry,material);puff.userData.liquidSplat=true;group.add(puff)}
  group.userData.mistMaterial=material;tt.add(group);return group;
}
function skDisposeShovnikMist(mesh){mesh.removeFromParent();mesh.userData.mistMaterial.dispose()}
function skEndShovnikHeal(e){if(e.healAction?.mist)skDisposeShovnikMist(e.healAction.mist);e.healAction=null}
function skShovnikOrigin(e){
  const root=e.gruntRig?.root, hand=root&&skGruntBone(root,"RightHand");
  if(hand){e.mesh.updateWorldMatrix(true,true);return hand.getWorldPosition(new L())}
  const p=e.mesh.position;return new L(p.x,p.y+e.height*.65,p.z);
}
function skShovnikVisible(a,b){return Bn(a.x,a.y,a.z,b.x,b.y,b.z)}
function skShovnikTarget(e){
  const p=e.mesh.position, max=e.kind.ability.searchRange;let best=null,score=-Infinity;
  for(const q of Ht){
    if(q===e||q.hp<=0||q.hp>=q.maxHp||Math.abs(q.mesh.position.y-p.y)>3)continue;
    const d=p.distanceTo(q.mesh.position);if(d>max)continue;
    const to=q.mesh.position.clone().add(new L(0,q.height*.5,0));
    if(!skShovnikVisible(new L(p.x,p.y+e.height*.65,p.z),to))continue;
    const priority=(1-q.hp/q.maxHp)*12-d*.22;
    if(priority>score){best=q;score=priority}
  }
  return best;
}
function skShovnikCone(origin,end,point,range){
  const forward=end.clone().sub(origin), delta=point.clone().sub(origin), length=delta.length();
  return length<=range+.25&&length>.01&&forward.lengthSq()>.001&&forward.normalize().dot(delta.multiplyScalar(1/length))>.73&&skShovnikVisible(origin,point);
}
function skShovnikHealTick(e,a,dt){
  const s=e.kind.ability, origin=skShovnikOrigin(e), target=a.target;
  const end=target.mesh.position.clone().add(new L(0,target.height*.55,0));
  if(e.kind.shovnikRole==="beam"){
    if(origin.distanceTo(end)<=s.healRange&&skShovnikVisible(origin,end))target.hp=Math.min(target.maxHp,target.hp+s.healPerSecond*dt);
    return;
  }
  for(const q of Ht){
    if(q===e||q.hp<=0||q.hp>=q.maxHp)continue;
    const point=q.mesh.position.clone().add(new L(0,q.height*.5,0));
    if(skShovnikCone(origin,end,point,s.healRange))q.hp=Math.min(q.maxHp,q.hp+s.healPerSecond*dt);
  }
  a.damageTime+=dt;
  while(a.damageTime>=s.damageInterval){
    a.damageTime-=s.damageInterval;
    if(ht==="play"&&skShovnikCone(origin,end,new L(O.x,O.y+.9,O.z),s.healRange))pl(Math.round(s.cloudDamage*skDifficulty.damage));
  }
}
function skShovnikThink(e,dt,distance){
  const role=e.kind.shovnikRole;if(!role)return false;
  const p=e.mesh.position,s=e.kind.ability;
  if(p.climb||e.vault||e.crawl){skEndShovnikHeal(e);return false}
  if(e.freeze>0||e.flinch>0){skEndShovnikHeal(e);e.bugAction=null;return false}
  if(role==="bug"){
    if(e.bugAction){
      const a=e.bugAction;a.time+=dt;e.moveSpeed=0;
      if(!a.hit&&a.time>=.38){a.hit=true;if(distance<s.meleeRange+.15&&Math.abs(O.y-p.y)<1&&Bn(p.x,p.y+.5,p.z,O.x,O.y+.9,O.z))pl(Math.round(e.kind.meleeDamage*skDifficulty.damage))}
      if(a.time>=a.duration)e.bugAction=null;
      return true;
    }
    if(distance<s.meleeRange&&e.bite<=0&&Math.abs(O.y-p.y)<1){e.bugAction={time:0,duration:.85,hit:false};e.bite=1.15;e.moveSpeed=0;vl(e,"attack");return true}
    return false;
  }
  if(e.healAction){
    const a=e.healAction,q=a.target;
    if(!q.hp||q.hp>=q.maxHp||!Ht.includes(q)||distance<s.meleeRange){skEndShovnikHeal(e);return false}
    const from=new L(p.x,p.y+e.height*.65,p.z),to=q.mesh.position.clone().add(new L(0,q.height*.55,0));
    if(from.distanceTo(to)>s.healRange+.35||!skShovnikVisible(from,to)){skEndShovnikHeal(e);return false}
    const before=a.time;a.time=Math.min(a.duration,a.time+dt);e.moveSpeed=0;
    e.mesh.rotation.y=Math.atan2(q.mesh.position.x-p.x,q.mesh.position.z-p.z);
    const active=Math.max(0,a.time-Math.max(before,s.windup));
    if(active>0)skShovnikHealTick(e,a,active);
    if(a.time>=a.duration)skEndShovnikHeal(e);
    return true;
  }
  if(distance<s.meleeRange){e.intentTarget=null;return false}
  // Re-evaluate the support target at a bounded rate, rather than scan the horde every frame.
  if(st>=(e.healSearchAt||0)){
    e.healSearchAt=st+.35;e.healTarget=skShovnikTarget(e);
    const q=e.healTarget;
    const anchor=q||Ht.filter(q=>q!==e&&q.hp>0&&!q.kind.shovnikRole&&Math.abs(q.mesh.position.y-p.y)<1).reduce((best,q)=>!best||p.distanceToSquared(q.mesh.position)<p.distanceToSquared(best.mesh.position)?q:best,null);
    const center=anchor?.mesh.position||p, dx=center.x-O.x,dz=center.z-O.z,len=Math.hypot(dx,dz)||1;
    e.intentTarget={x:center.x+dx/len*(anchor?s.followGap:4),y:center.y,z:center.z+dz/len*(anchor?s.followGap:4)};
    if(distance<s.retreatRange){const dx=p.x-O.x,dz=p.z-O.z,len=Math.hypot(dx,dz)||1;e.intentTarget={x:p.x+dx/len*4,y:p.y,z:p.z+dz/len*4}}
  }
  const q=e.healTarget;
  if(q?.hp>0&&q.hp<q.maxHp&&e.ability<=0&&distance>s.retreatRange*.75){
    const to=q.mesh.position.clone().add(new L(0,q.height*.55,0));
    const origin=skShovnikOrigin(e);
    if(origin.distanceTo(to)<=s.healRange&&skShovnikVisible(origin,to)){
      e.healAction={target:q,time:0,duration:s.castDuration,damageTime:0,variant:e.healVariant||0,mist:skShovnikMist(role==="beam"?16:10)};
      e.healVariant=(e.healVariant||0)+1;e.ability=s.castDuration+s.healCooldown;e.moveSpeed=0;return true;
    }
  }
  return false;
}
function skShovnikDeathCloud(e){
  const p=e.mesh.position,s=e.kind.ability;
  const mist=skShovnikMist(14), y=skFloor(p.x,p.z,p.y,false);
  skShovnikClouds.push({x:p.x,y,z:p.z,age:0,seconds:s.cloudDuration,radius:s.cloudRadius,rate:s.healPerSecond,damage:s.cloudDamage,interval:s.damageInterval,damageTime:0,mist});
}
function skShovnikCloudContains(f,p){
  return Math.hypot(p.x-f.x,p.z-f.z)<f.radius&&p.y>=f.y-.1&&p.y<f.y+2.6&&Bn(f.x,f.y+.7,f.z,p.x,Math.max(f.y+.2,p.y),p.z);
}
function skShovnikEffectsTick(dt){
  for(const e of Ht){
    const a=e.healAction;if(!a)continue;
    const origin=skShovnikOrigin(e),end=a.target.mesh.position.clone().add(new L(0,a.target.height*.55,0));
    if(e.kind.shovnikRole==="spray")end.copy(end.sub(origin).normalize().multiplyScalar(e.kind.ability.healRange).add(origin));
    const ready=a.time>=e.kind.ability.windup;a.mist.visible=ready;
    for(let i=0;i<a.mist.children.length;i++){
      const puff=a.mist.children[i],t=((st*.65+i/a.mist.children.length)%1),spread=e.kind.shovnikRole==="spray"?.15+t*.63:.09;
      puff.position.lerpVectors(origin,end,t);puff.position.x+=Math.sin(st*2+i*2.4)*spread;puff.position.y+=Math.cos(st*2+i*2.4)*spread;
      puff.scale.setScalar(e.kind.shovnikRole==="spray"?.28+t*1.1:Math.max(.45,origin.distanceTo(end)/a.mist.children.length*1.6)+Math.sin(t*Math.PI)*.15);puff.quaternion.copy(At.quaternion);
    }
  }
  for(let k=skShovnikClouds.length-1;k>=0;k--){
    const f=skShovnikClouds[k],active=Math.min(dt,f.seconds-f.age);f.age+=active;
    for(const q of Ht)if(q.hp>0&&q.hp<q.maxHp&&skShovnikCloudContains(f,q.mesh.position.clone().add(new L(0,q.height*.45,0))))q.hp=Math.min(q.maxHp,q.hp+f.rate*active);
    f.damageTime+=active;
    while(f.damageTime>=f.interval){f.damageTime-=f.interval;if(ht==="play"&&skShovnikCloudContains(f,new L(O.x,O.y+.8,O.z)))pl(Math.round(f.damage*skDifficulty.damage))}
    const fade=Math.min(1,f.age/.18,(f.seconds-f.age)/.7);f.mist.userData.mistMaterial.opacity=.30*Math.max(0,fade);
    for(let i=0;i<f.mist.children.length;i++){
      const puff=f.mist.children[i],angle=i*2.39996,spread=f.radius*(.22+i%4*.17);
      puff.position.set(f.x+Math.sin(angle+f.age*.08)*spread,f.y+.45+i%3*.55+Math.sin(f.age*1.3+i)*.15,f.z+Math.cos(angle+f.age*.08)*spread);
      puff.scale.setScalar(f.radius*.83);puff.quaternion.copy(At.quaternion);
    }
    if(f.age>=f.seconds){skDisposeShovnikMist(f.mist);skShovnikClouds.splice(k,1)}
  }
}
function skShovnikBurst(e,hit){
  e.gibbed=true;
  const skin=e.gruntRig?.skin;
  if(!skin||Math.hypot(e.mesh.position.x-O.x,e.mesh.position.z-O.z)>46)return;
  e.mesh.updateMatrixWorld(true);skin.skeleton.update();
  const geometry=skin.geometry,idx=geometry.index.array,groups=Array.from({length:6},()=>[]),sample=new L();
  for(let i=0;i<idx.length;i+=3){
    skin.getVertexPosition(idx[i],sample);
    const key=(sample.x<0?0:1)+(sample.z<-.3?0:sample.z>.25?4:2);groups[key].push(idx[i],idx[i+1],idx[i+2]);
  }
  const pivot=e.mesh.position.clone().add(new L(0,e.height*.5,0));
  groups.forEach((group,k)=>{
    if(!group.length)return;
    const positions=[],uv=[],indices=[],used=new Map();
    for(const old of group){if(!used.has(old)){used.set(old,used.size);skin.getVertexPosition(old,sample).applyMatrix4(skin.matrixWorld).sub(pivot);positions.push(sample.x,sample.y,sample.z);const tex=geometry.attributes.uv;uv.push(tex?tex.getX(old):0,tex?tex.getY(old):0)}indices.push(used.get(old))}
    const geo=new kt();geo.setAttribute("position",new gt(positions,3));geo.setAttribute("uv",new gt(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
    const piece=new je(geo,skin.material);piece.position.copy(pivot);tt.add(piece);ns(kr,48);
    const angle=k*2.39996;kr.push({mesh:piece,ownedGeometry:true,age:0,vx:Math.sin(angle)*3+(hit?.direction?.x||0),vz:Math.cos(angle)*3+(hit?.direction?.z||0),vy:2.5+k%3*.5});
  });
}
function skShovnikDeath(e,hit){
  skEndShovnikHeal(e);
  if(e.kind.shovnikRole==="bug"){skShovnikDeathCloud(e);skShovnikBurst(e,hit);ri(75,.23,.08,"sawtooth",35)}
}
function skResetShovniks(){
  for(const e of Ht)skEndShovnikHeal(e);
  for(const f of skShovnikClouds)skDisposeShovnikMist(f.mist);
  skShovnikClouds.length=0;
}
