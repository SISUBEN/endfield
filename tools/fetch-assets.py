"""把 js/data.js 里的外链图片下载到 assets/ 并改写为本地路径。

用法（在仓库根目录）：python tools/fetch-assets.py
需要 ImageMagick（magick 命令）。已是本地路径的条目会被跳过，可重复运行。
"""
import io
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'js' / 'data.js'
WIKI = 'https://patchwiki.biligame.com/images/zmd/'


def fetch(url, dest, resize, quality):
    """下载 url，缩放并转成 WebP 写到 dest。"""
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        return
    with tempfile.NamedTemporaryFile(suffix=Path(url).suffix or '.img', delete=False) as tmp:
        with urllib.request.urlopen(url, timeout=60) as r:
            tmp.write(r.read())
    subprocess.run(['magick', tmp.name, '-resize', resize, '-quality', str(quality), str(dest)], check=True)
    Path(tmp.name).unlink()
    print(f'  {dest.relative_to(ROOT)}  {dest.stat().st_size // 1024} KB')


def main():
    src = io.open(DATA, encoding='utf-8').read()
    ops_start = src.index('operators: [')
    ops_end = src.index('// 官网「世界观资料」')
    ops = src[ops_start:ops_end]

    # 每个干员条目以 "{ n: '名字', en: '英文'" 开头；用序号 + 英文名生成文件名
    entries = list(re.finditer(r"\{ n: '([^']+)', en: '([^']*)'", ops))
    out, pos = [], 0
    for i, m in enumerate(entries):
        end = entries[i + 1].start() if i + 1 < len(entries) else len(ops)
        block = ops[m.start():end]
        slug = f"{i + 1:02d}-{re.sub(r'[^a-z0-9]+', '-', m.group(2).lower()).strip('-') or 'op'}"

        def art(mm, slug=slug):
            fetch(WIKI + 'thumb/' + mm.group(1), ROOT / 'assets/operators/art' / f'{slug}.webp', '800x800>', 82)
            return f"art: 'assets/operators/art/{slug}.webp'"

        def avatar(mm, slug=slug):
            fetch(WIKI + mm.group(1), ROOT / 'assets/operators/avatar' / f'{slug}.webp', '240x240>', 84)
            return f"avatar: 'assets/operators/avatar/{slug}.webp'"

        block = re.sub(r"art: art\('([^']+)'\)", art, block)
        block = re.sub(r"avatar: W \+ '([^']+)'", avatar, block)
        out.append(ops[pos:m.start()] + block)
        pos = end
    ops = ''.join(out) + ops[pos:]

    rest = src[ops_end:]
    n = [0]

    def cover(mm):
        n[0] += 1
        name = f'{n[0]:02d}.webp'
        fetch(mm.group(1), ROOT / 'assets/media' / name, '1600x900>', 80)
        return f"cover: 'assets/media/{name}'"

    rest = re.sub(r"cover: '(https://[^']+)'", cover, rest)

    io.open(DATA, 'w', encoding='utf-8', newline='\n').write(src[:ops_start] + ops + rest)
    print('data.js updated')


if __name__ == '__main__':
    sys.exit(main())
