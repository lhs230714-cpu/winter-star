function memoryPhotoSize(img,width){
 const aspect=(img.naturalHeight||9)/(img.naturalWidth||16),height=Math.min(H*.22,width*aspect);
 return {width:height/aspect,height,aspect};
}
function memoryHintOpacity(age){return age<0||age>=5?0:.66*ease(age/.65)*(1-ease((age-3.7)/1.3));}
// Continuous cone-shaped orbits: wide at the top, narrow at the bottom.
function memoryPhotoPose(p,a){
 const theta=p.orbitPhase+a*p.orbitSpeed+.045*sin(a*.19+p.phase);
 const r=p.orbitRadius*(1+.035*sin(a*.17+p.phase));
 const x=r*1.12*cos(theta),z=r*.78*sin(theta),y=p.y+.26*sin(theta+.4)+.10*sin(a*.23+p.phase);
 const projected=memoryProject(x,y,z),d=projected[2],scale=Math.min(H*.14,W*.115),size=memoryPhotoSize(p.img,scale*p.size),w=size.width*d;
 const roll=p.tilt+6*sin(a*.18+p.phase),pitch=5*sin(a*.15+p.phase),yaw=19*sin(theta)+3*sin(a*.17+p.phase);
 const h=size.height*d,radians=roll*Math.PI/180;
 return {x:projected[0],y:projected[1],z:projected[3],w,h,baseWidth:size.width,depthScale:d,roll,pitch,yaw,bw:Math.abs(cos(radians))*w+Math.abs(sin(radians))*h,bh:Math.abs(sin(radians))*w+Math.abs(cos(radians))*h};
}
function spaceMemoryPhotos(cards,dt){
 // Integrate velocity and continuous forces. Never choose a new push axis or snap positions.
 for(const p of cards)if(!p.motion)p.motion={x:p.x,y:p.y,vx:0,vy:0};
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps,maxSpeed=H*.26,maxAccel=H*1.7;
 for(let step=0;step<steps;step++){
  const forces=cards.map(p=>({x:36*(p.x-p.motion.x)-12*p.motion.vx,y:36*(p.y-p.motion.y)-12*p.motion.vy}));
  for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
   const a=cards[i],b=cards[j],rx=(a.bw+b.bw)*.58+18,ry=(a.bh+b.bh)*.58+18;
   const dx=(a.motion.x-b.motion.x)/rx,dy=(a.motion.y-b.motion.y)/ry,q=dx*dx+dy*dy;
   if(q>=2.25)continue;
   const strength=H*4*Math.pow(1-q/2.25,2),fx=dx*strength,fy=dy*strength;
   forces[i].x+=fx;forces[j].x-=fx;forces[i].y+=fy;forces[j].y-=fy;
  }
  for(let i=0;i<cards.length;i++){
   const p=cards[i],m=p.motion,f=forces[i],left=W*.07+p.bw/2,right=W*.93-p.bw/2,top=H*.09+p.bh/2,bottom=H*.87-p.bh/2;
   f.x+=30*(Math.max(0,left-m.x)-Math.max(0,m.x-right));f.y+=30*(Math.max(0,top-m.y)-Math.max(0,m.y-bottom));
   const acceleration=Math.hypot(f.x,f.y),cap=Math.min(1,maxAccel/Math.max(1,acceleration));
   m.vx+=f.x*cap*h;m.vy+=f.y*cap*h;
   const speed=Math.hypot(m.vx,m.vy),limit=Math.min(1,maxSpeed/Math.max(1,speed));m.vx*=limit;m.vy*=limit;
   m.x+=m.vx*h;m.y+=m.vy*h;
  }
 }
}
// A separate chapter: all positions stay in scene coordinates through the dissolve.
function createMemoryScene(){
 const nebula=createMemoryNebula(),orbitWakes=createMemoryOrbits(),codeBackdrop=createMemoryCodeBackground(nebula.layer);
 const heartTransfer=createHeartTransfer(),sceneTransfer=createSceneTransfer(),snowTransfer=createSnowTransfer();
 const depthBoxes=new Float32Array(48),depthMeta=new Float32Array(48);let depthCount=0;
 const config=JSON.parse(document.querySelector('#winter-photo-config').textContent);
 const hint=document.createElement('p');hint.id='memory-invitation';hint.textContent='试试点击为你跃动的心跳';hint.hidden=true;document.body.append(hint);
 const back=document.createElement('button');back.id='memory-back';back.textContent='切换';back.setAttribute('aria-label','切换回圣诞树场景');back.hidden=true;document.body.append(back);
 const field=document.createElement('div');field.id='memory-photos';field.setAttribute('aria-label','漂浮的回忆照片');document.body.append(field);
 const viewer=document.createElement('div');viewer.id='memory-viewer';viewer.hidden=true;viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','回忆照片');viewer.innerHTML='<button aria-label="关闭照片" class="close">×</button><button aria-label="上一张" class="prev">‹</button><figure><img alt=""><figcaption></figcaption></figure><button aria-label="下一张" class="next">›</button>';document.body.append(viewer);
 const heartCatch=document.createElement('button');heartCatch.id='memory-heart-catch';heartCatch.setAttribute('aria-label','点击爱心，进入照片场景');heartCatch.hidden=true;document.body.append(heartCatch);
 let selected=0,returnFocus=null,viewerClosing=false,viewerMotion=null,viewerShade=null;
 const viewerFigure=viewer.querySelector('figure');
 const photoConfig=(Array.isArray(config.photos)?config.photos:[]).filter(p=>/^data:image\/(jpeg|png|webp);base64,/i.test(p?.src||'')).slice(0,12);
 const topCount=photoConfig.length<2?0:Math.ceil(photoConfig.length/2),bottomCount=Math.max(1,Math.floor(photoConfig.length/6)),middleCount=photoConfig.length-topCount-bottomCount;
 const photos=photoConfig.map((p,i)=>{
  const b=document.createElement('button'),img=new Image();b.className='memory-photo';b.setAttribute('aria-label','查看照片：'+(p.caption||'回忆 '+(i+1)));img.src=p.src;img.alt=p.caption||'回忆照片';b.append(img);field.append(b);b.onclick=()=>open(i);
  const morph=createPhotoMorph(img,b,i);
  // Wide shoulders and a narrow base, with staggered heights rather than a grid.
  const row=i<topCount?0:i<topCount+middleCount?1:2;
  const count=[topCount,middleCount,bottomCount][row],index=i-[0,topCount,topCount+middleCount][row];
  const single=photoConfig.length===1;
  const sizeFactor=Math.min(2.85,4.2/Math.sqrt(Math.max(1,photoConfig.length)));
  return {...p,b,img,morph,y:single?0:[2.03,.03,-1.97][row]+.18*sin(i*1.9+.6),orbitRadius:single?1.05:[3.45,2.20,.92][row],orbitPhase:(index+.32)*Math.PI*2/Math.max(1,count)+row*.83,orbitSpeed:.18+.010*sin(i*1.7),spinSpeed:(i%2?1:-1)*(2.4+.6*sin(i*1.4)),motion:null,lastWidth:0,tilt:((i*13)%19-9),phase:i*1.78,size:(.46+((i*7)%9)/60)*sizeFactor*(i===0?1.13:1)};
 });
 function show(i,animate=true){
  if(!photos.length||viewerClosing)return;
  selected=(i+photos.length)%photos.length;const p=photos[selected],img=viewer.querySelector('img');
  img.src=p.src;img.alt=p.caption||'回忆照片';
  const ratio=(p.img.naturalWidth||16)/(p.img.naturalHeight||9);
  const imageWidth=Math.min(W*.48,800,H*.46*ratio,540*ratio);
  img.style.width=imageWidth+'px';viewerFigure.style.width=Math.max(Math.min(W*.48,220),imageWidth+24)+'px';
  const caption=viewer.querySelector('figcaption');caption.textContent=p.caption||'';
  caption.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:620,delay:animate?100:280,easing:'ease-out',fill:'backwards'});
  if(animate){viewerMotion?.cancel();viewerMotion=viewerFigure.animate([{opacity:0,transform:'translateY(18px) scale(.94)',filter:'blur(5px)'},{opacity:1,transform:'translateY(0) scale(1)',filter:'blur(0)'}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'});}
 }
 function thumbnailTransform(){
  const a=photos[selected].b.getBoundingClientRect(),b=viewerFigure.getBoundingClientRect();
  const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
  return `translate(${x}px,${y}px) scale(${Math.max(.03,a.width/Math.max(1,b.width))},${Math.max(.03,a.height/Math.max(1,b.height))})`;
 }
 function open(i){
  if(viewerClosing||!viewer.hidden||!photos.length)return;
  returnFocus=document.activeElement;viewer.hidden=false;show(i,false);viewer.classList.add('open');
  const from=thumbnailTransform();
  viewerMotion=viewerFigure.animate([{opacity:.3,transform:from,filter:'blur(3px)'},{opacity:1,transform:'translate(0,0) scale(1,1)',filter:'blur(0)'}],{duration:760,easing:'cubic-bezier(.16,1,.3,1)'});
  viewerShade=viewer.animate([{opacity:0},{opacity:1}],{duration:460,easing:'ease-out'});
  viewer.querySelector('.close').focus();
 }
 function close(){
  if(viewer.hidden||viewerClosing)return;
  viewerClosing=true;viewerMotion?.cancel();viewerShade?.cancel();
  const to=thumbnailTransform();
  viewerMotion=viewerFigure.animate([{opacity:1,transform:'translate(0,0) scale(1,1)',filter:'blur(0)'},{opacity:0,transform:to,filter:'blur(3px)'}],{duration:480,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
  viewerShade=viewer.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in',fill:'forwards'});
  viewerMotion.finished.then(()=>{viewer.hidden=true;viewer.classList.remove('open');viewerMotion.cancel();viewerShade.cancel();viewerClosing=false;returnFocus?.focus();}).catch(()=>{});
 }
 viewer.querySelector('.close').onclick=close;viewer.querySelector('.prev').onclick=()=>show(selected-1);viewer.querySelector('.next').onclick=()=>show(selected+1);viewer.onclick=e=>{if(e.target===viewer)close();};
 let active=false,born=0,returning=false,returnBorn=0,frozenTurn=0,previousPhotoTime=0,photoClock=0,hintBorn=null,hintUsed=false,warmIndex=0,weatherBorn=null;
 const transferSources=[document.querySelector('#memory-parcel-source'),document.querySelector('#memory-letter-source'),document.querySelector('article'),document.querySelector('#code-poem'),document.querySelector('#letter-invitation')].filter(Boolean);
 const baseLayers=[...document.querySelectorAll('canvas')].filter(c=>c!==forestLayer&&c!==memoryForegroundLayer&&c!==heartTransfer.layer&&c!==sceneTransfer.layer&&c!==snowTransfer.layer&&c!==nebula.layer&&c!==codeBackdrop.layer&&c!==orbitWakes.layer&&c!==orbitWakes.frontLayer&&!transferSources.includes(c)&&!c.classList.contains('memory-photo-dust'));
 const fadedNodes=[document.querySelector('article'),document.querySelector('#code-poem'),document.querySelector('#letter-catch'),document.querySelector('#letter-invitation')];
 function ready(rest){return rest>=letterDelivery.arrival+letterDelivery.flight&&!letterDelivery.isReading();}
 function start(){const rest=land===null?-1:now()-land;if(active||!ready(rest))return;hintUsed=true;sceneTransfer.capture();active=true;returning=false;born=now();photoClock=0;previousPhotoTime=born;for(const p of photos)p.motion=null;frozenTurn=treeRotation(rest);heartTransfer.begin(false);hint.hidden=true;back.hidden=false;document.body.classList.add('memory-active');}
 function restore(){if(!active||returning)return;close();sceneTransfer.capture();returning=true;returnBorn=now();weatherBorn=returnBorn+1;back.hidden=true;}
 function age(t){return active?t-born:-1;}
 function flowAge(t){const elapsed=Math.max(0,t-returnBorn);return returning?returnBorn-born+.7*(1-Math.exp(-elapsed/.7)):age(t);}
 function blend(t){return !active?0:returning?1-ease((t-returnBorn)/3.2):ease((t-born)/3.4);}
 function update(t,rest){
  const amount=blend(t),a=age(t);nebula.draw(t,amount);
  if(!active)sceneTransfer.prepare(rest);
  if(hintBorn===null&&!active&&ready(rest)&&rest>=letterDelivery.arrival+letterDelivery.flight)hintBorn=t;
  const entryAlpha=!hintUsed&&!active&&ready(rest)&&hintBorn!==null? .65*ease((t-hintBorn)/1.1):0;
  const backAlpha=active&&!returning&&viewer.hidden?.75*ease((a-.7)/.8):0;
  hint.hidden=entryAlpha<=.001;hint.style.opacity=String(entryAlpha);back.hidden=backAlpha<=.001;back.style.opacity=String(backAlpha);
  heartCatch.hidden=active||!ready(rest);heartCatch.disabled=heartCatch.hidden;
  if(active){for(const c of baseLayers)c.style.opacity=String(1-amount);for(const n of fadedNodes)if(n){n.style.visibility=amount>.98?'hidden':'';const text=n.matches('article,#code-poem');if(text){const edge=amount*145-22;n.style.filter='';n.style.maskImage=`linear-gradient(0deg,transparent ${edge}%,#000 ${edge+22}%)`;n.style.webkitMaskImage=n.style.maskImage;}else n.style.filter='opacity('+(1-amount)+')';}document.querySelector('#letter-catch').style.pointerEvents=amount>.1?'none':'';}
  if(active)for(const source of transferSources)if(source.tagName==='CANVAS'){source.style.visibility='';source.style.opacity=String(sceneTransfer.sourceOpacity(amount));}
  sceneTransfer.draw(t,a,amount,active,returning?t-returnBorn:-1);
  const photoDepths=[];depthBoxes.fill(0);depthMeta.fill(0);depthCount=0;
  const photoFade=(returning?amount: ease((a-2)/2.1));
  const dt=document.hidden?0:Math.min(1/30,Math.max(0,t-previousPhotoTime));previousPhotoTime=t;if(active)photoClock+=dt*(returning?Math.exp(-Math.max(0,t-returnBorn)/.7):1);
  const poses=photos.map(p=>({...memoryPhotoPose(p,photoClock),motion:p.motion}));spaceMemoryPhotos(poses,dt);
  if(!active&&rest>10&&photos.length){const i=warmIndex++%photos.length;photos[i].morph.warm(poses[i].baseWidth);}
  for(let i=0;i<photos.length;i++){const p=photos[i],q=poses[i],f=photoFade*(returning?1:ease((a-2-i*.045)/1.7));p.b.style.visibility=f>.001?'visible':'hidden';p.b.disabled=f<.4;p.b.style.pointerEvents=f>.4?'auto':'none';
   p.motion=q.motion;const {x,y}=p.motion,{z}=q;
   if(p.lastWidth!==q.baseWidth){p.b.style.left='0px';p.b.style.top='0px';p.b.style.width=q.baseWidth+'px';p.lastWidth=q.baseWidth;}
   p.b.style.opacity=.88;p.b.style.zIndex=String(Math.round((z+3)*10));p.b.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%) perspective(700px) rotateY(${q.yaw}deg) rotateX(${q.pitch}deg) rotate(${q.roll}deg) scale(${q.depthScale*(.85+.15*f)})`;p.b.style.filter='brightness('+(.62+.38*ease((z+4)/8))+')';p.morph.draw(f,photoClock,q.baseWidth,returning);if(f>.15)photoDepths.push({x,y,w:q.bw*1.05,h:q.bh*1.05,z,angle:q.roll*Math.PI/180,codeWidth:q.w*(.85+.15*f),codeHeight:q.h*(.85+.15*f)});if(f>.62){const k=depthCount++,formation=.85+.15*f;depthBoxes.set([x,y,q.w*formation*.5,q.h*formation*.5],k*4);depthMeta.set([z,cos(q.roll*Math.PI/180),sin(q.roll*Math.PI/180),0],k*4);}
  }
  codeBackdrop.draw(Math.max(0,flowAge(t)),amount,photoDepths);
  orbitWakes.draw(a,amount,photoDepths,returning?t-returnBorn:-1,rest);
  if(returning&&amount===0){active=false;returning=false;sceneTransfer.resume();document.body.classList.remove('memory-active');for(const c of baseLayers)c.style.opacity='';for(const n of fadedNodes)if(n){n.style.visibility='';n.style.filter='';n.style.maskImage='';n.style.webkitMaskImage='';}for(const source of transferSources){source.style.visibility='';source.style.opacity='';}sceneTransfer.draw(t,a,0,false);document.querySelector('#letter-catch').style.pointerEvents='';}
 }
 function positionHeart(x,y,size){heartCatch.style.left=x+'px';heartCatch.style.top=y+'px';heartCatch.style.width=size+'px';heartCatch.style.height=size+'px';}
 heartCatch.onclick=start;back.onclick=restore;
 document.addEventListener('keydown',e=>{
  if(!viewer.hidden){if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='ArrowLeft')show(selected-1);else if(e.key==='ArrowRight')show(selected+1);else if(e.key==='Tab'){const b=[...viewer.querySelectorAll('button')],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();}return;}
 });
 const restNow=()=>land===null?-1:now()-land;
 return {beginHeart:()=>{heartTransfer.begin(active);snowTransfer.begin(active)},snowPen:()=>active?snowTransfer.pen:null,snowShade:()=>snowTransfer.shade(),snowPoint:(x,y,size,phase,t)=>returning?snowTransfer.returnPoint(x,y,size,phase,t,age(t),t-returnBorn):snowTransfer.point(x,y,size,phase,t,age(t),blend(t)),weatherAge:t=>weatherBorn===null?null:t-weatherBorn,needsSourceDraw:t=>active&&sceneTransfer.sourceOpacity(blend(t))>0,heartPen:()=>active?heartTransfer.pen:null,heartPoint:(p,i,t)=>heartTransfer.move(p,i,t,flowAge(t),blend(t)),update,positionHeart,age,flowAge,blend,depthBoxes:()=>depthBoxes,depthMeta:()=>depthMeta,depthCount:()=>depthCount,exitAge:t=>returning?t-returnBorn:-1,isActive:()=>active,isReading:()=>!viewer.hidden,turn:()=>frozenTurn,start};
}
const memoryScene=createMemoryScene();
