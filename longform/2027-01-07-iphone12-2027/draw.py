"""img/ の自作の絵を描く（実物の画面ではないイメージ）: full.jpg＝容量がいっぱい、photos.jpg＝写真でいっぱい、apps.jpg＝アプリでいっぱい、icloud.jpg＝写真を預ける"""
from PIL import Image, ImageDraw, ImageFont
import os
D='longform/2027-01-07-iphone12-2027/img';os.makedirs(D,exist_ok=True)
W,H=900,1100
f=lambda n:ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc',n)
def base(bg='#F2F2F7'):
    im=Image.new('RGB',(W,H),bg);return im,ImageDraw.Draw(im)
def full():
    im,d=base('#14161F')
    d.rounded_rectangle((90,300,810,800),56,fill='#F2F2F7')
    d.text((W/2,420),'容量がいっぱい',font=f(76),fill='#111',anchor='mm')
    d.text((W/2,535),'写真を撮れません',font=f(58),fill='#444',anchor='mm')
    d.line((90,640,810,640),fill='#C6C6C8',width=3)
    d.text((W/2,722),'OK',font=f(72),fill='#007AFF',anchor='mm')
    im.save(f'{D}/full.jpg',quality=93)
def storage(name,parts,rows):
    im,d=base()
    d.text((W/2,110),'iPhoneストレージ',font=f(72),fill='#111',anchor='mm')
    d.rounded_rectangle((50,200,850,560),40,fill='#FFF')
    d.text((90,270),'iPhone 12',font=f(54),fill='#111',anchor='lm')
    d.text((810,270),'62 / 64GB',font=f(54),fill='#FF3B30',anchor='rm')
    x=90
    for c,w in parts:d.rectangle((x,340,x+int(720*w),450),fill=c);x+=int(720*w)
    d.rectangle((x,340,810,450),fill='#E5E5EA')
    d.rounded_rectangle((50,620,850,620+150*len(rows)),40,fill='#FFF')
    for i,(c,t,v) in enumerate(rows):
        y=695+150*i
        d.rounded_rectangle((90,y-42,174,y+42),20,fill=c)
        d.text((210,y),t,font=f(60),fill='#111',anchor='lm');d.text((810,y),v,font=f(60),fill='#666',anchor='rm')
    im.save(f'{D}/{name}',quality=93)
def icloud():
    im,d=base('#EAF4FF')
    c='#3B9CFF'
    d.ellipse((250,190,490,430),fill=c);d.ellipse((400,130,700,430),fill=c);d.rounded_rectangle((200,300,760,460),80,fill=c)
    d.text((475,345),'元の写真',font=f(76),fill='#FFF',anchor='mm')
    d.line((450,500,450,660),fill='#1F2937',width=16)
    d.polygon([(410,530),(490,530),(450,478)],fill='#1F2937');d.polygon([(410,630),(490,630),(450,682)],fill='#1F2937')
    d.rounded_rectangle((290,710,610,1060),44,fill='#1F2937');d.rounded_rectangle((312,732,588,1038),28,fill='#FFF')
    d.text((450,850),'軽い',font=f(72),fill='#111',anchor='mm');d.text((450,940),'写真',font=f(72),fill='#111',anchor='mm')
    im.save(f'{D}/icloud.jpg',quality=93)
def amazon():
    im,d=base('#EEF7F1');c='#0F766E'
    d.rounded_rectangle((90,130,810,530),48,fill=c);d.text((450,255),'写真',font=f(84),fill='#FFF',anchor='mm');d.text((450,395),'制限なし',font=f(120),fill='#FFF',anchor='mm')
    d.rounded_rectangle((90,590,810,970),48,fill='#FFF',outline='#1F2937',width=8);d.text((450,705),'動画',font=f(84),fill='#111',anchor='mm');d.text((450,845),'5GBまで',font=f(120),fill='#C81E1E',anchor='mm')
    im.save(f'{D}/amazon.jpg',quality=93)
P,A,S='#FFCC00','#FF3B30','#8E8E93'
full();icloud();amazon()
storage('photos.jpg',[(P,.56),(A,.24),(S,.16)],[(P,'写真','36GB'),(A,'アプリ','16GB'),(S,'その他','10GB')])
storage('apps.jpg',[(A,.60),(P,.20),(S,.16)],[(A,'アプリ','39GB'),(P,'写真','13GB'),(S,'その他','10GB')])
