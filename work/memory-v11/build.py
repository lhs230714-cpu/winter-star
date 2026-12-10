from pathlib import Path
import re,json,base64
r=Path(__file__).resolve().parents[2];w=r/'work/memory-v11';out=r/'outputs'
s=(out/'Winter-Star.html').read_text()
header='\n<!-- 原作者：叶雨 | v1.1 电脑端 · 回忆星流。允许学习、修改、转载；转载及二次发布须保留原作者署名与授权说明，网页保留可见署名。第三方音乐不包含在代码授权中。 -->\n'
s=s.replace('<!doctype html>','<!doctype html>'+header,1)
s=s.replace('</style>',(w/'style.css').read_text()+'\n</style>',1)
config='<!-- WINTER_PHOTOS_START -->\n<script id="winter-photo-config" type="application/json">{"photos":[]}</script>\n<!-- WINTER_PHOTOS_END -->\n'
s=s.replace("<script>\n'use strict';",config+"<script>\n'use strict';",1)
s=s.replace("const parcelLayer=document.createElement('canvas');","const parcelLayer=document.createElement('canvas');parcelLayer.id='memory-parcel-source';",1)
s=s.replace('parcelLayer.after(layer);',"layer.id='memory-letter-source';parcelLayer.after(layer);",1)
# Stable references to the real forest canvas; the global is ready before creation.
s=s.replace('function createForest() {','let forestLayer=null;\nfunction createForest() {',1)
s=s.replace("const gl = layer.getContext('webgl',", "forestLayer=layer;\n  const gl = layer.getContext('webgl',",1)
# Dedicated, deterministic flow in world space. Shader reuses the existing GPU particles.
helper='''
    uniform vec2 memory;
    float memoryHash(float x){return fract(sin(x*127.1+311.7)*43758.5453);}
    vec3 memoryFlow(float seed){
      float a=max(0.,memory.x),band=floor(memoryHash(seed+1.)*3.);
      float travel=memoryHash(seed+2.)*11.8+a*(1.15+.82*memoryHash(seed+3.));
      float y=-5.9+mod(travel,11.8),q=memoryHash(seed+6.);
      float fan=pow(smoothstep(-5.25,4.9,y),1.05);
      float phase=band*2.0943951+y*.43+a*.14;
      phase+=.10*sin(y*.55+band*1.9+a*.06);
      phase+=(memoryHash(seed+5.)-.5)*1.2;
      float root=1.-smoothstep(-5.5,-2.7,y);
      float breath=.09*sin(a*.82)+.055*sin(a*1.29);
      float radial=.86+4.35*fan+root*breath+(.14+.44*fan)*sin(y*.71+band*1.43+a*.17);
      radial+=(memoryHash(seed+4.)-.5)*(.9+2.1*fan);
      float rootDrift=root*(.20*sin(a*.39)+.12*sin(a*.73));
      float x=radial*cos(phase)+rootDrift+(.08+.25*fan)*sin(y*1.24+band+a*.23);
      float z=radial*sin(phase)*.73+(.06+.32*fan)*sin(y*.81-band+a*.21);
      if(q>.86&&q<.90){
        float u=memoryHash(seed+10.);x=(u-.5)*(2.+fan*9.6);z=-4.8-.9*memoryHash(seed+11.);
      }
      if(q>=.90){
        float band=floor(memoryHash(seed+9.)*3.);
        float orbital=memoryHash(seed+8.)*6.2831853+a*.40;
        float radius=2.6+4.6*memoryHash(seed+7.);
        x=radius*cos(orbital)*1.35*max(1.,screen.x/screen.y/1.6);z=radius*sin(orbital)*.72;
        y=(memoryHash(seed+11.)-.5)*9.0-.20;
        float ox=x;x=ox*.9702957263-y*.2419218956;y=ox*.2419218956+y*.9702957263;
      }
      return vec3(x,y,z);
    }
    vec2 memoryScreen(vec3 p){
      float depth=p.z*.975+p.y*.22,d=9./(9.-depth*.65),scale=min(screen.y*.14,screen.x*.115);
      return vec2(screen.x*.5+scale*p.x*d,screen.y*.49-scale*(p.y*.975-p.z*.22)*d);
    }
    vec2 memoryTarget(float seed){
      vec2 point=memoryScreen(memoryFlow(seed));
      return point;
    }
'''
s=s.replace('uniform float treeTurn;', 'uniform float treeTurn;'+helper,1)
s=s.replace('if(kind>5.5){','if(kind>7.5){tint=vec3(1.,.67,.81);alpha=memory.y*.34;}\n      else if(kind>5.5){',1)
old='''gl_Position=vec4(x*2.-1.,1.-y*2.,0.,1.);
        gl_PointSize=attr.x*screen.w;
        return;'''
new='''vec2 original=vec2(x*screen.x,y*screen.y),target=memoryTarget(seed);
        float f=smoothstep(seed*.45,2.8+seed*.45,max(0.,memory.x))*memory.y;
        vec2 curl=vec2(sin(seed*67.+memory.x*.5),cos(seed*57.+memory.x*.4))*screen.y*.12*sin(f*3.14159);
        vec2 point=mix(original,target,f)+curl;
        gl_Position=vec4(point/screen.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        gl_PointSize=mix(attr.x,1.45+fract(seed*31.)*1.25,f)*screen.w;
        tint=mix(tint,vec3(1.,.30,.57),f);shine=mix(shine,.24,f);
        return;'''
assert old in s;s=s.replace(old,new,1)
s=s.replace('if(kind<2.5){\n        float cr=', 'if(kind>7.5){}else if(kind<2.5){\n        float cr=',1)
# Override final projection only after normal tree, ground and lamp shading has been computed.
old='''gl_Position=vec4(xy/screen.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=clamp(attr.x*d*screen.w*(.6+screen.z/230.),1.,80.);
      shine=alpha;'''
new='''float m=memory.y;
      float f=smoothstep(seed*.45,3.0+seed*.45,max(0.,memory.x))*m;
      vec3 target=memoryFlow(seed);
      vec2 curve=vec2(sin(seed*71.+memory.x*.3),cos(seed*81.+memory.x*.4))*screen.y*.15*sin(f*3.14159);
      xy=mix(xy,memoryTarget(seed),f)+curve;
      gl_Position=vec4(xy/screen.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=mix(clamp(attr.x*d*screen.w*(.6+screen.z/230.),1.,80.),(1.05+memoryHash(seed+15.)*1.45)*screen.w,f);
      tint=mix(tint,mix(vec3(.96,.12,.42),vec3(1.,.42,.67),seed),f);
      float space=.24+.76*smoothstep(.45,1.65,abs(target.x));
      float ends=smoothstep(-6.5,-4.1,target.y)*(1.-smoothstep(4.9,6.2,target.y));
      shine=mix(alpha,(.18+.29*seed)*space*ends,f);'''
assert old in s;s=s.replace(old,new,1)
s=s.replace("'canopyPulse','treeTurn'].map(loc)","'canopyPulse','treeTurn','memory'].map(loc)",1)
old='''gl.clear(gl.COLOR_BUFFER_BIT);if(rest<0)return;'''
new='''gl.clear(gl.COLOR_BUFFER_BIT);if(rest<0)return;
    const memoryAge=typeof memoryScene==='undefined'?-1:memoryScene.flowAge(t),memoryBlend=typeof memoryScene==='undefined'?0:memoryScene.blend(t);
    gl.uniform2f(uniforms[7],memoryAge,memoryBlend);
'''
assert old in s;s=s.replace(old,new,1)
s=s.replace('gl.uniform1f(uniforms[6],treeRotation(rest));','gl.uniform1f(uniforms[6],memoryBlend>0?mix(treeRotation(rest),memoryScene.turn(),memoryBlend):treeRotation(rest));',1)
# Hide extra GPU points when the original chapter is visible.
s=s.replace('shine=mix(alpha,(.18+.29*seed)*space*ends,f);','shine=mix(alpha,(.18+.29*seed)*space*ends,f);if(kind>7.5)shine*=m;',1)
# A persistent white flag gives one glowing white grain per pink grain.
s=s.replace('attribute vec2 ignition;', 'attribute vec2 ignition; attribute float memoryGlow;',1)
s=s.replace('varying float shine;', 'varying float shine; varying float memoryWhite;',2)
s=s.replace('vec3 p=pos;', 'vec3 p=pos; memoryWhite=0.;',1)
s=s.replace('data.push(x,y,z,size,seed,kind,born,duration);', 'const white=(data.length/9)%2===1?1:0;data.push(x,y,z,size,seed,kind,born,duration,white);',1)
s=s.replace("['ignition',24,2]])", "['ignition',24,2],['memoryGlow',32,1]])",1)
s=s.replace('gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset);','gl.vertexAttribPointer(loc,size,gl.FLOAT,false,36,offset);',1)
s=s.replace('num=data.length/8','num=data.length/9')
white_code="memoryWhite=memoryGlow*f;tint=mix(tint,vec3(1.,.965,1.),memoryWhite);gl_PointSize*=1.-memoryWhite*.12;shine*=1.+memoryWhite*.15;"
s=s.replace('tint=mix(tint,vec3(1.,.30,.57),f);shine=mix(shine,.24,f);','tint=mix(tint,vec3(1.,.30,.57),f);shine=mix(shine,.24,f);'+white_code,1)
s=s.replace('if(kind>7.5)shine*=m;','if(kind>7.5)shine*=m;'+white_code,1)
s=s.replace('float light=exp(-r*6.)+.19*exp(-r*2.);','float light=exp(-r*6.)+(.19+.10*memoryWhite)*exp(-r*2.)+.90*memoryWhite*exp(-r*20.);',1)
# Reuse the flow position and skip invisible tree/ground wave work once the transition settles.
s=s.replace('vec2 memoryTarget(float seed){\n      vec2 point=memoryScreen(memoryFlow(seed));','vec2 memoryTargetFrom(vec3 position,float seed){\n      vec2 point=memoryScreen(position);',1)
s=s.replace('      return point;\n    }\n','      return point;\n    }\n    vec2 memoryTarget(float seed){return memoryTargetFrom(memoryFlow(seed),seed); }\n',1)
s=s.replace('xy=mix(xy,memoryTarget(seed),f)+curve;','xy=mix(xy,memoryTargetFrom(target,seed),f)+curve;',1)
fast_flow="""
      if(memory.y>.999&&memory.x>3.55){
        vec3 target=memoryFlow(seed);vec2 xy=memoryTargetFrom(target,seed);
        gl_Position=vec4(xy/screen.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        memoryWhite=memoryGlow;
        tint=mix(mix(vec3(.96,.12,.42),vec3(1.,.42,.67),seed),vec3(1.,.965,1.),memoryWhite);
        float space=.24+.76*smoothstep(.45,1.65,abs(target.x));
        float ends=smoothstep(-6.5,-4.1,target.y)*(1.-smoothstep(4.9,6.2,target.y));
        shine=(kind>5.5?.24:(.18+.29*seed)*space*ends)*(1.+memoryWhite*.15);
        gl_PointSize=(kind>5.5?1.45+fract(seed*31.)*1.25:1.05+memoryHash(seed+15.)*1.45)*screen.w*(1.-memoryWhite*.12);
        return;
      }
"""
s=s.replace('vec3 p=pos; memoryWhite=0.;','vec3 p=pos; memoryWhite=0.;'+fast_flow,1)
s=s.replace('tint=mix(tint,vec3(1.,.30,.57),f);shine=', 'gl_PointSize=min(gl_PointSize,mix(80.,3.8*screen.w,smoothstep(0.,.20,memory.y)));tint=mix(tint,vec3(1.,.30,.57),f);shine=',1)
s=s.replace('if(letterDelivery?.isReading())return;','if(letterDelivery?.isReading()||memoryScene?.isActive())return;')
s=s.replace('updateStarPointer(t);\n ctx.fillStyle=', 'updateStarPointer(t);memoryScene.beginHeart();\n ctx.fillStyle=',1)
heart_line=next(line for line in s.splitlines() if 'const [X,Y,d]=project(hpos[0]+width*' in line)
s=s.replace(heart_line,heart_line.replace('const [X,Y,d]','let [X,Y,d]')+"\n   const originalHeartCtx=ctx,transferPen=memoryScene.heartPen();if(transferPen){[X,Y,d]=memoryScene.heartPoint([X,Y,d],i,t);ctx=transferPen;}",1)
s=s.replace('ctx.globalAlpha=oldAlpha;\n   if(i%15===0 && age>1.15){','ctx.globalAlpha=oldAlpha;if(transferPen)ctx=originalHeartCtx;\n   if(i%15===0 && age>1.15&&!memoryScene.isActive()){',1)

s=s.replace("function snowLight(x,y,size,phase,t){", """function snowLight(x,y,size,phase,t){
  const originalSnowCtx=ctx;[x,y,size]=memoryScene.snowPoint(x,y,size,phase,t);const snowPen=memoryScene.snowPen();if(snowPen){snowPen.globalAlpha=ctx.globalAlpha*memoryScene.snowShade();ctx=snowPen;}
""",1)
s=s.replace('ctx.drawImage(flakeSprite,x-r,y-r,2*r,2*r);','ctx.drawImage(flakeSprite,x-r,y-r,2*r,2*r);ctx=originalSnowCtx;',1)
# Return weather starts above the viewport after one second; it never unmasks old positions.
weather="""
function drawReturningWeather(age,t){
 function flake(f,incoming){
  const seed=wakeRandom(f.phase*719+41),delay=seed*2.5,elapsed=age-delay,speed=.048+.108*f.depth;
  const pass=elapsed<0?0:Math.floor(elapsed*speed/1.05),y=elapsed<0?-.015+elapsed*speed:(elapsed*speed)%1.05-.015;
  const lane=incoming?f.lane:wakeRandom(f.phase*317+83),wind=.016*sin(t*.58+y*3.6)+.009*sin(t*(.51+f.depth*.42)+f.phase);
  const x=((lane+pass*.381966+wind+1)%1)*W,size=incoming?.72+2.12*f.depth**2:(.65+1.15*f.depth)*(.87+.42*f.depth);
  ctx.globalAlpha=(incoming?.38:.45)+(incoming?.52:.5)*f.depth;
  snowLight(x,y*H,size,f.phase,t);
 }
 for(const f of snow)flake(f,false);for(const f of snowfall)flake(f,true);ctx.globalAlpha=1;
}
"""
s=s.replace('function drawSnow(t,starPixel,age){',weather+"\nfunction drawSnow(t,starPixel,age){\n const weather=memoryScene.weatherAge(t);if(weather!==null){lastSnowTime=t;drawReturningWeather(weather,t);return;}",1)
s=s.replace('function drawIncomingSnow(age){','function drawIncomingSnow(age){\n if(memoryScene.weatherAge(now())!==null)return;',1)
# Keep the small envelope source CPU-backed; its idle cache never forces a GPU readback.
s=s.replace("const layer=document.createElement('canvas'),pen=layer.getContext('2d');\n layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3';", "const layer=document.createElement('canvas'),pen=layer.getContext('2d',{willReadFrequently:true});\n layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3';",1)
# Skip inactive wave slots; active beat shapes and timing remain unchanged.
s=s.replace('for(int i=0;i<12;i++){','for(int i=0;i<12;i++){\n          if(amplitude[i]<=.0001)continue;',1)
# Do not keep rasterizing gift/envelope layers or blurring invisible light canvases.
s=s.replace('if(renderForest)renderForest(t,rest);drawParcels(rest);codePoem?.show(rest);letterDelivery?.draw(rest,t);','if(renderForest)renderForest(t,rest);if(!memoryScene.isActive()||memoryScene.needsSourceDraw(t)){drawParcels(rest);codePoem?.show(rest);letterDelivery?.draw(rest,t);}',1)
s=s.replace('function finishLight(){\n ctx=sceneContext;','function finishLight(){\n ctx=sceneContext;if(memoryScene.isActive()&&memoryScene.blend(now())>.999)return;',1)
s=s.replace('function drawHeartbeatHalos(rest,position){','function drawHeartbeatHalos(rest,position){\n if(memoryScene.isActive()&&memoryScene.blend(now())>.999)return;',1)
exec((w/'depth-render.py').read_text())
# A sparse bright subset gets a wider soft sprite; preserve the pink/white count and depth split.
sparkle="float memorySpark=step(.985,memoryHash(seed+81.))*memoryWhite;float shimmer=.72+.28*sin(time*.85+seed*53.);gl_PointSize*=1.+memorySpark*1.9;shine*=1.+memorySpark*1.7*shimmer;"
s=s.replace('memoryDepthSplit(xy);',sparkle+'memoryDepthSplit(xy);')
s=s.replace('memoryDepthSplit(point);',sparkle+'memoryDepthSplit(point);')

s=s.replace('let [hx,hy]=project(...hpos);', 'let [hx,hy]=project(...hpos);memoryScene.positionHeart(hx,hy,Math.max(44,S*.95));',1)
s=s.replace('function frame(){',(w/'photo-morph.js').read_text()+'\n'+(w/'nebula-orbits.js').read_text()+'\n'+(w/'heart-transfer.js').read_text()+'\n'+(w/'scene-transfer.js').read_text()+'\n'+(w/'snow-transfer.js').read_text()+'\n'+(w/'code-background.js').read_text()+'\n'+(w/'scene.js').read_text()+'\nfunction frame(){',1)
s=s.replace("document.querySelector('#hint').classList.toggle", "memoryScene.update(t,rest);\n document.querySelector('#hint').classList.toggle",1)
# Fallback is explicitly a particle scene as well, rendered on a transparent separate canvas.
fallback='''
const memoryFallback=document.createElement('canvas');memoryFallback.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3';document.body.append(memoryFallback);const memoryPen=memoryFallback.getContext('2d');
function drawMemoryFallback(t){if(renderForest)return;const f=memoryScene.blend(t);if(memoryFallback.width!==canvas.width||memoryFallback.height!==canvas.height){memoryFallback.width=canvas.width;memoryFallback.height=canvas.height;}memoryPen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);memoryPen.clearRect(0,0,W,H);if(!f)return;const a=memoryScene.age(t),scale=Math.min(H*.132,W*.14);for(let i=0;i<18000;i++){const seed=wakeRandom(i+709),y=-4.7+(seed*9.7+a*(1.15+.82*wakeRandom(i+21)))%9.7,fan=ease((y+4.9)/9.8),phase=(i%3)*tau/3+y*.43+a*.14+.37*sin(y*.84+i%3+a*.13)+(wakeRandom(i+71)-.5)*1.4,r=.72+3.68*fan+(.14+.44*fan)*sin(y*.71+i%3)+(wakeRandom(i+93)-.5)*(.38+1.5*fan),x=r*cos(phase),z=r*sin(phase)*.78,d=9/(9-z*.68-y*.075);memoryPen.globalAlpha=f*(.14+.2*seed)*(.24+.76*ease((Math.abs(x)-.55)/1.15));memoryPen.fillStyle=i%2?'#fff4ff':'#f476ac';memoryPen.fillRect(W*.5+W*.145*x*d,H*.49-H*.122*(y*.96-z*.1)*d,1.2,1.2);}}
'''
s=s.replace('const memoryScene=createMemoryScene();','const memoryScene=createMemoryScene();'+fallback,1)
s=s.replace('memoryScene.update(t,rest);','memoryScene.update(t,rest);drawMemoryFallback(t);if(renderForest)renderForest(t,rest);if(renderMemoryForeground)renderMemoryForeground(t,rest);',1)
# Recover the previous editor's sample images, without its removed hanging feature.
sample=json.loads((r/'demo-photos.json').read_text())['photos']
photos=[dict(sample[i%len(sample)],caption='示意画面 · 请在本地编辑器替换') for i in range(12)]
payload=json.dumps({'photos':photos},ensure_ascii=False).replace('<','\\u003c')
s=s.replace('{"photos":[]}',payload,1)
(out/'Winter-Star-Desktop-v1.1.html').write_text(s)
(w/'template.html').write_text(s)
# QA only: envelope is settled, but the spacebar still has to be pressed.
qa=s.replace('function frame(){','finishPrologue();count=3;burst=now()-flightEnd-24;land=now()-24;soundState.muted=true;\nfunction frame(){',1)
qa=qa.replace('const memoryScene=createMemoryScene();','const memoryScene=createMemoryScene();const badge=document.createElement("span");badge.style="position:fixed;left:10px;top:10px;color:white;z-index:80";badge.textContent="GPU: "+!!renderForest;document.body.append(badge);')
(w/'qa.html').write_text(qa)
# Reuse the already verified local import/export editor; replace only its bundled template and copy.
e=(w/'editor.html').read_text()
e=re.sub(r'const encoded="[A-Za-z0-9+/=]*";',lambda _: 'const encoded='+json.dumps(base64.b64encode(s.encode()).decode())+';',e,count=1)

# Fix all generated text escaping and support safe captions in the standalone recipient file.
e=e.replace(".replace(/</g,'\\u003c')",".replace(/</g,String.fromCharCode(92)+'u003c')")
e=e.replace("finishPrologue();count=3;burst=now()-flightEnd-18;land=now()-18;soundState.muted=true;", "finishPrologue();count=3;burst=now()-flightEnd-24;land=now()-24;soundState.muted=true;")
e=re.sub(r'const encoded="[A-Za-z0-9+/=]*";',lambda _: 'const encoded='+json.dumps(base64.b64encode(s.encode()).decode())+';',e,count=1)
(out/'Winter-Photo-Editor-Desktop-v1.1.html').write_text(e)
print('Memory chapter and local editor built.')
