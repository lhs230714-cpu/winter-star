function createMemoryNebula(){
 const layer=document.createElement('canvas');layer.id='memory-nebula';layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:0;opacity:0';document.body.prepend(layer);
 const pen=layer.getContext('2d'),atlas=document.createElement('canvas');atlas.width=360;atlas.height=224;
 const g=atlas.getContext('2d'),data=g.createImageData(atlas.width,atlas.height);
 const hash=(x,y)=>{const n=sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
 function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);}
 function cloud(x,y){let value=0,weight=.52;for(let i=0;i<5;i++){value+=weight*noise(x,y);x=x*2.03+17.1;y=y*2.01-9.3;weight*=.5;}return value;}
 for(let y=0;y<atlas.height;y++)for(let x=0;x<atlas.width;x++){
  const u=x/atlas.width,v=y/atlas.height,warp=cloud(u*3.8+4,v*3.2-2),n=cloud(u*5.8+warp*2,v*5.5+warp*1.8);
  const band=Math.exp(-Math.pow((v-.48+.20*sin(u*5.3+warp*2))/.29,2)),wisps=Math.pow(clamp((n-.22)/.65),1.55);
  const purple=.5+.5*sin(u*4.7+v*2.3+warp*3),at=(y*atlas.width+x)*4;
  const heart=Math.exp(-Math.pow((u-.5)/.31,2)-Math.pow((v-.49)/.36,2));
  data.data[at]=mix(35,102,purple)+heart*25;data.data[at+1]=mix(48,36,purple)+heart*5;data.data[at+2]=mix(130,137,purple)+heart*15;data.data[at+3]=Math.round((.10+.68*wisps+heart*.17)*band*205);
 }
 g.putImageData(data,0,0);let last=-1;
 return {layer,draw(t,amount){layer.style.opacity=String(amount*.85);if(amount===0)return;if(layer.width!==Math.round(W*.6)||layer.height!==Math.round(H*.6)){layer.width=Math.round(W*.6);layer.height=Math.round(H*.6);last=-1;}if(t-last<1/24)return;last=t;
  const w=layer.width,h=layer.height;pen.clearRect(0,0,w,h);pen.save();pen.translate(w*.5,h*.5);pen.rotate(-.10+.018*sin(t*.018));pen.globalAlpha=.8;pen.drawImage(atlas,-w*.70+w*.025*sin(t*.021),-h*.73+h*.035*cos(t*.016),w*1.4,h*1.46);pen.globalCompositeOperation='screen';pen.globalAlpha=.22;pen.scale(-1,1);pen.drawImage(atlas,-w*.72,-h*.65,w*1.5,h*1.5);pen.restore();
 }};
}
// Shared camera for photographs, inner streams and outer orbits. Positive depth is nearer.
function memoryProject(x,y,z){
 const depth=z*.975+y*.22,vertical=y*.975-z*.22,d=9/(9-depth*.65),scale=Math.min(H*.14,W*.115);
 return [W*.5+scale*x*d,H*.49-scale*vertical*d,d,depth];
}
// All outer paths share one rigid 14-degree tilt, preserving their common rotation direction.
function memoryOrbitWorld(radius,phase,height){const c=.9702957263,s=.2419218956,x=radius*cos(phase)*1.35*Math.max(1,W/H/1.6);return [x*c-height*s,x*s+height*c,radius*sin(phase)*.72];}
function createMemoryOrbits(){
 const layer=document.createElement('canvas'),frontLayer=document.createElement('canvas');layer.id='memory-orbit-wakes';frontLayer.id='memory-orbit-foreground';
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5';frontLayer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:8';document.body.append(layer,frontLayer);
 const back=layer.getContext('2d'),front=frontLayer.getContext('2d');
 // Rasterize the two feathered streaks once; each frame reuses these tiny images.
 const tails=[false,true].map(white=>{const c=document.createElement('canvas');c.width=128;c.height=32;const p=c.getContext('2d'),g=p.createLinearGradient(0,16,128,16);g.addColorStop(0,'rgba(222,175,206,0)');g.addColorStop(.55,white?'rgba(255,238,255,.55)':'rgba(246,125,177,.43)');g.addColorStop(1,white?'#fff4ff':'#ff8dbc');p.strokeStyle=g;p.lineCap='round';p.lineWidth=9.6;p.beginPath();p.moveTo(0,16);p.lineTo(128,16);p.stroke();return c;});

 const targets=[];if(typeof memoryGeometry!=='undefined'&&memoryGeometry)for(let k=0;k<memoryGeometry.length;k+=9)if(memoryGeometry[k+5]<2.5)targets.push(k);
 const grains=Array.from({length:2800},(_,i)=>({index:i,phase:i*2.39996323,radius:2.6+4.6*wakeRandom(i+531),speed:.40,height:(wakeRandom(i+325)-.5)*9.0-.20,depth:wakeRandom(i+153),wander:wakeRandom(i+317)*tau,bank:0,delay:wakeRandom(i+812)*.24,destination:targets.length?targets[Math.floor(wakeRandom(i+281)*targets.length)]:-1}));
 // Two lower return currents, emitted only after the chapter's first second.
 const returnGrains=Array.from({length:1600},(_,i)=>({flow:true,spreadRadius:Math.sqrt(-2*Math.log(Math.max(.0001,wakeRandom(i+10731)))),spreadAngle:wakeRandom(i+11931)*tau,index:2800+i,side:i%2?1:-1,phase:i*2.39996323,speed:.12+.025*wakeRandom(i+9251),launch:wakeRandom(i+9131)*.82,depth:wakeRandom(i+153),wander:wakeRandom(i+317)*tau,delay:wakeRandom(i+812)*.24,destination:targets.length?targets[Math.floor(wakeRandom(i+281)*targets.length)]:-1}));
 const allGrains=grains.concat(returnGrains);
 for(const p of allGrains){p.currentPose={world:[0,0,0],pixel:[0,0,0,0],merge:0};p.previousPose={world:[0,0,0],pixel:[0,0,0,0],merge:0};if(p.flow){p.spreadCos=cos(p.spreadAngle);p.spreadSin=sin(p.spreadAngle);p.flowGain=Math.exp(-.16*p.spreadRadius*p.spreadRadius);}}
 const returnControls=[[[.075,1.035],[.18,.94],[.50,.72],[.37,.84]],[[.37,.84],[.275862069,.926896552],[.17,1.10],[.075,1.035]]];
 const dust=Array.from({length:1100},(_,i)=>({seed:wakeRandom(i+4901),angle:i*2.39996323,radius:Math.sqrt(wakeRandom(i+5911)),height:wakeRandom(i+8121)-.5}));
 function drawAtmosphere(a,amount,photos){
  const glow=amount*ease((a-1.4)/3);if(glow<=0)return;
  back.save();
  // A quiet middle plane gives the photos something to float inside.
  for(const p of dust){
   const angle=p.angle+a*(.045+p.seed*.025),r=p.radius*(1+.045*sin(a*.22+p.angle));
   const x=W*.5+H*.50*r*cos(angle),y=H*.48+H*.36*r*sin(angle)*.72+H*.17*p.height;
   back.globalAlpha=glow*(.04+.13*(1-p.radius))*(.65+.35*sin(a*.35+p.angle));back.fillStyle=p.seed>.55?'#ffd7e8':'#b5c4ff';
   const size=.6+p.seed*.8;back.fillRect(x,y,size,size);
   if(p.seed>.988){back.globalAlpha=glow*.20;back.drawImage(grainAtlas[2],x-4,y-4,8,8);}
  }
  // Stable pairs and moving beads, with no rigid lines or photo repositioning.
  const n=photos.length,links=n>8?Math.ceil(n/2):n===2?1:n;
  if(n>1)for(let i=0;i<links;i++){
   const from=photos[n>8?i*2%n:i],to=photos[(n>8?i*2+1:i+1)%n],dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
   if(length<40)continue;
   const nx=-dy/length,ny=dx/length,bend=H*(.07+.025*sin(a*.13+i)),cx=(from.x+to.x)/2+nx*bend,cy=(from.y+to.y)/2+ny*bend;
   for(let j=0;j<74;j++){
    const seed=wakeRandom(i*211+j+901),u=(j/74+a*.024+seed*.045)%1,v=1-u;
    const x=v*v*from.x+2*v*u*cx+u*u*to.x+nx*2.8*sin(j*2.4+a*.3),y=v*v*from.y+2*v*u*cy+u*u*to.y+ny*2.8*sin(j*1.7+a*.27);
    const pulse=Math.pow(.5+.5*sin(u*10-a*.85+i),4),ends=Math.pow(sin(Math.PI*u),1.3);
    back.globalAlpha=glow*ends*(.055+.19*pulse)*(.45+.55*seed);back.fillStyle=j%3?'#efbddb':'#d4d9ff';
    const size=.65+seed*.65;back.fillRect(x,y,size,size);
    if(seed>.93){back.globalAlpha=glow*ends*(.06+.14*pulse);back.drawImage(grainAtlas[2],x-3,y-3,6,6);}
   }
  }
  back.restore();
 }
 function returnProgress(p,a){return (a-1)*p.speed-p.launch;}
 function returnPoint(p,a,out=[0,0,0]){
  const travel=Math.max(0,returnProgress(p,a)),u=travel%1,side=p.side;
  const second=u>=.58,t=second?(u-.58)/.42:u/.58,v=1-t;
  const controls=returnControls[second?1:0];
  const x=v*v*v*controls[0][0]+3*v*v*t*controls[1][0]+3*v*t*t*controls[2][0]+t*t*t*controls[3][0];
  const y=v*v*v*controls[0][1]+3*v*v*t*controls[1][1]+3*v*t*t*controls[2][1]+t*t*t*controls[3][1];
  const spread=.014+.027*sin(Math.PI*u),offset=spread*p.spreadRadius,px=W*(.5+side*x+offset*p.spreadCos+.003*sin(a*.55+p.phase)),py=H*(y+offset*.65*p.spreadSin+.003*cos(a*.43+p.phase));
  const depth=.35+1.3*sin(u*tau)+(p.depth-.5)*.55,d=9/(9-depth*.65),scale=Math.min(H*.14,W*.115),vertical=(H*.49-py)/(scale*d),norm=.975*.975+.22*.22;
  out[0]=(px-W*.5)/(scale*d);out[1]=(vertical*.975+depth*.22)/norm;out[2]=(depth*.975-vertical*.22)/norm;return out;
 }
 function point(p,a,out=[0,0,0]){if(p.flow)return returnPoint(p,a,out);const phase=p.phase+a*.40,r=p.radius+.035*sin(a*.25+p.wander),height=p.height+.025*sin(a*.32+p.wander),x=r*cos(phase)*1.35*Math.max(1,W/H/1.6);out[0]=x*.9702957263-height*.2419218956;out[1]=x*.2419218956+height*.9702957263;out[2]=r*sin(phase)*.72;return out;}
 function samplePose(p,a,out){const world=point(p,a,out.world),x=world[0],y=world[1],z=world[2],depth=z*.975+y*.22,d=9/(9-depth*.65),scale=Math.min(H*.14,W*.115);out.pixel[0]=W*.5+scale*x*d;out.pixel[1]=H*.49-scale*(y*.975-z*.22)*d;out.pixel[2]=d;out.pixel[3]=depth;return out;}
 function projection(x,y,z){return memoryProject(x,y,z);}
 function treeTarget(p,rest){
  let x,y,z;
  if(p.destination>=0){x=memoryGeometry[p.destination];y=memoryGeometry[p.destination+1];z=memoryGeometry[p.destination+2];}
  else{const u=wakeRandom(p.index+173),angle=p.phase,r=.12+1.5*u;x=r*cos(angle);z=r*sin(angle);y=2.2-4.6*u;}
  const turn=typeof treeRotation==='function'?treeRotation(rest):0,c=cos(turn),s=sin(turn),world=[x*c+z*s,y,z*c-x*s];
  const pixel=typeof project==='function'?project(...world):memoryProject(...world);return {world,pixel:[pixel[0],pixel[1],pixel[2],world[2]]};
 }
 function pose(p,a,returnAge=-1,rest=0){
  // Preserve entry velocity, then ease the source motion down while the tree pull takes over.
  const sourceAge=returnAge<0?a:a-returnAge+.65*(1-Math.exp(-returnAge/.65));
  const world=point(p,sourceAge),pixel=memoryProject(...world);
  if(returnAge<0)return {world,pixel,merge:0};
  const target=treeTarget(p,rest),f=ease((returnAge-p.delay)/2.75),curl=sin(Math.PI*f)*H*(.035+.045*p.depth),angle=p.wander+f*1.3;
  return {world:world.map((v,i)=>mix(v,target.world[i],f)),pixel:[mix(pixel[0],target.pixel[0],f)+curl*cos(angle),mix(pixel[1],target.pixel[1],f)-curl*sin(angle),mix(pixel[2],target.pixel[2],f),mix(pixel[3],target.pixel[3],f)],merge:f};
 }

 function draw(a,amount,photos=[],returnAge=-1,rest=0){
  const opacity=returnAge<0?amount:1;
  for(const [c,pen] of [[layer,back],[frontLayer,front]]){if(c.width!==Math.ceil(W)||c.height!==Math.ceil(H)){c.width=Math.ceil(W);c.height=Math.ceil(H);}pen.setTransform(c.width/W,0,0,c.height/H,0,0);pen.clearRect(0,0,W,H);c.style.opacity=String(opacity);pen.lineCap='round';}
  if(a<0||opacity===0)return;
  drawAtmosphere(a,amount,photos);
  const flowAge=returnAge<0?a:a-returnAge;
  for(const p of allGrains){
   if(p.flow&&(flowAge<=1||returnProgress(p,flowAge)<0))continue;
   const here=returnAge<0?samplePose(p,a,p.currentPose):pose(p,a,returnAge,rest),world=here.world,[x,y,d]=here.pixel,before=(returnAge<0?samplePose(p,a-.016,p.previousPose):pose(p,a-.016,Math.max(0,returnAge-.016),rest)).pixel;
   const vx=(x-before[0])/.016/H,vy=(y-before[1])/.016/H,speed=Math.hypot(vx,vy),near=ease((here.pixel[3]+5)/10),size=(.70+1.10*p.depth)*(.55+.60*d)*(.65+.45*near)*(p.flow?.94:1);
   if(x<-40||x>W+40||y<-40||y>H+40)continue;
   let photo=null;
   for(const pose of photos)if(Math.abs(x-pose.x)<pose.w*.5+24&&Math.abs(y-pose.y)<pose.h*.5+24&&(!photo||pose.z>photo.z))photo=pose;
   // The actual orbital Z is compared with the currently projected photograph Z.
   const inFront=photo?here.pixel[3]>photo.z+.04:here.pixel[3]>0,pen=inFront?front:back;
   const white=p.flow||p.index%2===1,colour=p.flow?'#fffaff':white?'#fff4ff':'#ff8dbc',presence=(p.flow?(.82+.18*near)*p.flowGain*ease((flowAge-1)/.8):(.30+.64*near)*(.82+.18*p.depth))*(1-ease((here.merge-.90)/.10));
   if(speed>.05){const length=Math.min(.022,.035*speed)/speed,tx=x-vx*length*H,ty=y-vy*length*H;
    const dx=x-tx,dy=y-ty,reach=Math.hypot(dx,dy),c=dx/reach,s=dy/reach,rx=layer.width/W,ry=layer.height/H;
    pen.globalAlpha=presence;pen.setTransform(rx*c,ry*s,-rx*s,ry*c,x*rx,y*ry);
    pen.drawImage(tails[white?1:0],-reach,-size*1.2,reach,size*2.4);
    pen.setTransform(rx,0,0,ry,0,0);
   }
   pen.globalAlpha=presence*.58;pen.drawImage(grainAtlas[white?5:2],x-size*2.5,y-size*2.5,size*5,size*5);
   pen.globalAlpha=presence;pen.fillStyle=colour;pen.fillRect(x-size*.42,y-size*.42,size*.84,size*.84);
  }
  back.globalAlpha=front.globalAlpha=1;
 }
 return {layer,frontLayer,draw};
}
