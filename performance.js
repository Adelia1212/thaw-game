import * as T from 'three';
import {lines, clips} from 'elf-voice';

// The channel is separate from the music bus. A newer scene cancels stale speech.
export function storyteller(S) {
  let source=null, epoch=0, pending=null, until=0, nextWalk=0, walk=0, plaza=false;
  const caption=document.querySelector('#words'), panel=document.querySelector('#dialogue');
  const sound=new Uint8Array(256);
  const spec=new Uint8Array(128);
  let analyser;
  const pose=new T.Vector4();
  function clear(){
    epoch++;
    if(source) source.stop();
    source=null; pending=null; until=0; panel.hidden=true;
    if(S.audio) S.audio.master.gain.value=S.muted?0:.45;
  }
  async function say(id,wait=false){
    const {ctx,master}=S.audio;
    if(wait && ctx.currentTime<until){pending=id;return;}
    clear();
    const ticket=epoch;
    caption.textContent=lines[id];
    panel.hidden=false;
    until=ctx.currentTime+Math.max(3,lines[id].length*.062);
    nextWalk=S.elapsed+14;
    if(!analyser){
      analyser=ctx.createAnalyser();
      analyser.fftSize=256;
      analyser.smoothingTimeConstant=.25;
      analyser.connect(ctx.destination);
    }
    try{
      const data=Uint8Array.from(atob(clips[id]),c=>c.charCodeAt(0));
      const buf=await ctx.decodeAudioData(data.buffer);
      if(ticket!==epoch)return;
      until=ctx.currentTime+buf.duration+.18;
      if(S.muted)return;
      master.gain.value=.095;
      source=ctx.createBufferSource();
      source.buffer=buf;
      source.connect(analyser);
      source.start();
    }catch(error){ console.warn('Speech playback:',error.message); }
  }
  function update(dt,active,crossing){
    const now=S.audio.ctx.currentTime;
    if(until && now>=until){
      const more=pending;
      clear();
      if(more!==null)say(more);
    }
    if(S.explore&&!active&&!crossing&&!until&&S.elfSpeedNow>0){
      if(!plaza&&S.elfPos.length()<9){plaza=true;say(7);}
      else if(S.elapsed>nextWalk)say(walk++===0?1:8+(walk-2)%7);
    }
    let energy=0, bright=0;
    if(source){
      analyser.getByteTimeDomainData(sound);
      analyser.getByteFrequencyData(spec);
      for(const x of sound) energy+=((x-128)/128)**2;
      energy=Math.min(1,Math.sqrt(energy/sound.length)*6);
      for(let i=0;i<spec.length;i++)if(i* S.audio.ctx.sampleRate/256>1800)bright+=spec[i];
      bright=Math.min(1,bright/4400);
    }
    const t=S.elapsed, blink=Math.max(0,1-Math.abs((t+.45)%3.84-.52)/.105);
    pose.x=T.MathUtils.damp(pose.x,energy,energy>pose.x?37:18,dt);
    pose.y=T.MathUtils.damp(pose.y,bright,24,dt);
    pose.z=blink;
    pose.w=T.MathUtils.damp(pose.w,until ? .67+.28*Math.sin(t*4):.06,9,dt);
  }
  return {say,update,clear,pose,get talking(){return until>0;}};
}

// Work in the GLB's bind coordinates, before skeletal animation moves the face.
function expression(mesh,pose){
  const mat=mesh.material=mesh.material.clone();
  mat.onBeforeCompile=shader=>{
    shader.uniforms.muse={value:pose};
    const pre='varying vec3 restPoint; uniform vec4 muse;\n';
    shader.vertexShader=pre+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      restPoint=position;
      if(position.z>.05 && position.y>.94){
        vec2 f=vec2(abs(position.x),position.y);
        float brow=1.-smoothstep(.008,.036,length((f-vec2(.051,1.127))*vec2(.76,1.38)));
        transformed.y+=brow*.009*muse.w;
        float jaw=1.-smoothstep(.012,.059,length(f-vec2(.0,1.005)));
        transformed.y-=jaw*.010*muse.x;
        transformed.z+=jaw*.004*muse.x*(1.-muse.y);
        float cheek=1.-smoothstep(.0,.033,length(f-vec2(.057,1.044)));
        transformed.y+=cheek*.003*muse.w;
      }`);
    shader.fragmentShader=pre+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(restPoint.z>.047 && restPoint.y>.95){
        vec2 f=vec2(abs(restPoint.x),restPoint.y);
        vec2 e=(f-vec2(.050,1.084))/vec2(.031,.025);
        float lid=1.-smoothstep(.84,1.04,length(e));
        float edge=1.25-1.68*muse.z-.45*e.x*e.x;
        float cover=smoothstep(edge-.07,edge+.04,e.y)*lid*smoothstep(.03,.21,muse.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.47,.28)*(.95+.09*e.y),cover);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.014,.009),lid*(1.-smoothstep(.04,.13,abs(e.y-edge)))*muse.z);
        float width=.020+.006*muse.w+.007*muse.y-.006*muse.x;
        float x=f.x/width;
        float smile=.004*muse.w*x*x;
        float y=f.y-1.0205-smile+.002*muse.x;
        float height=.0014+.011*muse.x;
        float d=length(vec2(x,y/height));
        vec3 inner=mix(vec3(.072,.006,.012),vec3(.65,.086,.105),1.-smoothstep(.52,.84,length(vec2(x,y/height+.9))));
        inner=mix(inner,vec3(1.,.90,.74),smoothstep(.24,.42,y/height)*smoothstep(.17,.52,muse.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.15,.115),.67*(1.-smoothstep(.84,1.3,length(vec2(x,y/(height+.002))))));
        diffuseColor.rgb=mix(diffuseColor.rgb,inner,1.-smoothstep(.84,1.04,d));
      }`);
  };
}

function anchor(mesh,index){
  const group=new T.Group();
  group.matrix.multiplyMatrices(mesh.skeleton.boneInverses[index],mesh.bindMatrix);
  group.matrixAutoUpdate=false;
  mesh.skeleton.bones[index].add(group);
  return group;
}
const skin=new T.MeshStandardMaterial({color:0xffae81,roughness:.72});
const nail=new T.MeshStandardMaterial({color:0xffc8b0,roughness:.48});
const oval=new T.SphereGeometry(1,12,9);
function ellipsoid(parent,m,x,y,z,a,b,c){
  const part=new T.Mesh(oval,m);
  part.position.set(x,y,z);part.scale.set(a,b,c);parent.add(part);
  return part;
}
function hand(mesh,side){
  const root=anchor(mesh,side>0?11:15);
  const palm=new T.Group();
  palm.scale.x=side;
  root.add(palm);
  const fingers=[];
  // The original palm ends at the knuckles. Replace the fused fingertips.
  const pos=mesh.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=side*pos.getX(i),z=pos.getZ(i);
    if(x>.512){
      const cutoff=z>.042 ? .523 : .55;
      if(x>cutoff)pos.setX(i,side*(cutoff+.025*(x-cutoff)));
      if(z>.05)pos.setZ(i,.05+(z-.05)*.08);
    }
  }
  pos.needsUpdate=true;
  ellipsoid(palm,skin,.522,.88,.002,.045,.024,.046);
  for(let i=0;i<5;i++){
    const thumb=i===4, r=[.0108,.0114,.0104,.0093,.013][i];
    const lengths=thumb?[.037,.027]:[.039,.026,.021].map(n=>n*[1,1.08,.96,.78][i]);
    let parent=palm;
    const joints=[];
    lengths.forEach((length,k)=>{
      const joint=new T.Group();
      if(k)joint.position.x=lengths[k-1];
      else joint.position.set(thumb ? .511:.548,thumb ? .865:.878,thumb ? .035:.029-i*.021);
      parent.add(joint);
      const radius=r*(1-.115*k);
      ellipsoid(joint,skin,length*.5,0,0,length*.5+.005,radius,radius);
      ellipsoid(joint,skin,0,0,0,radius*1.02,radius,radius);
      if(k===lengths.length-1)ellipsoid(joint,nail,length*.65,radius*.87,0,length*.32,.0017,radius*.68);
      joints.push(joint);parent=joint;
    });
    fingers.push(joints);
  }
  return {palm,animate(t,gesture){
    fingers.forEach((joints,i)=>{
      const grip=side<0 ? .81+.055*Math.sin(t*2+i):.23+.05*Math.sin(t*2+i)-gesture*.16;
      joints.forEach((j,k)=>{
        if(i===4){j.rotation.y=k ? .29:-.84+grip*.28;j.rotation.z=-.25-grip*.51;}
        else{
          j.rotation.z=-grip*[1.06,1.56,.92][k]*(1+i*.048);
          j.rotation.y=k?0:(i-1.5)*(.07+.11*gesture);
        }
      });
    });
  }};
}

export function actor(S,story){
  const mesh=S.elf.getObjectByProperty('isSkinnedMesh',true);
  const head=mesh.skeleton.bones[5], neck=mesh.skeleton.bones[4];
  const face=anchor(mesh,5), right=hand(mesh,-1), left=hand(mesh,1);
  expression(mesh,story.pose);
  const portrait=new T.OrthographicCamera(-.17,.17,.17,-.17,.02,2);
  portrait.layers.set(1);
  S.elf.traverse(o=>o.layers.enable(1));
  const light=new T.HemisphereLight(0xfff6ea,0xffd8bc,2.15);
  const key=new T.DirectionalLight(0xfff3db,1.04);
  key.position.set(-2,3,3);
  key.layers.set(1);S.elf.add(key,key.target);
  light.intensity=1.62;
  light.layers.set(1);
  S.elf.add(light);
  const point=new T.Vector3(), aim=new T.Vector3(), grip=new T.Vector3();
  // Swing the free arm towards the prize in character space, after mixing locomotion.
  const shoulder=mesh.skeleton.bones[9], elbow=mesh.skeleton.bones[10];
  const axis=new T.Vector3(), rotation=new T.Quaternion(), parentQ=new T.Quaternion();
  function lift(bone,amount){
    bone.parent.getWorldQuaternion(parentQ);
    axis.set(1,0,0).applyQuaternion(S.elf.quaternion).applyQuaternion(parentQ.invert());
    bone.quaternion.premultiply(rotation.setFromAxisAngle(axis,-amount));
  }
  // The mixer can skip keyframes with unchanged values. Remove our additions first.
  const driven=[head,neck,shoulder,elbow];
  const basePose=driven.map(bone=>bone.quaternion.clone());
  const panel=document.querySelector('#portrait');
  return {
    restore(){driven.forEach((bone,i)=>bone.quaternion.copy(basePose[i]));},
    update(){
      driven.forEach((bone,i)=>basePose[i].copy(bone.quaternion));
      const t=S.elapsed, amount=story.pose.w;
      head.rotation.y+=amount*.12*Math.sin(t*2.6);
      head.rotation.x+=amount*.064*Math.sin(t*5)+story.pose.x*.065;
      neck.rotation.z+=amount*.075*Math.cos(t*2);
      const reach=Math.max(0,1-Math.abs(t-(S.giftAt??-10)-.46)/.56);
      const gesture=amount*(S.elfSpeedNow<.1 ? .28:.04)*(.58+.42*Math.sin(t*3));
      lift(shoulder,reach*.86+gesture);
      lift(elbow,reach*.52+gesture*1.65);
      right.animate(t,0); left.animate(t,Math.max(amount,reach));
      right.palm.localToWorld(grip.set(.566,.853,.006));
      return grip;
    },
    draw(renderer,scene){
      if(!story.talking || !panel.offsetWidth)return;
      const b=panel.getBoundingClientRect();
      const size=Math.round(b.width), x=Math.round(b.left),y=Math.round(innerHeight-b.bottom);
      face.localToWorld(aim.set(0,1.064,.016));
      point.set(0,.015,.58).applyQuaternion(S.elf.quaternion);
      portrait.position.copy(aim).add(point);portrait.lookAt(aim);
      const background=scene.background,visibility=S.elf.visible;
      S.elf.visible=true;scene.background=null;
      renderer.setClearColor(0x183347,1);
      renderer.setScissorTest(true);renderer.setScissor(x,y,size,size);
      renderer.setViewport(x,y,size,size);
      renderer.render(scene,portrait);
      renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);
      S.elf.visible=visibility;scene.background=background;
    }
  };
}
