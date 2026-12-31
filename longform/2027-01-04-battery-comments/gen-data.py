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
i14p=img('iphone14pro-screen-purple-igeeksblog.jpg','14pro.jpg',(0.33,0.05,0.67,0.95));C14P='IPhone 14 Pro — iGeeksBlog / CC BY-SA 4.0'+W
se3=img('iphone-se3-front-red-toad40.jpg','se3.jpg',(0.08,0.02,0.92,0.82));CSE='iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0'+W
b13=img('iphone13-tora.jpg','13.jpg');C13='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
p13=img('iphone13pro-sierra-nocase-nutzer.jpg','13pro.jpg');C13P='IPhone 13 Pro Sierrablau — NutzerAusBerlin / CC0'+W
b12=img('iphone12-green-back-chinofutaba.jpg','12.jpg',(0.2,0.12,0.8,0.62));C12='iPhone 12 Green — 茅野ふたば / CC BY-SA 4.0'+W
b12b=img('iphone12-blue-camera-kkpcw.jpg','12b.jpg');C12B='iPhone 12 — KKPCW / CC BY-SA 4.0'+W
r11=img('iphone11-red-ahmadkurdi44.jpg','11.jpg',(0.12,0.12,0.86,0.82));C11='iPhone 11 RED — Ahmadkurdi44 / CC BY-SA 4.0'+W
xs=img('iphonexs-gold-rear-mattes.jpg','xs.jpg');CXS='Apple iPhone XS, rear (gold) — Mattes / CC BY 2.0 de'+W
i8=img('hand-iphone8-silver-tinhte.jpg','8.jpg',(0.15,0,0.85,1));C8='IPhone 8 silver — Tinh tế Photo / CC0'+W
def co(text,accent,cue,color='cyan',dur=5.0):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
def im(src,credit,cue):return dict(src=src,credit=credit,cue=cue)
def ip(text,cue,icon=None,**k):
    d=dict(text=text,cue=cue,**k)
    if icon:d['icon']=icon
    return d
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,7,12)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('iPhoneの健康診断なのだ！',None,dict(type='photo',heading='iPhone 健康診断',src=i14,credit=C14,points=[
 ip('診断する数','iPhoneの健康診断なのだ','stethoscope',badge='28台',tone='blue'),ip('ぼくの14','ぼくの14も','battery-medium',badge='82%'),ip('同じ82%','82%の人が3台','users',badge='3台',tone='blue')],
 callouts=[co('1台だけ 答えが逆','逆','それが、1台だけ','red',5.0)],
 fx=[dict(cue='次の患者さん',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='ぼくじゃないことを',off=0.05,se='sad')]))
add('結果発表：電池交換は2台だけ','診断結果',dict(type='table',heading='28台の診断結果',columns=['診断','台数'],large=True,focus=True,rows=[
 dict(cells=['◯ そのまま','18台'],cue='28台のうち、18台'),dict(cells=['△ 電池交換','2台'],cue='電池を替えたほうが'),dict(cells=['× 次の1台へ','8台'],cue='そう、次の1台へ')],
 callouts=[co('28台 → 3つに分類','3つ','先生、結果を','gold',4.0),co('80%未満 9台','9台','うん、9台いたの','red',5.0),co('9 − 2 ＝ 7 …？','7','あれ？9台から','red',4.0),co('その1台 82%','82%','気づいちゃった','gold',4.5),co('今日の相場 → 概要欄','概要欄','答えは後半でね','cyan')]))
add('最大容量って、何の数字？','%の見方',dict(type='gauges',heading='最大容量 ＝ 新品と比べた数字',unit='%',max=100,items=[
 dict(label='今',value=82,cue='82%って、今日の',say='82%って'),dict(label='新品',value=100,cue='ううん。新品のとき',say='新品のとき'),dict(label='区切り',value=80,cue='いい例えだね',say='区切りになる')],
 callouts=[co('設定 → バッテリー → バッテリーの状態','バッテリーの状態','設定のバッテリーから','gold',5.0),co('79% → 壊れない','壊れない','壊れないよ。朝から','cyan',4.5),co('先に 機種を見る','機種','そこが落とし穴','gold',5.0),co('電池交換 → iOSは 延びない','延びない','古い機種は、電池を','red',6.0)]))
add('90%以上の12台：そのままでOK','90%以上の人',dict(type='gauges',heading='90%以上は 12台',unit='%',max=100,items=[
 dict(label='17e',value=100,cue='17eは、2台とも',say='17eは'),dict(label='17',value=92,cue='すごいよね。17は',say='17は'),dict(label='13',value=98,cue='それがね、13で',say='13で'),dict(label='12 mini',value=100,cue='もっと前の12 mini',say='12 mini')],
 callouts=[co('90%以上 12台','12台','90%以上が、12台','cyan',4.5),co('292回充電 → 100%','292回','それで100%','gold',4.0),co('へり方は 使い方しだい','使い方','ぜんぜん平気','cyan',4.5),co('電池交換 → 100%に戻る','100%','電池を替えると','gold',4.5),co('12台とも そのまま','そのまま','電池も本体も','cyan',4.0)]))
add('80%台の6台：まだ替えない','80%台の人',dict(type='photo',heading='80%台は まだ替えない',src=se3,credit=CSE,points=[
 ip('SE3','そのままでいい人が、6台',badge='89%',tone='green',icon='smartphone',say='SE第3世代'),ip('12 mini','12 miniも89%',badge='89%',tone='green',icon='smartphone'),ip('13・13 mini','この人たちは',badge='85%',tone='green',icon='smartphone'),ip('14・14 Pro','14と14 Proは82%',badge='82%',tone='green',icon='smartphone')],
 images=[im(b13,C13,'この人たちは'),im(i14,C14,'14と14 Proは82%'),im(i14p,C14P,'14 Proは、さらに'),im(i14,C14,'ぼくは夜まで')],
 stamp=dict(text='その／まま',cue='ぼくは夜まで',x=0.26,y=0.6,size=190),
 callouts=[co('80%を切るまで 普通に使う','普通に','80%を切るまで、普通','cyan',4.5),co('14：2029年秋 見込み','2029年秋','でも14は、2029年','gold',5.0),co('14 Pro：2030年秋 見込み','2030年秋','14 Proは、さらに','gold',5.0),co('毎日困る → 先に交換','先に交換','毎日困っているなら','red',4.5)]))
add('電池交換の2台：13 Proと12','電池交換の2台',dict(type='photo',heading='電池交換は この2台',src=p13,credit=C13P,points=[
 ip('13 Pro','1台目は、13 Pro',num=1,badge='75%',icon='battery-low'),ip('電池交換','約1.6万円。中古で','coins',badge='約1.6万円',tone='blue'),ip('12','2台目は、12の',num=2,badge='70%',icon='battery-low'),ip('12の売値','12の売値は','hand-coins',badge='約1.5万円',tone='blue')],
 images=[im(b12,C12,'2台目は、12の'),im(b12b,C12B,'もう替えたい気持ち')],
 callouts=[co('75% → 夕方に電池切れ','夕方','夕方に、充電器','red',4.5),co('低電力モードで ぎりぎり','ぎりぎり','ずっと省エネ','red',3.0),co('13 Pro：2029年秋 見込み','2029年秋','2029年の秋ごろまで','gold',5.0),co('買い直すと 約7万円','約7万円','約1.6万円。中古で','gold',7.5),co('12：2028年秋 見込み','2028年秋','12は、2028年','gold',5.0),co('メインで使う → 電池交換','電池交換','だから、メインで','cyan',5.0),co('売値 ≒ 電池代','≒','12の売値は','red',5.0),co('12の動画 → 右上のカード','右上のカード','そういうこと。12','cyan',4.5)]))
add('80%を切っても、電池を替えない7台','替えない7台',dict(type='photo',heading='電池より 次の1台へ',src=r11,credit=C11,points=[
 ip('11','まず、11の72%',badge='72%',icon='smartphone'),ip('11 Pro','まだ元気に動くのに',badge='68%',icon='smartphone'),ip('XS 2台','XSも2台いて',badge='71・76%',icon='smartphone'),ip('古い3台','8の73%、6sの',badge='67〜77%',icon='smartphone')],
 images=[im(xs,CXS,'XSも2台いて'),im(i8,C8,'8の73%、6sの')],
 callouts=[co('11：2027年秋 見込み','2027年秋','新しいiOSが届くのは','red',5.0),co('11の売値 約1.1万円 ＜ 電池代','＜','しかも11は','red',5.5),co('XS → iOS 27 なし','なし','もっと古い人も','red',3.5),co('音楽用なら そのまま','そのまま','音楽を聴く用なら','cyan',5.0),co('銀行アプリ → 右上のカード','右上のカード','銀行アプリが、使え','red',6.0)]))
add('同じ82%なのに、答えが逆の1台','逆の1台',dict(type='table',heading='同じ82% 答えは？',columns=['機種','電池','診断'],large=True,rows=[
 dict(cells=['14 Pro','82%','◯ そのまま'],cue='まず、14 Proの82%'),dict(cells=['14','82%','◯ そのまま'],cue='14の82%も'),dict(cells=['6s','82%','× 次の1台へ'],cue='2015年に出た、6s')],
 callouts=[co('答えが逆の 1台は？','1台','先生……82%の','red',4.5),co('6s：2015年 発売','2015年','11年前なのだ','cyan',3.5),co('同じ82% → 機種で逆','機種で逆','だから、同じ82%','red',4.0),co('6s：電池交換 0回','0回','しかも、電池を1回','gold',4.5),co('6s → iOS 15 で終わり','終わり','うらやましいくらい','red',6.0),co('機種が先 → %はあと','機種が先','機種が先で、%は','gold',4.5)]))
add('あなたの1台を判定','自分の1台を判定',dict(type='table',heading='あなたの1台は？',columns=['機種','80%以上','80%未満'],large=True,focus=True,rows=[
 dict(cells=['13以上・SE3','◯ そのまま','△ 電池交換'],cue='まず、13以上と'),dict(cells=['12','◯ そのまま','△ 使うなら交換'],cue='12も、80%まで'),dict(cells=['11以下・SE2','× 次の1台へ','× 次の1台へ'],cue='電池が元気でも')],
 callouts=[co('本体は 替えなくてOK','替えなくて','電池だけ交換。本体は','cyan',4.5),co('あと1年以上 使う？','1年以上','11から前の人は？','gold',3.0),co('11以下 → 準備を始める','準備','数字に関係なく','red',3.0),co('急に電源オフ → 点検','点検','急に電源が落ちる','red',4.0),co('ふくらみ → 使わず相談','使わず相談','本体がふくらんで','red',5.0)]))
add('電池交換の値段','電池代',dict(type='table',heading='Appleの電池交換',columns=['機種','料金'],large=True,focus=True,rows=[
 dict(cells=['SE2・SE3','12,000円'],icon='battery-charging',cue='Appleだと、SEの'),dict(cells=['11・12・13','15,600円'],icon='battery-charging',cue='11、12、13は'),dict(cells=['14〜17','17,200円'],icon='battery-charging',cue='14から17は')],
 callouts=[co('16 Pro・17 Pro → 21,000円','21,000円','80%を切るまでに','gold',4.0)]))
add('中古で買い直すと、電池は元気？','中古の電池',dict(type='gauges',heading='中古で 電池85%以上の割合',unit='%',max=100,items=[
 dict(label='12',value=30,cue='3割くらい。そして',say='3割'),dict(label='13',value=21,cue='5台に1台なのだ',say='13は'),dict(label='14',value=57,cue='14は、半分より',say='14は'),dict(label='15',value=63,cue='14は、半分より',say='15だと')],
 callouts=[co('大手18店の在庫','18店','そうとは限らないの','cyan',4.5),co('13 → 電池交換が堅い','電池交換','うん。今の1台が','gold',4.5),co('買うなら 85%以上','85%以上','電池の数字を書いて','gold',5.0),co('電池で絞り込み → 概要欄','概要欄','概要欄のサイトなら','cyan',5.5)]))
add('電池をへらさない3つのコツ','へらさないコツ',dict(type='checklist',heading='電池をへらさないコツ',items=[
 dict(text='熱くしない',icon='thermometer',cue='1つ目は、熱く',checkCue='それは熱くなるね'),dict(text='80%で止める',sub='15以降の設定',icon='battery-medium',cue='15から先の機種なら',checkCue='14は、充電の最適化'),dict(text='しまう前に 半分充電',icon='archive',cue='使わない1台は',checkCue='引き出しの8')],
 callouts=[co('ぼくの14 82%','82%','ぼくの82%、これ以上','gold',4.0),co('充電中は 休ませる','休ませる','それは熱くなるね','cyan',4.5),co('14以前 → 充電の最適化','充電の最適化','14は、充電の最適化','cyan',4.5)]))
add('まとめ：機種が先、%はあと','まとめ',dict(type='flow',heading='何%で替える？',q='今の機種は？',keepAll=True,branches=[
 dict(label='13以上・SE3',mark='◯',answer='80%切ったら交換',pick=True),dict(label='12',mark='△',answer='使うなら交換'),dict(label='11以下・SE2',mark='×',answer='次の1台へ')],
 stamp=dict(text='その／まま',cue='診断の結果、ぼくの',x=0.055,y=0.35,size=155),
 callouts=[co('13以上 → 電池だけ','電池だけ','おめでとう。13以上は','cyan',4.0),co('11以下 → 次の1台','次の1台','11から前は、電池','red',2.5),co('機種が先 → %はあと','機種が先','機種が先で、%はあと','gold',3.5),co('28台 ありがとう','ありがとう','28台を教えて','cyan',4.0),co('42% 機種不明','機種不明','ところで、42%','red',5.0),co('機種と % → コメント','コメント','みんなの機種と','cyan',4.0),co('次は iPhone？ Android？','次は','次は、iPhoneと','gold',5.0)]))
add('次におすすめの動画','次の動画',dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='vgvdCT7HCnY',title='iPhoneの電池交換、全機種いくら？'),dict(id='ARXtjpbIF2E',title='17e・15 Pro・16 どれにする？')]))
json.dump(dict(date='2027-01-01',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2027-01-01・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhoneの電池','何%で替える？'],badge=[dict(text='交換は'),dict(text='2台だけ',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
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
