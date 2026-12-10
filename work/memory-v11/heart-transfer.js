function createHeartTransfer(){
 const layer=document.createElement('canvas'),pen=layer.getContext('2d');layer.id='memory-heart-grains';layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5';document.body.append(layer);
 let origins=[];
 function begin(active){
  if(layer.width!==canvas.width||layer.height!==canvas.height){layer.width=canvas.width;layer.height=canvas.height;}
  pen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);pen.clearRect(0,0,W,H);
  if(!active)origins=[];
 }
 function move(source,index,t,age,amount){
  const stored=origins[index]||(origins[index]=source.slice()),start=stored.map((v,i)=>mix(source[i],v,amount)),seed=wakeRandom(index+1283),other=wakeRandom(index+8117);
  const a=Math.max(0,age),delay=.06+.36*seed;
  const release=ease((a-delay)/.62),f=ease((a-delay-.12)/2.15)*amount;
  const y=-5.9+(8.25+other*.9+a*(1.15+.82*seed))%11.8;
  const fan=Math.pow(ease((y+4.9)/9.8),1.15),band=index%3;
  const phase=band*tau/3+y*.43+a*.14+.10*sin(y*.55+band*1.9+a*.06)+(seed-.5)*1.2;
  const radius=.86+4.35*fan+(.14+.40*fan)*sin(y*.71+band*1.43+a*.17)+(other-.5)*(.9+2.1*fan);
  const x=radius*cos(phase)+.14*sin(y*1.24+band+a*.23),z=radius*sin(phase)*.68,d=9/(9-z*.58-y*.06);
  const target=memoryProject(x,y,z);
  const spin=seed*tau+(.5+other)*release,spread=(16+50*other)*release*(1-f)*amount;
  const curl=sin(Math.PI*f)*(26+seed*64)*amount;
  return [mix(start[0],target[0],f)+spread*cos(spin)+curl*sin(seed*8+a*.46),mix(start[1],target[1],f)+spread*sin(spin)*.68-curl*.56,mix(start[2],target[2],f)];
 }
 return {layer,pen,begin,move};
}
