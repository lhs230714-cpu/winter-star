// Prepare lettering off the interaction path; dissolve it into the shared currents.
function createSceneTransfer(){
 const layer=document.createElement('canvas'),pen=layer.getContext('2d');layer.id='memory-scene-transfer';layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:7';document.body.append(layer);
 let grains=[],job=null,scheduled=false,locked=false,cacheW=0,cacheH=0,letter=[],letterSettled=false;
 const gifts=[];for(const points of parcelClouds.values())for(const world of points){const i=gifts.length;gifts.push({world,seed:wakeRandom(i+1921),other:wakeRandom(i+331),colour:ice[world[3]],alpha:.8});}
 const defer=callback=>{if(typeof requestIdleCallback==='function')requestIdleCallback(callback,{timeout:250});else requestAnimationFrame(()=>setTimeout(()=>callback({timeRemaining:()=>3}),0));};
 function prepare(rest){
  if(locked||scheduled||rest<10)return;
  if((cacheW!==W||cacheH!==H)&&!job)job=buildCache();
  if(!job&&letter.length&&letterSettled)return;
  scheduled=true;defer(deadline=>{scheduled=false;if(locked)return;const started=performance.now();while(job&&performance.now()-started<2&&deadline.timeRemaining()>.5){if(job.next().done)job=null;}if(!job)warmLetter(rest);});
 }
 function warmLetter(rest){
  const landed=rest>=letterDelivery.arrival+letterDelivery.flight;if((letter.length&&(letterSettled||!landed))||rest<letterDelivery.arrival+letterDelivery.flight-.9)return;
  const source=document.getElementById('memory-letter-source');if(!source?.width)return;
  const p=letterDelivery.pose(rest),w=p.width,tile=document.createElement('canvas');tile.width=128;tile.height=128;
  const brush=tile.getContext('2d',{willReadFrequently:true}),ratio=source.width/W;
  brush.drawImage(source,(p.point[0]-w)*ratio,(p.point[1]-w)*ratio,w*2*ratio,w*2*ratio,0,0,128,128);
  const pixels=brush.getImageData(0,0,128,128).data,c=cos(p.bank),sn=sin(p.bank),yaw=.87+.13*cos(p.yaw);
  letter=[];letterSettled=landed;
  for(let y=0;y<128;y+=2)for(let x=0;x<128;x+=2){const k=(y*128+x)*4;if(pixels[k+3]<5||pixels[k]+pixels[k+1]+pixels[k+2]<105)continue;const dx=x/64-1,dy=y/64-1,seed=wakeRandom(x*17+y*31);letter.push({u:(dx*c+dy*sn)/yaw,v:-dx*sn+dy*c,seed,other:wakeRandom(x+y*71),alpha:pixels[k+3]/255,colour:`rgb(${pixels[k]},${pixels[k+1]},${pixels[k+2]})`});}
 }
 function capture(){locked=true;}
 function resume(){locked=false;}

 function* buildCache(){
  const image=document.createElement('canvas');image.width=Math.round(W);image.height=Math.round(H);const brush=image.getContext('2d',{willReadFrequently:true});

  for(const selector of ['article','#code-poem','#letter-invitation']){
   const element=document.querySelector(selector);if(!element)continue;
   brush.save();if(selector==='#code-poem'){const box=element.getBoundingClientRect();brush.beginPath();brush.rect(box.left,box.top,box.width,box.height);brush.clip();}
   const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);let node;
   while((node=walker.nextNode())){
    const parent=node.parentElement,style=getComputedStyle(parent);if(style.display==='none')continue;
    brush.font=style.font||`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;brush.fillStyle=style.color;brush.textBaseline='alphabetic';
    // Animated code rows can be almost invisible during warmup; cache their readable pigment.
    const alpha=selector==='#code-poem'?.38:1;
    brush.globalAlpha=alpha;
    for(let i=0;i<node.length;i++){
     if(i%10===0)yield;
     if(/\s/.test(node.textContent[i]))continue;
     const range=document.createRange();range.setStart(node,i);range.setEnd(node,i+1);const box=range.getBoundingClientRect();
     if(box.width<=0||box.bottom<0||box.top>H||box.left>W||box.right<0)continue;
     brush.fillText(node.textContent[i],box.left,box.bottom-parseFloat(style.fontSize)*.19);
    }
   }
   brush.restore();
  }
  brush.globalAlpha=1;yield;const pixels=brush.getImageData(0,0,image.width,image.height).data;grains=[];
  const prepared=[];for(let y=0;y<image.height;y+=2){if(y%10===0)yield;for(let x=0;x<image.width;x+=2){
   const k=(y*image.width+x)*4;if(pixels[k+3]<8||pixels[k]+pixels[k+1]+pixels[k+2]<105)continue;
   const seed=wakeRandom(x*17+y*31+1921);prepared.push({x:x/W,y:y/H,seed,other:wakeRandom(x*37+y*11+331),alpha:pixels[k+3]/255,colour:`rgb(${pixels[k]},${pixels[k+1]},${pixels[k+2]})`});
  }
  }grains=prepared;cacheW=W;cacheH=H;
  if(grains.length>14000){const step=grains.length/14000;grains=Array.from({length:14000},(_,i)=>grains[Math.floor(i*step)]);}
 }
 function sourceOpacity(amount){return 1-ease(amount/.18);}
 function draw(t,age,amount,active,returnAge=-1){
  if(layer.width!==canvas.width||layer.height!==canvas.height){layer.width=canvas.width;layer.height=canvas.height;}
  pen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);pen.clearRect(0,0,W,H);if(!active||amount>=1)return;
  const pathAge=returnAge>=0?age-returnAge:age,handoff=1-sourceOpacity(amount);
  function paint(p,ox,oy,i,sourceSize=1.25+p.seed*.95,sourceAlpha=p.alpha,sprite=null){
   const f=ease((amount-p.seed*.14)/(1-p.seed*.14)),visibility=1-ease((f-.75)/.25);if(visibility<=0)return;
   const y=-5.8+(p.other*11.8+Math.max(0,pathAge)*(1.15+.82*p.seed))%11.8,fan=ease((y+5.8)/11.8),phase=i%3*tau/3+y*.43+pathAge*.14+p.seed*1.5,r=.72+3.68*fan,d=9/(9-r*sin(phase)*.44-y*.06);
   const target=memoryProject(r*cos(phase),y,r*sin(phase)*.73),targetX=target[0],targetY=target[1],curl=sin(Math.PI*f)*(24+p.other*80);
   const x=mix(ox,targetX,f)+curl*sin(p.seed*tau+f*3),py=mix(oy,targetY,f)-curl*(.6+.4*sin(p.other*tau+f*2));
   const size=mix(sourceSize,1.25+p.seed*.95,f);pen.globalAlpha=sourceAlpha*visibility*handoff;if(sprite)pen.drawImage(sprite,x-size,py-size,size*2,size*2);else{pen.fillStyle=p.colour;pen.fillRect(x-size/2,py-size/2,size,size);}
   if(!sprite&&p.seed>.975){pen.globalAlpha=sourceAlpha*visibility*handoff*.24;pen.drawImage(grainAtlas[2],x-3.5,py-3.5,7,7);}
  }
  let index=0;
  const rest=land===null?0:t-land;
  for(const p of gifts){const [x,y,d]=project(p.world[0],p.world[1],p.world[2]),r=p.world[4]*d*(.8+S/240),alpha=snowBedOpacity(rest)*(.62+.33*sin(lastSnowTime*.77+p.world[5])**2);paint(p,x,y,index++,r,alpha,grainAtlas[p.world[3]]);}
  const pose=letterDelivery.pose(rest),c=cos(pose.bank),sn=sin(pose.bank),yaw=.87+.13*cos(pose.yaw);
  for(const p of letter){const u=p.u*yaw,v=p.v;paint(p,pose.point[0]+pose.width*(u*c-v*sn),pose.point[1]+pose.width*(u*sn+v*c),index++,pose.width/32);}
  for(const p of grains)paint(p,p.x*W,p.y*H,index++);
  pen.globalAlpha=1;
 }
 return {layer,capture,prepare,resume,draw,sourceOpacity,hasPixels:()=>gifts.length+letter.length+grains.length>0};
}
