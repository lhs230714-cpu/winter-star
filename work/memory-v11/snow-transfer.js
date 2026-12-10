function createSnowTransfer(){
 const layer=document.createElement('canvas'),pen=layer.getContext('2d');layer.id='memory-snow-transfer';layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5';document.body.append(layer);
 const origins=new Map();let enabled=false,lastShade=1;
 function begin(active){
  enabled=active;if(layer.width!==canvas.width||layer.height!==canvas.height){layer.width=canvas.width;layer.height=canvas.height;}
  pen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);pen.clearRect(0,0,W,H);
 }
 function point(x,y,size,phase,t,age,amount){
  let p=origins.get(phase);if(!p){p={x,y,size,seed:wakeRandom(phase*811+923),other:wakeRandom(phase*319+87),lastX:x,lastY:y};origins.set(phase,p);}
  if(!enabled){lastShade=1;p.x=x;p.y=y;p.size=size;p.lastX=x;p.lastY=y;return [x,y,size];}
  const f=ease((Math.max(0,age)-p.seed*.4)/2.8)*amount,seed=p.seed,a=Math.max(0,age),outer=p.other>.7;
  let target;
  if(outer){const angle=phase+a*.40,r=2.6+4.6*seed,y=(p.other-.5)*9.0-.20;target=memoryProject(...memoryOrbitWorld(r,angle,y));}
  else{const y=-5.8+(seed*11.8+a*(1.15+.82*p.other))%11.8,fan=ease((y+5.8)/11.8),angle=Math.floor(p.other*30)%3*tau/3+y*.43+a*.14+(seed-.5)*1.2,r=.86+4.35*fan;target=memoryProject(r*cos(angle),y,r*sin(angle)*.73);}
  const tx=target[0],ty=target[1];lastShade=mix(1,.22+.83*ease((target[3]+5)/9),f);
  const curl=sin(Math.PI*f)*(28+70*p.other),ox=mix(x,p.x,amount),oy=mix(y,p.y,amount);
  const px=mix(ox,tx,f)+curl*cos(phase+f*2.4),py=mix(oy,ty,f)-curl*sin(phase*.7+f*1.8);
  const distance=Math.hypot(px-p.lastX,py-p.lastY);if(f>.02&&distance>.5&&distance<H*.045){pen.save();pen.globalAlpha=.24;pen.strokeStyle=outer?'#fff0fb':'#ffd5e6';pen.lineWidth=.65;pen.beginPath();pen.moveTo(p.lastX,p.lastY);pen.lineTo(px,py);pen.stroke();pen.restore();}
  p.lastX=px;p.lastY=py;return [px,py,mix(size,(.85+1.2*seed)*target[2],f)];
 }
 function returnPoint(x,y,size,phase,t,age,elapsed){
  if(elapsed>=1){lastShade=1;return [x,y,size];}
  const p=origins.get(phase);if(!p)return [x,-size*4,size];
  const travelAge=age-elapsed+.35*(1-Math.exp(-elapsed/.35));
  const original=point(x,y,size,phase,t,travelAge,1),f=ease(elapsed/.95),curl=sin(Math.PI*f)*H*.06;
  return [mix(original[0],x,f)+curl*sin(phase),mix(original[1],-size*4,f)-curl,original[2]];
 }
 return {layer,pen,begin,point,returnPoint,shade:()=>lastShade};
}
