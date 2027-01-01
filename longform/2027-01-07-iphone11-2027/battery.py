"""img/battery.jpg（自作の絵・昼の2時に残り12%の画面）を描く"""
from PIL import Image, ImageDraw, ImageFont
W,H=900,1100
im=Image.new('RGB',(W,H),'#14161F');d=ImageDraw.Draw(im)
f=lambda n:ImageFont.truetype('C:/Windows/Fonts/seguisb.ttf',n)
d.text((W/2,230),'14:00',font=f(230),fill='#FFFFFF',anchor='mm')
d.rounded_rectangle((130,450,730,750),60,outline='#FFFFFF',width=16)
d.rounded_rectangle((748,545,784,655),14,fill='#FFFFFF')
d.rounded_rectangle((164,484,164+int(532*.12),716),22,fill='#FF3B30')
d.text((W/2,905),'12%',font=f(210),fill='#FF5A50',anchor='mm')
im.save('longform/2027-01-07-iphone11-2027/img/battery.jpg',quality=93)
