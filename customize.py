"""Apply local letter/music to both platforms and refresh the local editors."""
from pathlib import Path
import argparse,re,json,base64,mimetypes
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--letter',type=Path,help='JSON: title, body, writingMs')
p.add_argument('--music',type=Path,help='Authorized mp3/wav/ogg recording to embed')
a=p.parse_args();root=Path(__file__).resolve().parent/'outputs'
config=None
if a.letter:
    config=json.loads(a.letter.read_text())
    assert isinstance(config.get('title'),str) and isinstance(config.get('body'),str)
    assert isinstance(config.get('writingMs',60),(int,float)) and 10<=config.get('writingMs',60)<=500
for device in ['Desktop','Mobile']:
    f=root/f'Winter-Star-{device}-v1.1.html';s=f.read_text()
    if config:
        payload=json.dumps(config,ensure_ascii=False).replace('<',r'\u003c')
        s=re.sub(r'(<script id="winter-letter-config" type="application/json">).*?(</script>)',lambda m:m[1]+payload+m[2],s,count=1,flags=re.S)
    if a.music:
        mime=mimetypes.guess_type(a.music.name)[0] or 'audio/mpeg'
        assert mime.startswith('audio/')
        src='data:'+mime+';base64,'+base64.b64encode(a.music.read_bytes()).decode()
        s=re.sub(r'(<audio id="music"[^>]*?)(?: src="[^"]*")?(>)',lambda m:m[1]+' src="'+src+'"'+m[2],s,count=1)
    f.write_text(s)
    editor=root/f'Winter-Photo-Editor-{device}-v1.1.html'
    encoded=base64.b64encode(s.encode()).decode()
    editor.write_text(re.sub(r'const encoded="[A-Za-z0-9+/=]*";',lambda _: 'const encoded="'+encoded+'";',editor.read_text(),count=1))
print('Updated both recipient files and their editor templates. Keep personalized exports private.')
