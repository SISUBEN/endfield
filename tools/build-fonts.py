"""生成本地字体：assets/fonts/*.woff2

用法（在仓库根目录）：python tools/build-fonts.py
需要 fonttools 与 brotli（pip install fonttools brotli）。

- Barlow Condensed / JetBrains Mono：直接下载拉丁子集。
- Noto Sans SC：下载可变字体，按站内实际出现的字符裁剪成一个 woff2。
  修改了页面或数据里的文字后请重新运行，否则新出现的字会回退到系统字体。
"""
import io
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'fonts'
CACHE = ROOT / 'tools' / '.cache'

LATIN = {
    'barlow-condensed-400.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/barlow-condensed@5.0.14/files/barlow-condensed-latin-400-normal.woff2',
    'barlow-condensed-600.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/barlow-condensed@5.0.14/files/barlow-condensed-latin-600-normal.woff2',
    'barlow-condensed-800.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/barlow-condensed@5.0.14/files/barlow-condensed-latin-800-normal.woff2',
    'jetbrains-mono-400.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@5.0.20/files/jetbrains-mono-latin-400-normal.woff2',
    'jetbrains-mono-600.woff2': 'https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@5.0.20/files/jetbrains-mono-latin-600-normal.woff2',
}
NOTO = 'https://github.com/google/fonts/raw/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf'


def download(url, dest):
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(url, timeout=180) as r:
        dest.write_bytes(r.read())
    print(f'  downloaded {dest.name}  {dest.stat().st_size // 1024} KB')


def site_chars():
    chars = set(map(chr, range(0x20, 0x7F)))
    for p in [*ROOT.glob('*.html'), *ROOT.glob('js/*.js')]:
        chars.update(c for c in io.open(p, encoding='utf-8').read() if ord(c) > 0x7F)
    return ''.join(sorted(chars))


def main():
    for name, url in LATIN.items():
        download(url, OUT / name)

    ttf = CACHE / 'NotoSansSC-wght.ttf'
    download(NOTO, ttf)
    text = CACHE / 'chars.txt'
    chars = site_chars()
    io.open(text, 'w', encoding='utf-8').write(chars)
    dest = OUT / 'noto-sans-sc-subset.woff2'
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(ttf), f'--text-file={text}',
                    '--flavor=woff2', '--layout-features=*', f'--output-file={dest}'], check=True)
    print(f'  {dest.name}  {len(chars)} chars  {dest.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
