"""img/cake.jpg（自作の絵・ろうそく8本のケーキ）を描く"""
from PIL import Image, ImageDraw
S=2;W,H=900*S,1100*S
im=Image.new('RGB',(W,H),'#FCE9D4');d=ImageDraw.Draw(im);s=lambda *a:[v*S for v in a]
INK='#4A2B23'
d.ellipse(s(70,880,830,1010),fill='#FFFFFF',outline=INK,width=8*S)
d.rounded_rectangle(s(140,560,760,940),46*S,fill='#F6C9A0',outline=INK,width=8*S)
d.rectangle(s(145,735,755,785),fill='#FFF7EE');d.line(s(145,735,755,735),fill=INK,width=4*S);d.line(s(145,785,755,785),fill=INK,width=4*S)
d.rounded_rectangle(s(120,500,780,640),56*S,fill='#A8D86E',outline=INK,width=8*S)
for i,x in enumerate(range(160,741,97)):
    h=60 if i%2 else 100
    d.rounded_rectangle(s(x-34,590,x+34,640+h),34*S,fill='#A8D86E')
for i in range(8):
    x=190+i*74;c=['#E8505B','#4F6BD8','#F5B700','#2BA59A'][i%4]
    d.rounded_rectangle(s(x-13,350,x+13,520),8*S,fill=c,outline=INK,width=5*S)
    d.line(s(x,350,x,326),fill=INK,width=5*S)
    d.polygon(s(x,250,x+20,300,x+13,330,x-13,330,x-20,300),fill='#FF9D2E',outline=INK)
    d.ellipse(s(x-8,300,x+8,328),fill='#FFE680')
im.resize((900,1100),Image.LANCZOS).save('longform/2027-01-07-iphone11-2027/img/cake.jpg',quality=93)
