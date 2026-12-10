"""Python 3.9+; no external dependencies. Rebuilds the demo distribution."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parent
for script in ['work/memory-v11/build.py','work/mobile-v11/build.py']:
    subprocess.run([sys.executable,str(root/script)],cwd=root,check=True)
print('Done. Open index.html or outputs/*.html. Rebuilding resets customizations; keep private exports elsewhere.')
