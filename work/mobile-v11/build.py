from pathlib import Path
import re,base64,json
root=Path(__file__).resolve().parents[2];w=root/'work/memory-v11';out=root/'outputs'
mobile=(out/'Winter-Star-Mobile.html').read_text()
# Preserve the proven touch/orientation/music/wave engine; normalize only the shader injection anchor.
mobile,n=re.subn(r'float footprint=mix\(\.84,1\.,clamp\(screen.z/110\.,0\.,1\.\)\);\s*gl_PointSize=clamp\(attr.x\*d\*screen.w\*\(\.6\+screen.z/230\.\)\*footprint,\.8,64\.\);','gl_PointSize=clamp(attr.x*d*screen.w*(.6+screen.z/230.),1.,80.);',mobile,count=1);assert n==1
(w/'mobile-input.html').write_text(mobile)
code=(w/'build.py').read_text().replace("(out/'Winter-Star.html').read_text()","(w/'mobile-input.html').read_text()")
code=code.replace("out/'Winter-Star-Desktop-v1.1.html'","out/'Winter-Star-Mobile-v1.1.html'").replace("out/'Winter-Photo-Editor-Desktop-v1.1.html'","out/'Winter-Photo-Editor-Mobile-v1.1.html'").replace("w/'template.html'","w/'mobile-template.html'").replace("w/'qa.html'","w/'mobile-qa.html'")
exec(compile(code,str(w/'build.py'),'exec'),{'__file__':str(w/'build.py')})
p=out/'Winter-Star-Mobile-v1.1.html';s=p.read_text()
s=s.replace('v1.1 电脑端','v1.1 移动端').replace('document.body.append(','mobileStage.append(').replace('document.body.prepend(','mobileStage.prepend(')
# Every overlay shares the same forced-landscape coordinate space.
css_end=s.index('</style>');style=s[:css_end]
# Existing scene units already follow the rotated stage; only convert bare viewport units.
style=style.replace('.calc(var(--scene-vw, 1vw) * 77)', 'calc(var(--scene-vw, 1vw) * .77)')
style=re.sub(r'(?<![\w.])((?:\d*\.)?\d+)vw(?!\))',lambda m:'calc(var(--scene-vw, 1vw) * '+m[1]+')',style)
style=re.sub(r'(?<![\w.])((?:\d*\.)?\d+)vh(?!\))',lambda m:'calc(var(--scene-vh, 1vh) * '+m[1]+')',style)
s=style+s[css_end:]
css='''
#mobile-stage > canvas,#mobile-stage #memory-invitation,#mobile-stage #memory-back,#mobile-stage #memory-heart-catch,#mobile-stage #memory-photos,#mobile-stage #memory-viewer{position:absolute}
body{touch-action:manipulation}
#mobile-stage #memory-invitation{top:3%;font-size:12px;letter-spacing:.12em;padding:2px 8px}
#mobile-stage #memory-back{bottom:max(9px,var(--safe-bottom));min-height:40px;min-width:86px;padding:4px 20px;font-size:12px}
#mobile-stage #memory-viewer{gap:12px;background:rgba(10,6,17,.34)}
#mobile-stage #memory-viewer figure{padding:8px 8px 6px;max-width:54%;max-height:88%;overflow:auto;touch-action:pan-y}
#mobile-stage #memory-viewer img{max-height:calc(var(--scene-vh)*43)}
#mobile-stage #memory-viewer figcaption{font-size:14px;line-height:1.65;max-height:calc(var(--scene-vh)*20);min-height:30px;padding:9px 8px 5px;letter-spacing:.03em}
#mobile-stage #memory-viewer button{width:40px;height:40px;min-width:40px;font-size:28px}
#mobile-stage #memory-viewer .close{top:max(9px,var(--safe-top));right:max(12px,var(--safe-right))}
#mobile-stage .memory-photo{touch-action:manipulation}
#mobile-stage .memory-photo img{max-height:calc(var(--scene-vh)*22)}
#mobile-stage #letter-text{touch-action:pan-y}
'''
s=s.replace('</style>',css+'\n</style>',1)
# Smaller display area uses the existing mobile particle/light profile. New stream/orbit features retain their design.
s=s.replace("Math.max(44,S*.95)","Math.max(46,S*1.1)")
old="const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;"
new="let x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2; if(mobileViewport.rotated){const dx=x;x=y;y=-dx;}"
assert old in s;s=s.replace(old,new,1)
s=s.replace("a.width/Math.max(1,b.width)","(mobileViewport.rotated?a.height:a.width)/Math.max(1,mobileViewport.rotated?b.height:b.width)",1)
s=s.replace("a.height/Math.max(1,b.height)","(mobileViewport.rotated?a.width:a.height)/Math.max(1,mobileViewport.rotated?b.width:b.height)",1)
p.write_text(s)
editor=(out/'Winter-Photo-Editor-Desktop-v1.1.html').read_text().replace('WINTER STAR / DESKTOP v1.1','WINTER STAR / MOBILE v1.1').replace('电脑端照片编辑器','移动端照片编辑器').replace("a.download='Winter-Star-Desktop-v1.1.html'","a.download='Winter-Star-Mobile-v1.1.html'")
editor=re.sub(r'const encoded="[A-Za-z0-9+/=]*";',lambda _:'const encoded="'+base64.b64encode(s.encode()).decode()+'";',editor,count=1)
(out/'Winter-Photo-Editor-Mobile-v1.1.html').write_text(editor)
print('Built public mobile v1.1 and local editor.')
