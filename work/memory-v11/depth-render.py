# Two depth-separated GPU views share the same immutable geometry; no rebuild on switching.
s=s.replace('let forestLayer=null;', 'let forestLayer=null,memoryForegroundLayer=null,memoryGeometry=null;',1)
s=s.replace('function createForest() {','function createForest(depthPass=0) {',1)
s=s.replace('forestLayer=layer;',"if(depthPass){memoryForegroundLayer=layer;layer.id='memory-stream-foreground';layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:8;mix-blend-mode:screen';document.body.append(layer);}else forestLayer=layer;",1)
s=s.replace('vec3 p=pos; memoryWhite=0.;','vec3 p=pos; memoryWhite=0.;memoryDepth=0.;',1)
s=s.replace('varying float memoryWhite;', 'varying float memoryWhite; varying float memoryDepth;',2)
# Add depth split to the vertex shader, with all projections in the same CSS pixel coordinates.
needle='    uniform vec2 memory;'
adapter='''
    uniform float memoryPass;
    uniform vec4 memoryBoxes[12];
    uniform vec4 memoryPhotoDepth[12];
    void memoryDepthSplit(vec2 pixel){
      bool front=false;
      if(memory.y>.01){
        for(int i=0;i<12;i++){
          vec4 box=memoryBoxes[i];
          if(box.z>.1&&box.w>.1){
            vec2 delta=pixel-box.xy;float c=memoryPhotoDepth[i].y,s=memoryPhotoDepth[i].z;
            vec2 local=vec2(delta.x*c+delta.y*s,-delta.x*s+delta.y*c);
            if(abs(local.x)<box.z&&abs(local.y)<box.w&&memoryDepth>memoryPhotoDepth[i].x+.04){front=true;break;}
          }
        }
      }
      if((memoryPass>.5&&!front)||(memoryPass<.5&&front)){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;}
    }
'''
# memory is declared before the helper that reads it.
s=s.replace(needle,'    varying float memoryDepth;\n'+needle+adapter,1)
s=s.replace('varying float memoryWhite; varying float memoryDepth;','varying float memoryWhite;',1)
s=s.replace('vec3 target=memoryFlow(seed);','vec3 target=memoryFlow(seed);memoryDepth=target.z*.975+target.y*.22;',2)
s=s.replace('vec2 original=vec2(x*screen.x,y*screen.y),target=memoryTarget(seed);','vec2 original=vec2(x*screen.x,y*screen.y),target=memoryTarget(seed);vec3 skyMemory=memoryFlow(seed);memoryDepth=skyMemory.z*.975+skyMemory.y*.22;',1)
# Dim and shrink distant grains while retaining the established pink/white ratio.
shade='float perspectiveNear=smoothstep(-5.,4.,memoryDepth);shine*=mix(1.,mix(.22,1.05,perspectiveNear),f);gl_PointSize*=mix(1.,mix(.74,1.1,perspectiveNear),f);'
s=s.replace(white_code,white_code+shade,2)
s=s.replace('        return;\n      }\n      if(kind>7.5)', '        memoryDepthSplit(point);return;\n      }\n      if(kind>7.5)',1) if False else s
# The sky branch is the only one with a final point variable and this exact point-size cap.
sky_end=white_code+shade+'\n        return;'
assert sky_end in s
s=s.replace(sky_end,white_code+shade+'\n        memoryDepthSplit(point);return;',1)
fast_end='*(1.-memoryWhite*.12);\n        return;'
assert fast_end in s
s=s.replace(fast_end,'*(1.-memoryWhite*.12);\n        float perspectiveNear=smoothstep(-5.,4.,memoryDepth);shine*=mix(.22,1.05,perspectiveNear);gl_PointSize*=mix(.74,1.1,perspectiveNear);if(memoryHash(seed+6.)>=.90)shine*=.24;memoryDepthSplit(xy);return;',1)
s=s.replace('if(kind>7.5)shine*=m;'+white_code+shade,'if(kind>7.5)shine*=m;'+white_code+shade+'if(memoryHash(seed+6.)>=.90)shine*=mix(1.,.24,f);memoryDepthSplit(xy);',1)
# One immutable typed array is uploaded once to each context at page load.
s=s.replace('  const data=[];\n  function point(', '  const data=[];if(!memoryGeometry){\n  function point(',1)
needle='  const buf=gl.createBuffer();'
s=s.replace(needle,'  memoryGeometry=new Float32Array(data);}\n'+needle,1)
s=s.replace('gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);','gl.bufferData(gl.ARRAY_BUFFER,memoryGeometry,gl.STATIC_DRAW);',1)
s=s.replace('num=data.length/9','num=memoryGeometry.length/9',1)
s=s.replace("'treeTurn','memory'].map(loc)","'treeTurn','memory','memoryPass','memoryBoxes[0]','memoryPhotoDepth[0]'].map(loc)",1)
s=s.replace('gl.uniform2f(uniforms[7],memoryAge,memoryBlend);','gl.uniform2f(uniforms[7],memoryAge,memoryBlend);\n    if(depthPass&&(!memoryBlend||!memoryScene.depthCount()))return;\n    gl.uniform1f(uniforms[8],depthPass);gl.uniform4fv(uniforms[9],memoryScene.depthBoxes());gl.uniform4fv(uniforms[10],memoryScene.depthMeta());',1)
s=s.replace('const renderForest=createForest();','const renderForest=createForest();const renderMemoryForeground=renderForest?createForest(1):null;',1)
# Both passes follow the current frame’s photo positions, avoiding one-frame depth disagreement.
s=s.replace('if(renderForest)renderForest(t,rest);if(!memoryScene.isActive()', 'if(!memoryScene.isActive()',1)


# Compile the foreground pipeline before interaction; the zero-box pass draws no visible pixels.
s=s.replace('  return (t,rest)=>{',"""  if(depthPass){gl.uniform4f(uniforms[0],W,H,S,canvas.width/W);gl.uniform2f(uniforms[7],10,1);gl.uniform1f(uniforms[8],1);gl.drawArrays(gl.POINTS,0,num);gl.clear(gl.COLOR_BUFFER_BIT);}
  return (t,rest)=>{""",1)
