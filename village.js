import * as T from 'three';

const paint = color => new T.MeshStandardMaterial({color, roughness:.74});
const lit = color => new T.MeshBasicMaterial({color});
const timber = paint(0x562f27), brass = paint(0xe0a456), cream = paint(0xffe1ac);
const honey = lit(0xffda81), frame = paint(0x203234);
const themes = [
  ['Bakery',0xa94832,0xffbf72],
  ['Book Nook',0x226259,0x96d6bc],
  ['Toy Workshop',0x335488,0xffce67],
  ['Gingerbread House',0x913953,0xffa9ba]
];
const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1,16,12);
function shape(parent,geo,m,x,y,z,w,h,d) {
  const o = new T.Mesh(geo,m);
  o.scale.set(w,h,d);
  o.position.set(x,y,z);
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
const block = (p,...a) => shape(p,cube,...a);
const ball = (p,...a) => shape(p,sphere,...a);

// GLB facades are single meshes. A freestanding hinged frame hides the scene cut.
function door(parent,x,z,yaw,color) {
  const porch = new T.Group(), pivot = new T.Group();
  porch.position.set(x,0,z);
  porch.rotation.y = yaw;
  parent.add(porch);
  block(porch,honey,0,1.1,0,1.46,2.2,.08);
  for(const s of [-1,1]) block(porch,frame,.78*s,1.1,0,.15,2.25,.32);
  block(porch,timber,0,2.26,0,1.86,.18,.48);
  block(porch,honey,0,2.18,.17,1.55,.045,.07);
  pivot.position.set(-.71,0,.09);
  porch.add(pivot);
  block(pivot,color,.71,1.09,0,1.42,2.16,.12);
  block(pivot,timber,.71,1.5,.07,1.04,.93,.07);
  for(const a of [.49,.93]) for(const b of [1.30,1.71])
    block(pivot,honey,a,b,.12,.37,.33,.04);
  block(pivot,frame,.71,.52,.07,1.09,.68,.05);
  block(pivot,color,.71,.52,.11,.96,.56,.05);
  ball(pivot,brass,1.24,.96,.18,.09,.09,.09);
  return pivot;
}

export function frontage(scene,t,kind,index,yaw,depth) {
  const normal = new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const entry = t.pos.clone().setY(0).addScaledVector(normal,depth+.09);
  const pivot = door(scene,entry.x,entry.z,yaw,paint(themes[kind][1]));
  const porch=pivot.parent;
  if(kind===0){
    entry.x+=1.02*Math.cos(yaw);
    entry.z-=1.02*Math.sin(yaw);
    porch.position.copy(entry);
  }
  // Tie recessed shop fronts to the doorway with a timber vestibule.
  for(const side of [-1,1]){
    block(porch,timber,side*.78,1.11,-.78,.15,2.22,1.6);
    block(porch,brass,side*.78,1.1,.17,.035,2.08,.04);
  }
  block(porch,timber,0,2.29,-.73,1.93,.18,1.98);
  block(porch,cream,0,2.42,-.73,2,.1,2.07);
  block(porch,timber,0,.036,-.45,1.96,.072,1.94);
  block(porch,paint(0x932735),0,.055,.77,1.55,.02,.87);
  const badge=ball(porch,honey,0,2.23,.28,.13,.13,.06);
  return {badge,kind,normal,entry,pivot,yaw,target:t,label:themes[kind][0]+' · '+String(index+1).padStart(2,'0')};
}

export function interior(kind) {
  const room = new T.Scene(), solids = [];
  const accent = paint(themes[kind][1]), trim = paint(themes[kind][2]);
  const pine = paint(0x935035), red = paint(0xc23d39), blue = paint(0x3e799c);
  const solid = (m,x,y,z,w,h,d) => {
    solids.push({x,z,hx:w/2,hz:d/2,top:y+h/2});
    return block(room,m,x,y,z,w,h,d);
  };
  room.background = new T.Color(0x362125);
  room.add(new T.HemisphereLight(0xffefda,0xe6ab91,1.6));
  const lamp = new T.PointLight(0xffc382,34,11,1.7);
  lamp.position.set(0,3.45,-.7);
  room.add(lamp);
  const wall = paint(0xf1cf98);
  for(let i=0;i<20;i++) block(room,i%2?pine:timber,0,-.065,i*.5-4.75,10,.13,.496);
  block(room,timber,0,4.89,0,10,.2,10);
  for(let i=-4;i<=4;i+=2) block(room,pine,i,4.68,0,.23,.26,10);
  for(let i=0;i<4;i++) {
    const side = new T.Group();
    side.rotation.y = i*Math.PI/2;
    room.add(side);
    block(side,wall,0,2.4,-5.1,10,4.8,.2);
    block(side,accent,0,.62,-4.97,10,1.24,.09);
    block(side,timber,0,1.23,-4.89,10,.12,.15);
    for(const x of [-4.8,-1.6,1.6,4.8]) block(side,timber,x,2.4,-4.88,.22,4.8,.24);
    for(let k=0;k<17;k++) {
      const x=(k-8)*.56;
      ball(side,k%3?honey:lit(0xff9270),x,3.79+.31*Math.cos(x*1.9),-4.68,.066,.085,.066);
    }
    if(i===2) continue;
    block(side,timber,0,2.54,-4.81,2.56,2.42,.15);
    for(const x of [-.56,.56]) for(const y of [2,3.08])
      block(side,lit(y===2?0x81adc9:0x385480),x,y,-4.7,1.02,.99,.1);
    block(side,cream,0,1.38,-4.6,2.7,.1,.4);
    for(const x of [-1.23,1.23]) block(side,accent,x,2.48,-4.52,.47,2.5,.23);
  }
  const pivot = door(room,0,4.79,Math.PI,accent);
  block(room,accent,0,.014,0,4.4,.025,6.5);
  block(room,trim,0,.031,0,4,.01,6.1);
  block(room,accent,0,.042,0,3.78,.01,5.86);
  for(let i=-2;i<=2;i++) block(room,trim,0,.054,i,.47,.01,.47).rotation.y=Math.PI/4;
  for(const s of [-1,1]) {
    const x=3.15*s;
    solid(timber,x,1.54,-4.26,2.55,3.08,.85);
    for(let row=0;row<4;row++) {
      const y=.34+row*.72;
      block(room,pine,x,y,-3.74,2.58,.12,.52);
      for(let i=0;i<6;i++){
        const at=x-1+i*.4, mat=[red,blue,trim,cream,accent][(row+i)%5];
        if(kind===1) {
          const h=.3+(i+row)%4*.08;
          block(room,mat,at,y+.06+h/2,-3.66,.32,h,.32);
          block(room,brass,at,y+.16,-3.49,.27,.035,.02);
        } else if(kind===0) {
          ball(room,brass,at,y+.21,-3.67,.186,.15,.23);
          for(const dx of [-.07,.07]) block(room,cream,at+dx,y+.339,-3.67,.025,.02,.2);
        } else if(kind===2) {
          block(room,mat,at,y+.22,-3.65,.32,.32,.32);
          ball(room,cream,at,y+.22,-3.48,.085,.085,.03);
        } else {
          block(room,cream,at,y+.22,-3.66,.04,.36,.04);
          ball(room,mat,at,y+.42,-3.66,.17,.17,.1);
        }
      }
    }
    solid(accent,s*3.69,.48,0,1.45,.96,4.4);
    block(room,cream,s*3.69,1,0,1.6,.12,4.5);
    for(let i=-1;i<=1;i++) {
      const z=i*1.53;
      if(kind===0 || kind===3) {
        for(let k=0;k<3;k++) {
          const r=.47-.105*k;
          shape(room,new T.CylinderGeometry(1,1,1,24),k%2?cream:kind===0?pine:red,s*3.69,1.18+k*.22,z,r,.22,r);
        }
        ball(room,red,s*3.69,1.78,z,.1,.12,.1);
      } else if(kind===1) {
        for(let j=0;j<4;j++) block(room,j%2?pine:blue,s*3.69,1.13+j*.15,z,.65,.14,.85).rotation.y=.22*j;
      } else {
        block(room,red,s*3.69,1.39,z,.56,.38,1.03);
        block(room,blue,s*3.69,1.74,z+.23,.59,.43,.53);
        for(const a of [-1,1]) for(const b of [-1,1])
          ball(room,timber,s*3.69+a*.29,1.23,z+b*.32,.085,.17,.17);
      }
    }
    block(room,timber,s*2,4.18,0,.045,1.25,.045);
    ball(room,honey,s*2,3.56,0,.29,.32,.29);
  }
  solid(timber,0,.51,-3.36,1.24,1.02,1.24);
  block(room,brass,0,1.05,-3.36,1.4,.12,1.4);
  const gift=christmasGift(kind);
  gift.group.position.set(0,1.11,-3.36);
  room.add(gift.group);
  return {room,solids,pivot,gift,accent};
}

export function winterSky(scene) {
  const material = new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{time:{value:0},dawn:{value:0}},
    vertexShader:`varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
      uniform float time,dawn;
      void main(){
        vec3 p=normalize(v);
        float h=max(p.y,0.);
        vec3 c=mix(vec3(.136,.235,.39),vec3(.012,.024,.105),smoothstep(0.,.65,h));
        float u=p.x*5.+p.z*3.+time*.09;
        float y=h-.27-.08*sin(u)-.05*sin(3.*u);
        float curtain=exp(-abs(y)*9.)*smoothstep(-.06,.04,y)*(.65+.24*sin(55.*u)+.11*sin(81.*u));
        c+=mix(vec3(.02,.59,.46),vec3(.33,.14,.58),smoothstep(.0,.22,y))*curtain;
        vec2 grid=p.xz/(h+.2)*120.;
        float seed=fract(sin(dot(floor(grid),vec2(41.7,67.3)))*4567.);
        c+=step(.982,seed)*(1.-smoothstep(.03,.14,length(fract(grid)-.5)))*smoothstep(.08,.3,h);
        float m=distance(p,normalize(vec3(-.4,.35,-1.)));
        c+=vec3(.9,.89,.76)*(1.-smoothstep(.064,.066,m))+.2*exp(-m*8.);
        gl_FragColor=vec4(mix(c,mix(vec3(1.,.68,.45),vec3(.28,.58,.84),h),dawn),1.);
      }`
  });
  const sky = new T.Mesh(new T.SphereGeometry(190,48,24),material);
  sky.renderOrder=-1;
  scene.add(sky);
  return (camera,time,dawn)=>{
    sky.position.copy(camera.position);
    material.uniforms.time.value=time;
    material.uniforms.dawn.value=dawn;
  };
}

// Use a repeatable, staggered tile so each street can share the same material.
export function paving(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#454552';
  ctx.fillRect(0,0,512,512);
  for(let j=0;j<16;j++) for(let i=-1;i<8;i++){
    const x=i*64+j%2*32,y=j*32;
    ctx.fillStyle=['#89818a','#747584','#656573','#847883','#706c7a'][(i+8+j*j+3*j*i+500)%5];
    ctx.beginPath();ctx.roundRect(x+1,y+1,62,30,5);ctx.fill();
    ctx.fillStyle='#ffffff24';
    ctx.fillRect(x+5,y+2,54,2);
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(2,9);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export const treasures=['Golden Star','Winter Ruby','Silver Snowflake','Pocket Pine'];
const colors=[0xb9122a,0x006447,0x244c83,0x86214b];
function ornament(type){
  const group=new T.Group();
  if(type===0){
    const outline=new T.Shape();
    for(let i=0;i<10;i++){
      const r=i%2?.118:.245,a=i*Math.PI/5;
      outline[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
    }
    outline.closePath();
    group.add(new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.052,bevelThickness:.014,bevelSize:.015}),honey));
  }else if(type===1){
    const gem=new T.MeshStandardMaterial({color:0xff174a,emissive:0x78001a,flatShading:true,roughness:.12});
    shape(group,new T.OctahedronGeometry(1,0),gem,0,0,0,.23,.31,.23);
    shape(group,new T.TorusGeometry(.18,.021,8,24),honey,0,0,0,1,1,1).rotation.x=1.57;
  }else if(type===2){
    const frost=lit(0xb2f6ff);
    for(let i=0;i<6;i++){
      const arm=new T.Group();arm.rotation.z=i*Math.PI/3;group.add(arm);
      block(arm,frost,0,.13,0,.028,.26,.03);
      for(const s of [-1,1])block(arm,frost,.034*s,.179,0,.023,.108,.032).rotation.z=-s*.77;
    }
  }else{
    const green=paint(0x18ad72);
    for(let i=0;i<3;i++)shape(group,new T.ConeGeometry(1,1,10),green,0,i*.137-.125,0,.225-i*.044,.265,.225-i*.044);
    ball(group,honey,0,.29,0,.04,.04,.04);
    block(group,timber,0,-.26,0,.09,.12,.09);
  }
  return group;
}

export function christmasGift(kind){
  const group=new T.Group(), lid=new T.Group();
  const paper=paint(colors[kind]), ribbon=kind===2?cream:brass;
  const inner=paint(0x3f1320);
  group.add(lid);lid.position.set(0,.59,-.4);
  block(group,inner,0,.03,0,.8,.06,.8);
  for(const sign of [-1,1]){
    block(group,paper,0,.31,.38*sign,.8,.60,.04);
    block(group,paper,.38*sign,.31,0,.04,.60,.74);
    block(group,ribbon,0,.3,.407*sign,.11,.6,.02);
    block(group,ribbon,.407*sign,.3,0,.02,.6,.11);
    for(const x of [-.24,.24])for(const y of [.16,.43]){
      for(let i=0;i<3;i++)block(group,cream,x,y,.404*sign,.014,.127,.009).rotation.z=i*Math.PI/3;
    }
    const bow=new T.Mesh(new T.TorusGeometry(.135,.032,9,22),ribbon);
    bow.scale.y=.61;bow.rotation.z=sign*.48;bow.position.set(.125*sign,.23,.4);lid.add(bow);
    block(lid,ribbon,.12*sign,.169,.53,.083,.02,.29).rotation.y=.58*sign;
    ball(lid,paint(0x138348),.115*sign,.166,.746,.117,.034,.061).rotation.y=sign*.32;
  }
  block(lid,paper,0,.074,.4,.86,.146,.86);
  block(lid,ribbon,0,.076,.4,.119,.16,.87);
  block(lid,ribbon,0,.076,.4,.87,.16,.119);
  ball(lid,ribbon,0,.209,.4,.074,.074,.065);
  for(let i=-1;i<2;i++)ball(lid,paint(0xde1633),i*.046,.204,.806,.034,.04,.034);
  const prize=ornament(kind);
  group.add(prize);
  const sparks=new T.Group();
  for(let i=0;i<14;i++)ball(sparks,honey,0,0,0,.017,.042,.017);
  group.add(sparks);
  let progress=0,open=false;
  function update(dt,t){
    if(open)progress=Math.min(1,progress+dt*.72);
    const lift=T.MathUtils.smoothstep(progress,.24,.83);
    lid.rotation.x=-1.93*T.MathUtils.smoothstep(progress,0,.45);
    lid.rotation.z=progress>0&&progress<.24?.052*Math.sin(progress*65):0;
    prize.visible=lift>0;
    prize.position.y=.32+lift*(.91+.06*Math.sin(2*t));
    prize.rotation.y=t*1.8;
    prize.scale.setScalar(.25+.75*lift);
    sparks.visible=progress>.16&&progress<1;
    if(sparks.visible)sparks.children.forEach((s,i)=>{
      const p=(progress-.16)/.84,a=i*2.4,r=p*(.55+i%3*.17);
      s.position.set(Math.cos(a)*r,.5+Math.sin(p*2.53)*(1+i%4*.24),Math.sin(a)*r);
      s.scale.y=.05*(1-p);
    });
  }
  function reset(done){open=done;progress=done?1:0;update(0,0);}
  reset(false);
  return {group,reset,update,kind,open(){open=true;}};
}

export function crown(){
  const g=new T.Group();
  shape(g,new T.CylinderGeometry(.126,.115,.045,24),brass,0,0,0,1,1,1);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,x=.114*Math.sin(a),z=.114*Math.cos(a);
    shape(g,new T.ConeGeometry(.042,.092,6),brass,x,.057,z,1,1,1);
    ball(g,honey,x,.108,z,.012,.012,.012);
    ball(g,lit(i%2?0xff3652:0x64ffdc),1.08*x,.005,1.08*z,.016,.016,.016);
  }
  return g;
}
