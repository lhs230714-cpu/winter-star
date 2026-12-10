// Actual project source, broken into independent, dim fragments behind the memory scene.
function createMemoryCodeBackground(anchor){
 const layer=document.createElement('canvas');layer.id='memory-code-background';layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:0;opacity:0';anchor.after(layer);
 const pen=layer.getContext('2d'),source=document.currentScript?.textContent||'';
 const lines=source.split('\n').map(line=>line.trim()).filter(line=>line.length>=18&&line.length<=150&&/\b(function|const|let|return|float|vec[234]|uniform|gl_Position)\b/.test(line)&&!line.includes('base64'));
 const fallback=['function treeRotation(rest) {','return .045 * (elapsed - 2 * (1 - Math.exp(-elapsed / 2)));','const theta = p.orbitPhase + a * p.orbitSpeed;'];
 const pool=(lines.length?lines:fallback).flatMap(text=>{
  const pieces=[];for(let offset=0;offset<text.length;offset+=52){const piece=text.slice(offset,offset+52).trim();if(piece.length>=12)pieces.push(piece);}return pieces;
 });
 // Cache glowing glyph sprites once; letters move independently without live text layout or blur.
 const glyphCache=new Map();
 function glyph(char,size,colour){
  const key=size+'|'+colour+'|'+char;if(glyphCache.has(key))return glyphCache.get(key);
  const tile=document.createElement('canvas'),g=tile.getContext('2d'),pad=10;
  g.font=`${size}px ui-monospace, Menlo, monospace`;const advance=g.measureText(char).width,width=Math.ceil(advance)+pad*2,height=size+pad*2;
  tile.width=width*2;tile.height=height*2;g.scale(2,2);g.font=`${size}px ui-monospace, Menlo, monospace`;g.textBaseline='middle';g.fillStyle=colour;g.shadowColor=colour;g.shadowBlur=5;
  g.fillText(char,pad,height*.5);g.shadowBlur=0;g.fillText(char,pad,height*.5);
  const core=document.createElement('canvas'),c=core.getContext('2d');core.width=width*2;core.height=height*2;c.scale(2,2);c.font=`${size}px ui-monospace, Menlo, monospace`;c.textBaseline='middle';c.fillStyle=colour;c.fillText(char,pad,height*.5);
  const sprite={tile,core,advance,width,height,pad};glyphCache.set(key,sprite);return sprite;
 }
 const rows=Array.from({length:84},(_,i)=>{
  const seed=wakeRandom(i+17031),size=10+Math.floor(6*wakeRandom(i+18131)),text=pool[Math.floor(wakeRandom(i+19231)*pool.length)],colour=i%3?'#eddaff':'#bfe7ff';
  let width=0;const letters=Array.from(text,(char,j)=>{const sprite=glyph(char,size,colour),x=width;width+=sprite.advance;return {sprite,x,space:/\s/.test(char),phase:wakeRandom(i*157+j+27131)*tau,rate:.72+.65*wakeRandom(i*173+j+28231)};});
  return {letters,width,height:size*1.8,x:wakeRandom(i+20331),y:wakeRandom(i+21431),vx:(i%2?1:-1)*(.012+.014*seed),vy:(wakeRandom(i+22531)-.5)*.032,angle:(wakeRandom(i+23631)-.5)*.82,phase:wakeRandom(i+24731)*tau,rate:.21+.31*seed,alpha:.12+.06*wakeRandom(i+25831)};
 });
 function glyphPose(letter,t,rowPhase=0){
  const wave=sin(t*letter.rate+letter.phase),swell=.5+.5*sin(t*.61+letter.phase*.7),hop=Math.pow(Math.max(0,wave),3);
  const bend=6*sin(letter.x*.018-t*.65+rowPhase)+2*sin(letter.x*.04+t*.39+rowPhase),slope=.108*Math.cos(letter.x*.018-t*.65+rowPhase)+.08*Math.cos(letter.x*.04+t*.39+rowPhase);
  return {x:.65*sin(t*.73+letter.phase),y:bend+wave*.75-hop*1.5,angle:slope+.035*sin(t*.81+letter.phase),alpha:.65+.35*swell,glow:.6+.4*(.5+.5*sin(letter.x*.045-t*.8+rowPhase))};
 }
 function rowPose(row,t){
  const margin=Math.max(W*.4,row.width+60),span=W+2*margin,vertical=H*1.8;
  const x=((row.x*span+t*row.vx*W)%span+span)%span-margin+W*.065*sin(t*.18+row.phase),y=((row.y*vertical+t*row.vy*H)%vertical+vertical)%vertical-H*.4+H*.05*sin(t*.16+row.phase*1.7);
  const breath=.5+.5*sin(t*row.rate+row.phase),glimmer=ease((breath-.18)/.72);
  return {x,y,angle:row.angle+.20*sin(t*.17+row.phase),alpha:row.alpha*(.3+.7*glimmer),glow:glimmer*glimmer};
 }
 let last=-1;
 function draw(t,amount,photos=[]){
  layer.style.opacity=String(amount);if(amount<=0){last=-1;return;}
  if(layer.width!==Math.ceil(W)||layer.height!==Math.ceil(H)){layer.width=Math.ceil(W);layer.height=Math.ceil(H);last=-1;}
  if(t>=last&&t-last<1/30)return;last=t;pen.clearRect(0,0,W,H);
  for(const row of rows){const p=rowPose(row,t),reachY=Math.abs(sin(p.angle))*row.width*.5+row.height;
   if(p.alpha<.002||p.x+row.width*.5<-30||p.x-row.width*.5>W+30||p.y+reachY<0||p.y-reachY>H)continue;
   const c=Math.cos(p.angle),s=sin(p.angle);
   for(const letter of row.letters){if(letter.space)continue;const q=glyphPose(letter,t,row.phase),g=letter.sprite,x=letter.x-row.width*.5+q.x,y=q.y,cg=Math.cos(q.angle),sg=sin(q.angle),a=c*cg-s*sg,b=s*cg+c*sg;
    pen.setTransform(a,b,-b,a,p.x+c*x-s*y,p.y+s*x+c*y);pen.globalAlpha=p.alpha*(.28+.18*q.alpha);pen.drawImage(g.core,-g.pad,-g.height*.5,g.width,g.height);pen.globalAlpha=row.alpha*p.glow*q.alpha*q.glow;pen.drawImage(g.tile,-g.pad,-g.height*.5,g.width,g.height);
   }
  pen.setTransform(1,0,0,1,0,0);
  }
  // Keep letters behind even translucent photographs instead of bleeding through their faces.
  for(const photo of photos){pen.save();pen.translate(photo.x,photo.y);pen.rotate(photo.angle||0);pen.clearRect(-photo.codeWidth*.5-5,-photo.codeHeight*.5-5,photo.codeWidth+10,photo.codeHeight+10);pen.restore();}
 }
 return {layer,draw};
}
