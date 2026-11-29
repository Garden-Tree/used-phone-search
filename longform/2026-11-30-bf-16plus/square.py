"""コミュニティ投稿の正方形の画像（1080x1080）。16:9 の画面を真ん中に置き、上下に見出しと結論（11/30・表示が正方形に切り抜かれるため）"""
from PIL import Image, ImageDraw, ImageFont
import pathlib
D = pathlib.Path(__file__).parent
FONT = "C:/Windows/Fonts/YuGothB.ttc"
NAVY, WHITE, YELLOW = (27, 29, 74), (255, 255, 255), (255, 214, 0)

def make(src, top, bottom, out):
    S = 1080
    img = Image.new("RGB", (S, S), NAVY)
    shot = Image.open(D / src).convert("RGB").resize((S, round(S * 1080 / 1920)), Image.LANCZOS)
    y0 = (S - shot.height) // 2
    img.paste(shot, (0, y0))
    d = ImageDraw.Draw(img)
    def center(text, y, size, color):
        f = ImageFont.truetype(FONT, size)
        w = d.textlength(text, font=f)
        while w > S - 80:
            size -= 4; f = ImageFont.truetype(FONT, size); w = d.textlength(text, font=f)
        d.text(((S - w) / 2, y), text, font=f, fill=color, stroke_width=max(2, size // 18), stroke_fill=(0, 0, 0))
    center(top, (y0 - 96) // 2, 96, WHITE)
    center(bottom, y0 + shot.height + (S - y0 - shot.height - 96) // 2, 96, YELLOW)
    img.save(D / out)
    print(out)

make("post-16plus.png", "Amazon BF iPhone 16 Plus", "新品が中古より約1.2万円安い", "post-16plus-sq.png")
make("post-17promax.png", "17 Pro Maxは容量で逆転", "2TBだけ中古が約1万円安い", "post-17promax-sq.png")
