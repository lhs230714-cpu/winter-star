// Each grain is sampled from the actual photograph, retaining its own curved route.
function createPhotoMorph(img,button,index){
 const surface=document.createElement('canvas'),pen=surface.getContext('2d');surface.className='memory-photo-dust';surface.setAttribute('aria-hidden','true');button.append(surface);
 let grains=[],aspect=1.25,lastWidth=0,lastHeight=0,wasClean=false,settledWidth=-1,settledHeight=-1;
 function prepare(){
  if(!img.naturalWidth)return;
  aspect=img.naturalHeight/img.naturalWidth;
  const sampleScale=Math.min(64/img.naturalWidth,96/img.naturalHeight),sw=Math.max(1,Math.round(img.naturalWidth*sampleScale)),sh=Math.max(1,Math.round(img.naturalHeight*sampleScale)),sample=document.createElement('canvas');sample.width=sw;sample.height=sh;
  const g=sample.getContext('2d');g.drawImage(img,0,0,sw,sh);
  const pixels=g.getImageData(0,0,sw,sh).data;grains=[];
  for(let y=0;y<sh;y+=2)for(let x=0;x<sw;x+=2){const at=(y*sw+x)*4;if(pixels[at+3]<25)continue;const seed=wakeRandom(index*1907+x*17+y*31);
   grains.push({x:(x+.5)/sw-.5,y:(y+.5)/sh-.5,seed,phase:seed*tau,spin:(seed>.5?1:-1)*(.7+wakeRandom(at+9)),colour:`rgb(${pixels[at]},${pixels[at+1]},${pixels[at+2]})`});
  }
  button.style.aspectRatio='1 / '+aspect;
 }
 img.addEventListener('load',prepare,{once:true});if(img.complete&&img.naturalWidth)prepare();
 function warm(width){const h=Math.min(H*.22,width*aspect),cw=Math.ceil(width*4),ch=Math.ceil(h*4);if(lastWidth!==cw||lastHeight!==ch){surface.width=cw;surface.height=ch;lastWidth=cw;lastHeight=ch;}}
 function draw(formation,t,width,leaving){
  const f=clamp(formation),h=Math.min(H*.22,width*aspect),w=width;
  if(f>=.999&&wasClean&&settledWidth===w&&settledHeight===h)return;
  settledWidth=f>=.999?w:-1;settledHeight=h;button.style.height=h+'px';
  // Partial image tiles are revealed only after their matching colour grains settle.
  const imageReveal=ease((f-.57)/.37);img.style.opacity=String(imageReveal);
  img.style.clipPath=`inset(${(1-ease((f-.44)/.53))*50}% round 2px)`;
  button.style.borderColor=`rgba(255,226,237,${imageReveal*.55})`;button.style.background='transparent';button.style.boxShadow=`0 0 ${15*imageReveal}px rgba(255,209,230,${imageReveal*.28}),0 0 ${34*imageReveal}px rgba(243,164,201,${imageReveal*.10})`;
  if(f<=0||f>=.999){if(!wasClean){pen.clearRect(0,0,surface.width,surface.height);wasClean=true;}surface.style.visibility='hidden';return;}
  surface.style.visibility='visible';wasClean=false;
  const cw=Math.ceil(w*4),ch=Math.ceil(h*4);if(lastWidth!==cw||lastHeight!==ch){surface.width=cw;surface.height=ch;lastWidth=cw;lastHeight=ch;}
  pen.clearRect(0,0,cw,ch);pen.globalCompositeOperation='source-over';
  const released=1-f,visibility=ease(f/.11)*(1-ease((f-.83)/.17));
  for(const p of grains){
   const local=ease((f-p.seed*.10)/.90),loose=1-local;
   const radius=(.45+1.15*p.seed)*Math.max(w,h)*loose;
   const spin=p.phase+p.spin*loose*1.9+t*.06*loose;
   const flutter=sin(Math.PI*local)*(.10+.12*p.seed)*w;
   const x=cw/2+p.x*w+radius*cos(spin)+flutter*sin(p.phase+t*.28);
   const y=ch/2+p.y*h+radius*sin(spin)*.68+(leaving?-1:1)*released*released*h*.75;
   const size=Math.max(.8,w/64*(1.25+.6*p.seed))*(.72+.28*local);
   pen.globalAlpha=visibility*(.50+.50*local);pen.fillStyle=p.colour;pen.fillRect(x-size/2,y-size/2,size,size);
   if(p.seed>.965){pen.globalAlpha=visibility*.20;pen.fillStyle='#ffdbed';pen.fillRect(x-1.2,y-1.2,2.4,2.4);}
  }
  pen.globalAlpha=1;
 }
 return {draw,warm};
}
