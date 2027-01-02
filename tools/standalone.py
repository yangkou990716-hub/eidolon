"""將可編輯模組組裝成無需網路的遊戲，保留載入順序。"""
import base64,json,pathlib,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
src=root/'src'
files=json.loads((src/'modules.json').read_text())
assert len(files)==len(set(files))
pack={name:(src/name).read_text() for name in files}
style=(src/'style.css').read_text().replace('{{font}}',base64.b64encode((root/'assets/Temple.ttf').read_bytes()).decode())
source=json.dumps(pack,ensure_ascii=False).replace('<',r'\u003c')
page=(src/'page.html').read_text().replace('{{styles}}',style).replace('{{scripts}}',source)
dst=Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist/index.html'
dst.parent.mkdir(exist_ok=True,parents=True)
dst.write_text(page, encoding='utf-8', newline='\n')
print(dst, dst.stat().st_size, 'bytes,', len(files),'modules')
