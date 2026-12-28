"""사진, 데이터, 요청문을 합쳐 ../index.html 한 파일로 묶는다.  실행: python build.py"""
import base64
import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent.parent                      # 연수 작업 폴더

data = json.loads((ROOT / "05_웹앱_데이터/scenario.json").read_text(encoding="utf-8"))
boxes = json.loads((SRC / "boxes.json").read_text(encoding="utf-8"))

# 요청문 6개는 따라하기 안내의 원문을 그대로 쓴다
guide = (ROOT / "따라하기_안내와_프롬프트.txt").read_text(encoding="utf-8")
part = guide.split("한 단계씩 따라 하기", 1)[1].split("문제가 생겼다면", 1)[0]
prompts = [s.strip() for s in part.splitlines() if re.search(r"(줘|마)\.$", s.strip())]
assert len(prompts) == 6, f"요청문이 {len(prompts)}개입니다."

photos = {p.name: p for d in ("01_시연_작업폴더/영수증", "02_추가_영수증") for p in (ROOT / d).glob("*.jpg")}
files = [r["file"] for r in data["receipts"]]
assert len(files) == 16 and set(files) == set(photos) == set(boxes), "거래와 사진이 맞지 않습니다."
images = {f: base64.b64encode(photos[f].read_bytes()).decode() for f in files}

dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
html = (SRC / "template.html").read_text(encoding="utf-8")
for key, val in {
    "CSS": (SRC / "style.css").read_text(encoding="utf-8"),
    "DATA": dump(data), "BOX": dump(boxes), "PROMPTS": dump(prompts), "IMG": dump(images),
    "JS": (SRC / "app.js").read_text(encoding="utf-8"),
}.items():
    mark = "/*{{" + key + "}}*/"
    assert html.count(mark) == 1, key
    html = html.replace(mark, val)

out = SRC.parent / "index.html"
out.write_text(html, encoding="utf-8", newline="\n")
print(f"{out.name} {out.stat().st_size / 1048576:.2f}MB, 요청문 {len(prompts)}개, 사진 {len(images)}장")
