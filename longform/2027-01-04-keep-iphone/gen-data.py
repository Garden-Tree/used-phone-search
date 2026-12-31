"""data.json と img/ を作る。使い方: python longform/2027-01-04-keep-iphone/gen-data.py（リポジトリの根から）"""
import json,re
from PIL import Image, ImageOps
D='longform/2027-01-04-keep-iphone';A='longform/assets/commons/';W=' / Wikimedia Commons'
def img(src,out,box=None,mx=950):
    im=ImageOps.exif_transpose(Image.open(A+src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
se3f=img('iphone-se3-front-red-toad40.jpg','se3-front.jpg',(0.08,0.02,0.92,0.82))
se3b=img('iphone-se3-back-starlight-meidoriyo.jpg','se3-back.jpg',(0.1,0.17,0.9,0.86))
f13=img('iphone13-front-meidoriyo.jpg','13-front.jpg',(0,0.1,1,0.84))
b13=img('iphone13-tora.jpg','13-back.jpg')
r11=img('iphone11-red-ahmadkurdi44.jpg','11-red.jpg',(0.12,0.12,0.86,0.82))
xr=img('iphonexr-coral-chinofutaba.jpg','xr-coral.jpg',(0.1,0.02,0.9,0.96))
b17=img('iphone17e-back-chinofutaba.jpg','17e-back.jpg',(0,0.06,1,0.95))
SE3F='iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0'+W
SE3B='iPhone SE 3 Starlight back — メイド理世 / CC BY-SA 4.0'+W
C13F='iPhone 13 — メイド理世 / CC BY-SA 4.0'+W
C13B='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
C11='iPhone 11 RED — Ahmadkurdi44 / CC BY-SA 4.0'+W
CXR='iPhone XR Coral — 茅野ふたば / CC BY-SA 4.0'+W
C17='iPhone 17e — 茅野ふたば / CC BY-SA 4.0'+W
b12=img('iphone12-green-back-chinofutaba.jpg','12-back.jpg',(0.2,0.12,0.8,0.62))
b12b=img('iphone12-blue-camera-kkpcw.jpg','12-blue.jpg')
b15p=img('iphone15pro-back-naturaltitanium-meidoriyo.jpg','15pro-back.jpg',(0.12,0.13,0.88,0.9))
b16=img('iphone16-ultramarine.png','16-back.jpg',(0.08,0.03,0.92,0.98))
b17n=img('iphone17-back-lavender-azuresaturn.jpg','17-back.jpg')
C12='iPhone 12 Green — 茅野ふたば / CC BY-SA 4.0'+W
C15P='Back view of iPhone 15 Pro Natural titanium — メイド理世 / CC BY-SA 4.0'+W
C16='iPhone 16 Ultramarine Rear — Padgriffin / CC BY 4.0'+W
C17N='iPhone 17 (Lavender) — AzureSaturn / CC0'+W
def co(text,accent,cue,color='cyan',dur=5.0):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
def pt(text,cue,sub=None,say=None):
    d=dict(text=text,cue=cue)
    if sub:d['sub']=sub
    if say:d['say']=say
    return d
def im(src,credit,cue):return dict(src=src,credit=credit,cue=cue)
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,6,10)):b['from']=f
def ip(text,cue,icon=None,**k):
    d=dict(text=text,cue=cue,**k)
    if icon:d['icon']=icon
    return d
C12B='iPhone 12 — KKPCW / CC BY-SA 4.0'+W
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('引退式を始めるのだ！',None,dict(type='photo',heading='iPhone 引退式',src=se3f,credit=SE3F,points=[
 ip('家族','家族のiPhone、6台','users',badge='6台',tone='blue'),ip('古そうな順','引退は、見た目が','arrow-down-wide-narrow'),ip('じいじ','1番手は、じいじの',num=1,badge='SE3')],
 images=[im(xr,CXR,'家族のiPhone、6台'),im(b13,C13B,'引退は、見た目が'),im(se3f,SE3F,'1番手は、じいじの')],
 callouts=[co('引退 まだ早い？','まだ早い','待って。その子','red',4.0)],
 fx=[dict(cue='ただいまより、引退式',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='もう、お別れの手紙',off=0.05,se='sad')]))
add('答え：12が境目','答え',dict(type='table',heading='まだ買い替えなくていい？',columns=['あなたのiPhone','答え'],large=True,focus=True,rows=[
 dict(cells=['13以上・SE3','◯ 続投'],cue='まだまだ続投。13以上'),dict(cells=['12','△ 境目'],cue='12が、ちょうど境目'),dict(cells=['11以下・SE2','× 交換'],cue='11と、それより前の')],
 callouts=[co('SE3 ＝ 中身は13','中身は13','うん。SE第3世代も','cyan',4.5),co('新品の17eに ないもの','ないもの','ところが、11で','red'),co('今日の値段 → 概要欄','概要欄','それは後半で','gold')]))
add('新しいiOSは、いつまで届く？','いつまで使える？',dict(type='until',heading='新しいiOS いつまで？（見込み）'.replace('（',' ').replace('）',''),start=2018,end=2031,today=2027.02,rows=[
 dict(label='XR',chip='終了',chipCue='XRには、もう今の',**{'from':2018.8},to=2025.7,text='iOS 27 なし',cue='XRには、もう今の'),dict(label='11',**{'from':2019.7},to=2027.7,text='2027年秋',cue='11は、これまでの'),dict(label='12',**{'from':2020.8},to=2028.7,text='2028年秋',cue='もう1年長くて'),dict(label='13・14・SE3',**{'from':2021.7},to=2029.7,text='2029年秋',cue='2029年の秋ごろ。14と',pick=True)],
 callouts=[co('終わると アプリが使えなくなる','アプリ','古いiOSだと、使えない','red',7.0),co('過去の実績からの 目安','目安','Appleは年数を','cyan',4.5)]))
add('11以下：毎日のここで困る','11以下の答え',dict(type='photo',heading='11以下 ここで困る',src=r11,credit=C11,points=[
 ip('5G','1つ目は、5G','signal',mark='×'),ip('MagSafe','2つ目は、磁石で','magnet',mark='×'),ip('新しいiOS','3つ目は、時間','calendar-clock',badge='秋まで'),ip('XR 夜の写真','夜を明るく撮る','moon',mark='×')],
 images=[im(xr,CXR,'XRは、もっと困る'),im(r11,C11,'だから11から前の')],
 stamp=dict(text='交換／決定',cue='だから11から前の',x=0.31,y=0.6,size=190),
 callouts=[co('電池交換 → iOSは 延びない','延びない','電池は元気になるよ','red',5.0),co('SE2 ＝ 11の仲間','11の仲間','中身が11と同じ','gold',5.0)]))
add('12が境目：困っていたら替えてOK','12の答え',dict(type='photo',heading='12の替えどき',src=b12,credit=C12,points=[
 dict(text='5G',cue='12は5Gも使えるし',chips=['5G','夜の写真','MagSafe']),ip('写真がいっぱい','写真がいっぱいで、運動会','images',num=1),ip('夕方に電池切れ','夕方まで電池が持たない','battery-low',num=2),ip('画面割れ','画面が割れている','phone-crack',num=3)],
 images=[im(b12b,C12B,'写真がいっぱいで、運動会'),im(b12,C12,'3つのうち、何個'),im(b12b,C12B,'お父さん、花束を')],
 callouts=[co('64GB → 替えていい合図','64GB','12には、64GB','red',4.0),co('困ってない → 続投','続投','だから、困っていない','cyan',4.5),co('1つでも毎日 → 交換','交換','1つでも毎日','red',4.5),co('電池だけ交換も OK','電池だけ','電池だけ替えて','gold',5.0)]))
add('13以上：ないもの、本当に困る？','13以上の答え',dict(type='photo',heading='13にないもの 困る？',src=f13,credit=C13F,points=[
 dict(text='地図',cue='13は、地図も動画も',chips=['地図','動画','夜の写真']),ip('USB-C','まず、USB-C','usb',mark='×'),ip('AppleのAI','次は、文章をまとめ','sparkles',mark='×'),ip('なめらか画面','画面のなめらかさは','zap',mark='×')],
 images=[im(b13,C13B,'次は、文章をまとめ'),im(b17n,C17N,'画面のなめらかさは'),im(f13,C13F,'ほらね。13に'),im(se3b,SE3B,'じいじのSE第3世代は？'),im(se3f,SE3F,'じいじは、指で'),im(se3b,SE3B,'じいじ、花束を返して')],
 stamp=dict(text='困ら／ない',cue='なくて困るものは',x=0.31,y=0.6,size=190),
 callouts=[co('あれば うれしい','うれしい','ほらね。13に','gold',4.0),co('14・15・16も 続投','続投','14も15も、16の人も','cyan',4.5),co('SE3 弱点 → 小さい画面・夜の写真','弱点','動きは13と同じ','red',4.5),co('SE3も 続投','続投','それなら続投','cyan',4.0)]))
add('電池が弱っただけなら、本体は替えない','電池だけなら？',dict(type='table',heading='13以上の電池',columns=['最大容量','どうする？'],large=True,focus=True,rows=[
 dict(cells=['80%以上','◯ そのまま'],icon='battery-full',cue='80%以上あって夕方'),dict(cells=['80%未満','△ 電池交換'],icon='battery-low',cue='80%を切ったら'),dict(cells=['急に電源オフ','× すぐ点検'],icon='power-off',cue='それは数字に関係なく')],
 callouts=[co('設定 → バッテリー','バッテリー','買い替える前に','gold',5.5),co('電池交換 約1.6万円','約1.6万円','うん。13なら','cyan',5.0)]))
add('13以上でも、替えていい人','替えていい人',dict(type='photo',heading='13以上でも 替えていい人',src=b13,credit=C13B,points=[
 ip('遠くを撮る','替えていい人もいるよ','telescope',num=1,badge='15 Pro',tone='blue'),ip('画面割れ','画面が割れた人','phone-crack',num=2,badge='買い直し',tone='blue'),ip('昼に電池切れ','3人目は、動画を','battery-low',num=3,badge='17',tone='blue')],
 images=[im(b15p,C15P,'13は、大きくすると'),im(f13,C13F,'画面が割れた人'),im(b17n,C17N,'新しい機種は、長持ち')],
 callouts=[co('望遠 3倍','3倍','13は、大きくすると','gold',5.0),co('修理 ≒ 買い直し','≒','画面が割れた人','red',5.0),co('動画 13：19時間 → 17：30時間','30時間','17は、動画を','gold',5.0)]))
add('替え先は、困りごとで選ぶ','替え先の選び方',dict(type='photo',heading='替え先は 困りごとで選ぶ',src=f13,credit=C13F,points=[
 ip('安く','それなら、中古の13','coins',badge='13'),ip('遠くを撮る','中古の15 Pro。画面も','telescope',badge='15 Pro'),ip('広く・近く','広くも近くも','images',badge='16'),ip('新品で長く','新品の17e。これまで','calendar-check',badge='17e'),ip('画面・電池','それなら17。普通の','zap',badge='17')],
 images=[im(b13,C13B,'それなら、中古の13'),im(b15p,C15P,'中古の15 Pro。画面も'),im(b16,C16,'広くも近くも'),im(b17,C17,'新品の17e。これまで'),im(b17n,C17N,'それなら17。普通の')],
 callouts=[co('新しい順 より 困りごと順','困りごと順','新しい順じゃなくて','cyan',4.5),co('17 ＝ Proなしで なめらか','なめらか','Proじゃないのに','gold',6.0),co('USB-Cだけ → 15','15','15は、ケーブルを','cyan',5.0),co('13：約5万円 〜 17：約16万円','約5万円','中古の13が約5万円','gold',5.0)]))
add('替えると、減るもの・増えるもの','減るもの・増えるもの',dict(type='table',heading='替えると 減るもの・増えるもの',columns=['','13','15 Pro','16','17e','17'],large=True,center=True,rows=[
 dict(cells=['超広角','◯','◯','◯','×','◯'],icon='image-upscale',cue='11にもある、広く'),dict(cells=['物理SIM','◯','◯','◯','×','×'],icon='card-sim',cue='もう1つは、物理SIM'),dict(cells=['動画再生','19時間','23時間','22時間','26時間','30時間'],good=[4,5],icon='battery-full',cue='そんなことないよ。電池'),dict(cells=['容量','128GB〜','128GB〜','128GB〜','256GB〜','256GB〜'],good=[4,5],icon='hard-drive',cue='容量も、17eと17は'),dict(cells=['なめらか画面','×','◯','×','×','◯'],icon='zap',cue='画面のなめらかさは、15')],
 callouts=[co('17eで できないこと？','できないこと','さっきの、17eで','gold',4.0),co('17e カメラ1つ','カメラ1つ','新品なのに、カメラが','red',4.5),co('集合写真 → はみ出す','はみ出す','せまい部屋の集合','red',4.5),co('家族写真 → 16・17','16・17','家族写真が多い','gold',4.5),co('eSIM → 番号そのまま','番号そのまま','携帯の会社でeSIM','cyan',5.0),co('ここから 17eの逆転','逆転','17eって、もしかして','gold',3.5),co('比較の動画 → 右上のカード','右上のカード','17eと15 Proと16の','cyan',5.0)]))
add('今日やること3つ','今日やること',dict(type='checklist',heading='今日やること',items=[
 dict(text='機種を見る',sub='設定 → 一般 → 情報',icon='smartphone',cue='まず、自分の機種',checkCue='ぼくは13なのだ'),dict(text='困りごとを1つ書く',icon='frown',cue='2つ目は、毎日',checkCue='買い替えより、ずっと'),dict(text='売値を見る',sub='概要欄のサイト',icon='hand-coins',cue='替える人は、今の',checkCue='買取の値段は')],
 callouts=[co('充電が遅い → 充電器を交換','充電器','それ、充電器を','cyan',4.5),co('割れる前に','割れる前','花束で、落とさない','red',4.5)]))
add('まとめ：引退式は、3台だけ','まとめ',dict(type='flow',heading='まだ買い替えなくていい？',q='今の1台は？',keepAll=True,branches=[
 dict(label='13以上・SE3',mark='◯',answer='続投',pick=True),dict(label='12',mark='△',answer='困ったら交換'),dict(label='11以下・SE2',mark='×',answer='交換')],
 stamp=dict(text='続投／決定',cue='ぼくの13は、続投に',x=0.055,y=0.35,size=155),
 callouts=[co('みんな続投','みんな続投','おめでとう。13以上と','gold',3.5),co('困ってない → そのまま','そのまま','困っていなければ','cyan',4.0),co('おつかれさま','おつかれさま','長いあいだ、おつかれ','red',4.0),co('何に困ってる？ → コメント','コメント','みんなのiPhoneは','cyan')]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='ARXtjpbIF2E',title='17e・15 Pro・16 どれにする？'),dict(id='iTxhBA56Joo',title='iPhoneの下取り、最大6.3万円差！')]))
json.dump(dict(date='2026-12-31',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2026-12-31・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhone 12が','替えどきの境目'],badge=[dict(text='13以上は'),dict(text='続投',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
# 章の題と cue が台本と合うか
s=open(f'{D}/script.md',encoding='utf8').read().split('## 概要欄')[0]
P=re.split(r'\n## \d+:\d\d ',s)[1:]
def cues(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k in('cue','checkCue','chipCue'):yield v
            else:yield from cues(v)
    elif isinstance(o,list):
        for v in o:yield from cues(v)
assert len(P)==len(ch),(len(P),len(ch))
for p,c in zip(P,ch):
    if p.split('\n')[0]!=c['title']:print('題',p.split('\n')[0],c['title'])
    L=[l for l in p.splitlines() if re.match('(つむぎ|ずんだもん): ',l)]
    for q in cues(c['scene']):
        n=sum(q in l for l in L)
        if n!=1:print('cue',n,c['title'],q)
