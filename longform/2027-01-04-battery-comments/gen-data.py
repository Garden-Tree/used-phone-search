"""data.json と img/ を作る。使い方: PYTHONUTF8=1 python longform/2027-01-04-battery-comments/gen-data.py（リポジトリの根から）"""
import json,re
from PIL import Image, ImageOps
D='longform/2027-01-04-battery-comments';A='longform/assets/commons/';W=' / Wikimedia Commons'
def img(src,out,box=None,mx=950):
    im=ImageOps.exif_transpose(Image.open(A+src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
i14=img('iphone14-blue-back-hand-kkpcw.jpg','14.jpg');C14='IPhone 14 - 3 — KKPCW / CC BY-SA 4.0'+W
se3b=img('iphone-se3-back-starlight-meidoriyo.jpg','se3-back.jpg',(0.1,0.17,0.9,0.86));CSE3='iPhone SE 3 Starlight back — メイド理世 / CC BY-SA 4.0'+W
se2=img('iphone-se2-back-red-sethwhales.jpg','se2-back.jpg');CSE2='iPhone SE (2020) Product Red — Seth Whales / CC BY-SA 4.0'+W
b17e=img('iphone17e-back-chinofutaba.jpg','17e.jpg',(0,0.06,1,0.95));C17E='iPhone 17e — 茅野ふたば / CC BY-SA 4.0'+W
b13=img('iphone13-tora.jpg','13.jpg');C13='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
p13=img('iphone13pro-sierra-nocase-nutzer.jpg','13pro.jpg');C13P='IPhone 13 Pro Sierrablau — NutzerAusBerlin / CC0'+W
b12=img('iphone12-green-back-chinofutaba.jpg','12.jpg',(0.2,0.12,0.8,0.62));C12='iPhone 12 Green — 茅野ふたば / CC BY-SA 4.0'+W
b12b=img('iphone12-blue-camera-kkpcw.jpg','12b.jpg');C12B='iPhone 12 — KKPCW / CC BY-SA 4.0'+W
r11=img('iphone11-red-ahmadkurdi44.jpg','11.jpg',(0.12,0.12,0.86,0.82));C11='iPhone 11 RED — Ahmadkurdi44 / CC BY-SA 4.0'+W
xr=img('iphonexr-coral-chinofutaba.jpg','xr.jpg',(0.1,0.02,0.9,0.96));CXR='iPhone XR Coral — 茅野ふたば / CC BY-SA 4.0'+W
i8=img('hand-iphone8-silver-tinhte.jpg','8.jpg',(0.15,0,0.85,1));C8='IPhone 8 silver — Tinh tế Photo / CC0'+W
def co(text,accent,cue,color='cyan',dur=5.0):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
def im(src,credit,cue):return dict(src=src,credit=credit,cue=cue)
def ip(text,cue,icon=None,**k):
    d=dict(text=text,cue=cue,**k)
    if icon:d['icon']=icon
    return d
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,6,11)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('iPhoneの健康診断なのだ！',None,dict(type='photo',heading='iPhone 健康診断',src=i14,credit=C14,points=[
 ip('診断','iPhoneの健康診断なのだ','stethoscope',badge='54台',tone='blue'),ip('ぼくの14','ぼくの14は','battery-medium',badge='82%',tone='green'),ip('SEとSE','最初の患者さんは','copy',badge='75%')],
 images=[im(se2,CSE2,'最初の患者さんは'),im(se3b,CSE3,'双子なのだ')],
 callouts=[co('同じSE 同じ75%','同じ75%','双子なのだ','gold',3.0),co('答えは 逆','逆','それが、片方は','red',6.0)],
 fx=[dict(cue='次の患者さん',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png')]))
add('結果発表：そのまま31台・電池交換9台','診断結果',dict(type='table',heading='54台の診断結果',columns=['診断','台数'],large=True,focus=True,rows=[
 dict(cells=['◯ そのまま','31台'],cue='まず、そのままで'),dict(cells=['△ 電池交換','9台'],cue='次に、電池を'),dict(cells=['× 次の1台へ','14台'],cue='電池より次の1台に')],
 callouts=[co('80%未満 → 全員交換？','全員','80%を切った人は、みんな','gold',4.0),co('80%以上でも 次の1台へ 4台','4台','しかも、80%以上','red',6.5),co('分かれ目 → SEの2台','SE','分かれ目は後半','gold',3.5),co('今日の相場 → 概要欄','概要欄','今日の相場は','cyan')]))
add('区切りは80%','80%の意味',dict(type='gauges',heading='最大容量 ＝ 新品と比べた数字',unit='%',max=100,items=[
 dict(label='ぼくの14',value=82,cue='82%って、今日の',say='82%って'),dict(label='新品',value=100,cue='新品のときと比べて',say='新品のとき'),dict(label='区切り',value=80,cue='そんな感じ。区切り',say='区切りになる')],
 callouts=[co('設定 → バッテリー → 状態','バッテリー','設定のバッテリーから','gold',5.0),co('79% → 壊れない','壊れない','壊れないよ。朝から','cyan',5.0)]))
add('そのままでいい31台','◯ そのまま',dict(type='photo',heading='◯ そのまま 31台',src=b17e,credit=C17E,points=[
 ip('17e','17eは、2台とも','battery-full',badge='100%',tone='green'),ip('13','13で98%の人','battery-full',badge='98%',tone='green'),ip('12 mini','もっと前の12 mini','battery-full',badge='100%',tone='green'),ip('80%台','80%台の人は','battery-medium',mark='◯')],
 images=[im(b13,C13,'13で98%の人'),im(b12,C12,'もっと前の12 mini'),im(b13,C13,'まだ大丈夫。ちょうど'),im(i14,C14,'もったいないのだ')],
 stamp=dict(text='その／まま',cue='もったいないのだ',x=0.26,y=0.6,size=190),
 callouts=[co('292回 充電 → 100%','292回','それで100%','gold',3.5),co('電池交換 → 100%に戻る','100%','たぶん、電池を','gold',5.0),co('ちょうど80% ＝ ◯','80%','まだ大丈夫。ちょうど','cyan',4.5),co('早すぎる交換 → もったいない','もったいない','まだ使える電池','red',4.0),co('毎日困る → 先に交換OK','先に交換','うん。ただ、昼に','gold',5.0)]))
add('電池を替える9台','△ 電池交換',dict(type='photo',heading='△ 電池交換 9台',src=p13,credit=C13P,points=[
 ip('13・14・SE3','まず、13の仲間','battery-low',badge='5台'),ip('新しいiOS','もったいないよ。2029年','calendar-check',badge='2029年秋',tone='blue',say='2029年'),ip('12・12 mini','12と12 mini','battery-low',badge='4台'),ip('新しいiOS','この子たちは','calendar-check',badge='2028年秋',tone='blue',say='2028年')],
 images=[im(se3b,CSE3,'夕方に、充電器'),im(p13,C13P,'あと2年半以上'),im(b12,C12,'残りの4台は'),im(b12b,C12B,'この子たちは')],
 callouts=[co('夕方に 電池切れ','電池切れ','夕方に、充電器','red',3.5),co('本体は そのまま','そのまま','電池だけ替えれば','cyan',4.0),co('低電力モード','低電力','ずっと省エネ','red',2.5),co('使い続ける → 電池交換','電池交換','だから、使い続ける','cyan',6.0),co('12の動画 → 右上のカード','右上のカード','12の細かい話','gold',4.0)]))
add('電池より、次の1台へ進む14台','× 次の1台へ',dict(type='photo',heading='× 次の1台へ 14台',src=r11,credit=C11,points=[
 ip('11・11 Pro','まず、11と11 Pro','smartphone',badge='3台'),ip('XR・XS','XRとXSも4台','smartphone',badge='4台'),ip('8・6s・初代SE','8に6s、初代','smartphone',badge='4台'),ip('SE2','よく数えてたね','smartphone',badge='3台')],
 images=[im(xr,CXR,'XRとXSも4台'),im(i8,C8,'8に6s、初代'),im(se2,CSE2,'よく数えてたね')],
 callouts=[co('まだ動く でも…','まだ動く','言い方。まだ動く','cyan',4.0),co('11 → 2027年秋まで 見込み','2027年秋','電池が新しくなっても','red',3.5),co('11の売値 ＜ 電池代','＜','しかも11は','red',6.0),co('iOS 27 なし','なし','もっと古い人も','red',2.0),co('音楽用 → ◯','◯','音楽を聴く用なら','cyan',4.0),co('8以前 → 銀行アプリ ×','銀行アプリ','ただ、iPhone 8から前','red',4.5),co('銀行アプリの動画 → 右上のカード','右上のカード','これも、別の動画','gold',3.0),co('あと3台は だれ？','3台','あれ？あと3台','gold',2.5)]))
add('同じSEの75%、答えは逆','SEの答え合わせ',dict(type='table',heading='同じSE 同じ75%',columns=['','SE2','SE3'],large=True,center=True,rows=[
 dict(cells=['最大容量','75%','75%'],icon='battery-low',cue='先生……最初の双子'),dict(cells=['答え','× 次の1台','△ 電池交換'],icon='stethoscope',cue='片方は、SEの第3世代'),dict(cells=['中身','11と同じ','13と同じ'],good=[2],icon='cpu',cue='中身だよ。第2世代'),dict(cells=['新しいiOS','2027年秋','2029年秋'],good=[2],icon='calendar-check',cue='だから新しいiOSは')],
 callouts=[co('SE2 → 電池は 替えない','替えない','SEの第2世代。こっちは','red',4.0),co('電池代は 同じ 約1.2万円','同じ','電池代も、同じ','gold',4.0),co('2020年 と 2022年','2022年','双子じゃなくて','cyan',3.5),co('2年の差','2年','2年も差が','red',2.0),co('SE2の動画 → 右上のカード','右上のカード','SE第2世代をどう','gold',4.0),co('13 80% ◯ ／ SE2 84% ×','SE2','同じ理由で、80%','red',6.5),co('機種が先 → %はあと','機種が先','機種が先で、%は','gold',5.0)]))
add('あなたの1台を判定','自分の1台は？',dict(type='table',heading='あなたの1台は？',columns=['機種','80%以上','80%未満'],large=True,focus=True,rows=[
 dict(cells=['13以上・SE3','◯ そのまま','△ 電池交換'],cue='13以上とSE第3世代は'),dict(cells=['12','◯ そのまま','△ 使うなら交換'],cue='12も、80%まで'),dict(cells=['11以下・SE2','× 次の1台へ','× 次の1台へ'],cue='電池が元気でも')],
 callouts=[co('あと1年 使う？','1年','11から前の人は？','gold',2.0),co('急に電源オフ → 点検','点検','急に電源が落ちる','red',4.0),co('ふくらみ → 使わず相談','使わず相談','本体がふくらんで','red',5.0)]))
add('電池代と、中古で買い直すとき','電池代',dict(type='table',heading='Appleの電池交換',columns=['機種','料金'],large=True,focus=True,rows=[
 dict(cells=['SE2・SE3','約1.2万円'],icon='battery-charging',cue='Appleだと、SEが',say='SEが'),dict(cells=['11・12・13','約1.6万円'],icon='battery-charging',cue='Appleだと、SEが',say='11、12、13は'),dict(cells=['14〜17','約1.7万円'],icon='battery-charging',cue='14から17は')],
 callouts=[co('16 Pro・17 Pro → 約2.1万円','約2.1万円','本体ごと買い直す','gold',2.5),co('中古の13 約5万円 → 電池 約1.6万円','約1.6万円','中古の13が約5万円','cyan',5.0),co('中古の13 85%以上 → 5台に1台','5台に1台','そうとは限らない','red',6.0),co('買うなら 85%以上','85%以上','次の1台を探す人','gold',4.5),co('電池で絞り込み → 概要欄','概要欄','概要欄のサイトなら','cyan',5.5)]))
add('電池をへらさない3つのコツ','へらさないコツ',dict(type='checklist',heading='電池をへらさないコツ',items=[
 dict(text='熱くしない',icon='thermometer',cue='コツは3つ',checkCue='それは熱くなるね'),dict(text='80%で止める',sub='15以降の設定',icon='battery-medium',cue='15から先の機種なら',checkCue='14は、充電の最適化'),dict(text='半分でしまう',icon='archive',cue='3つ目。使わない',checkCue='引き出しのiPhone')],
 callouts=[co('ぼくの14 82%','82%','ぼくの82%、これ以上','gold',3.0),co('充電中は 休ませる','休ませる','それは熱くなるね','cyan',4.5),co('14以前 → 充電の最適化','充電の最適化','14は、充電の最適化','cyan',4.5)]))
add('まとめ：機種が先、%はあと','まとめ',dict(type='flow',heading='何%で替える？',q='今の機種は？',keepAll=True,branches=[
 dict(label='13以上・SE3',mark='◯',answer='80%切ったら交換',pick=True),dict(label='12',mark='△',answer='使うなら交換'),dict(label='11以下・SE2',mark='×',answer='次の1台へ')],
 stamp=dict(text='その／まま',cue='決定なのだ',x=0.042,y=0.37,size=205),
 callouts=[co('替えるのは 電池だけ','電池だけ','おめでとう。13以上は','cyan',4.0),co('機種が先 → %はあと','機種が先','機種が先で、%はあと','gold',3.0),co('54台 ありがとう','ありがとう','教えてくれた','cyan',4.0),co('42% → 機種不明','機種不明','ところで、42%','red',5.0),co('機種と % → コメント','コメント','みんなの機種と','cyan',5.0)]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='vgvdCT7HCnY',title='iPhoneの電池交換、全機種いくら？'),dict(id='ARXtjpbIF2E',title='17e・15 Pro・16 どれにする？')]))
json.dump(dict(date='2027-01-01',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2027-01-01・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhoneの電池','何%で替える？'],badge=[dict(text='同じ75%で'),dict(text='答えが逆',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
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
