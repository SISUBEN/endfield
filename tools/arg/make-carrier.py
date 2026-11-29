"""生成第 4 关的载波录音：听起来像噪声，频谱图里能看到批次编号。
用法：python3 tools/arg/make-carrier.py [文字] —— 默认 PT-4471，输出 assets/media/rl-c4a7.wav
同时在 tools/.cache/ 输出一张频谱预览图用于自检。"""
import sys, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
TEXT = sys.argv[1] if len(sys.argv) > 1 else 'PT-4471'
SR, DUR = 16000, 6.0
F_LO, F_HI = 1800, 6200          # 文字所在频段
rng = np.random.default_rng(4471)

# 1. 把文字画成位图（行 = 频率，列 = 时间）
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', 40)
w = int(font.getlength(TEXT)) + 16
img = Image.new('L', (w, 52), 0)
ImageDraw.Draw(img).text((8, 2), TEXT, fill=255, font=font)
bmp = np.asarray(img, dtype=float) / 255.0
rows, cols = bmp.shape

# 2. 每一行对应一个正弦频率，按列随时间开关（加少量平滑避免咔哒声）
t = np.arange(int(SR * DUR)) / SR
lead, tail = 0.6, 0.6                                 # 前后留白
span = DUR - lead - tail
col_idx = np.clip(((t - lead) / span * cols).astype(int), 0, cols - 1)
active = (t >= lead) & (t < DUR - tail)
freqs = np.linspace(F_HI, F_LO, rows)
sig = np.zeros_like(t)
for r, f in enumerate(freqs):
    env = bmp[r, col_idx] * active
    if env.max() == 0:
        continue
    env = np.convolve(env, np.hanning(161) / np.hanning(161).sum(), mode='same')
    sig += env * np.sin(2 * np.pi * f * t + rng.uniform(0, 2 * np.pi))
sig /= np.abs(sig).max()

# 3. 混入“载波”：低频嗡鸣、脉冲和宽带噪声，让耳朵只听到杂音
hum = 0.35 * np.sin(2 * np.pi * 220 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t))
pulse = 0.25 * np.sin(2 * np.pi * 880 * t) * ((t * 4) % 1 < 0.08)
noise = rng.normal(0, 1, t.size)
noise = np.convolve(noise, [0.25, 0.5, 0.25], mode='same') * 0.16
mix = 0.85 * sig + hum + pulse + noise
fade = np.minimum(1, np.minimum(t / 0.05, (DUR - t) / 0.05))
mix = mix * fade / np.abs(mix).max() * 0.9

out = ROOT / 'assets/media/rl-c4a7.wav'
with wave.open(str(out), 'wb') as wf:
    wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((mix * 32767).astype('<i2').tobytes())
print(out.relative_to(ROOT), out.stat().st_size, 'bytes')

# 4. 频谱预览（自检用）
n, hop = 1024, 128
frames = np.lib.stride_tricks.sliding_window_view(mix, n)[::hop] * np.hanning(n)
spec = 20 * np.log10(np.abs(np.fft.rfft(frames, axis=1)).T + 1e-6)
spec = np.flipud(np.clip((spec - spec.max() + 70) / 70, 0, 1))
cache = ROOT / 'tools/.cache'; cache.mkdir(exist_ok=True)
Image.fromarray((spec * 255).astype(np.uint8)).resize((900, 400)).save(cache / 'carrier-spectrogram.png')
print('preview: tools/.cache/carrier-spectrogram.png')
