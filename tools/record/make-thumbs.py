# 유튜브 바다 썸네일: 녹화 영상의 한 장면 + 큰 제목. python tools/record/make-thumbs.py <녹화 폴더>
# 영상을 새로 찍으면 아래 PICK 의 시각(초)과 자를 곳(왼쪽, 위, 폭: 0~1)을 새로 고를 것
import io, json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REC = sys.argv[1]
OUT = os.path.join(ROOT, 'docs/youtube-channel/thumbnails')
order = json.load(open(os.path.join(REC, 'logs/meet-order-final.json'), encoding='utf-8'))
PICK = {
    'dokdo': ('독도 바다', '🦑', 239.7, (.10, .05, .85)), 'jeju': ('제주 바다', '🐬', 497.1, (.12, .08, .67)),
    'hangang': ('한강 속', '🦦', 23.9, (.06, .04, .72)), 'reef': ('열대 산호초', '🐢', 669.6, (.12, .10, .80)),
    'kerama': ('오키나와 바다', '🐋', 65.5, (.15, .20, .65)), 'antarctica': ('남극 바다', '🐧', 315.8, (.04, .05, .75)),
    'kelp': ('다시마 숲', '🦭', 282.7, (.08, .05, .71)), 'maldives': ('몰디브 바다', '🦈', 771.4, (.10, .15, .68)),
    'nile': ('나일강 속', '🦛', 94.1, (.06, .20, .73)), 'hawaii': ('하와이 바다', '🐋', 369.6, (.03, .08, .80)),
    'amazon': ('아마존강 속', '🩷', 49.2, (.12, .02, .80)), 'redsea': ('홍해 바다', '🐬', 873.8, (.10, .08, .87)),
    'galapagos': ('갈라파고스', '🦈', 367.8, (.10, .10, .68))}
RIVER = {'hangang', 'nile', 'amazon'}
NAVY, YELLOW = (8, 30, 48), (255, 222, 50)
font = lambda n: ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', n)
emoji_font = ImageFont.truetype('C:/Windows/Fonts/seguiemj.ttf', 100)

def text(im, xy, s, size, color, anchor='ls', stroke=11):
    d = ImageDraw.Draw(im)
    d.text(xy, s, font=font(size), fill=color, anchor=anchor, stroke_width=stroke, stroke_fill=NAVY)
    return d.textlength(s, font=font(size))

def shot(sid, t, x, y, w):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', os.path.join(REC, order[sid]['video']), '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True, check=True).stdout
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    W, H = im.size
    return im.crop((int(x * W), int(y * H), int((x + w) * W), int((y + w) * H))).resize((1280, 720), Image.LANCZOS)

for sid, (title, emo, t, (x, y, w)) in PICK.items():
    im = shot(sid, t, x, y, w)
    fade = Image.new('L', (1, 720), 0)
    for i in range(400, 720): fade.putpixel((0, i), int(150 * (i - 400) / 320))
    im.paste(Image.new('RGB', im.size, (6, 22, 36)), (0, 0), fade.resize(im.size))
    n = text(im, (60, 570), title, 124, 'white')
    ImageDraw.Draw(im).text((60 + n + 40, 575), emo, font=emoji_font, embedded_color=True, anchor='ls')
    text(im, (62, 668), f"{'강' if sid in RIVER else '바다'} 친구 {len(order[sid]['meets'])}마리 다 만나요!", 72, YELLOW, stroke=8)
    im.save(os.path.join(OUT, f'ocean-{sid}.jpg'), quality=90)

total = 0
for sid in PICK:
    total += float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(REC, order[sid]['video'])], capture_output=True, text=True).stdout)
m = round(total / 60)
im = Image.new('RGB', (1280, 720), 'white')
# 가운데 제목 상자에 안 가리게: 윗줄은 동물이 위쪽, 아랫줄은 아래쪽에 오게 자름
for i, a in enumerate([('hawaii', 369.6, .03, .25, .75), ('redsea', 873.8, .15, .08, .80), ('amazon', 53.2, .15, .20, .75), ('nile', 94.1, .10, .05, .72)]):
    im.paste(shot(*a).resize((638, 359), Image.LANCZOS), ((i % 2) * 642, (i // 2) * 361))
box = Image.new('RGBA', im.size, (0, 0, 0, 0))
ImageDraw.Draw(box).rounded_rectangle((110, 222, 1170, 498), 40, fill=(8, 36, 66, 225))
im.paste(box, (0, 0), box)
text(im, (640, 345), '바다 여행 13곳', 118, 'white', 'ms')
text(im, (640, 458), f'{m // 60}시간 {m % 60}분 동안 틀어 두기', 72, YELLOW, 'ms', 8)
im.save(os.path.join(OUT, 'ocean-all-13.jpg'), quality=90)
print('썸네일 14장', f'{m // 60}시간 {m % 60}분')
