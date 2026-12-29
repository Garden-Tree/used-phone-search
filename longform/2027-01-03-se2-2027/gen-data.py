"""data.json と img/ を作る。使い方: python longform/2027-01-03-se2-2027/gen-data.py（リポジトリの根から）"""
import json
from PIL import Image, ImageOps
D='longform/2027-01-03-se2-2027';A='longform/assets/commons/';SW='longform/2026-12-26-se-switch/img/'
def img(src,out,box=None,mx=900):
    im=ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
se3f=img(A+'iphone-se3-front-red-toad40.jpg','se3-front.jpg',(0.08,0.02,0.92,0.82))
se3b=img(A+'iphone-se3-back-starlight-meidoriyo.jpg','se3-back.jpg',(0.1,0.17,0.9,0.86))
mini=img(SW+'13mini-front.jpg','13mini-front.jpg')
se2b=img(SW+'se2-back.jpg','se2-back.jpg')
n17e=img(A+'iphone17e-back-chinofutaba.jpg','17e-back.jpg')
C_17E='iPhone 17e — 茅野ふたば / CC BY-SA 4.0 / Wikimedia Commons'
C_SE3F='iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0 / Wikimedia Commons'
C_SE3B='iPhone SE 3 Starlight back — メイド理世 / CC BY-SA 4.0 / Wikimedia Commons'
C_MINI='iPhone 13 mini display — 茅野ふたば / CC BY-SA 4.0 / Wikimedia Commons'
C_SE2='iPhone SE (第2世代) と iPhone 8 の比較 — A13Bionic / CC BY-SA 4.0 / Wikimedia Commons'
# 数字（data-query.log 2026-12-29 16:22 JST）。公開の前日に取り直してここを直す
SELL,BROKEN,BATT=7000,2100,12000
SE2,SE3,MINI=19980,31009,48800
yen=lambda v:f'{v:,}円'
def co(text,accent,cue,color='cyan',dur=5.5):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,7,11)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('昔のスマホじゃないのだ！','昔のスマホ？',dict(type='problems',heading='お正月、SE2を出したら…',who='SE2・8年目',img='longform/assets/irasutoya/old-smartphone.png',items=[
 dict(text='昔のスマホと言われた',cue='親戚の小学生に'),dict(text='ボタンに人が集まる',cue='ホームボタンを押したら'),dict(text='夕方に電池がへとへと',cue='夕方になると')],
 callouts=[co('8年目でも まだ動く','まだ動く','でも、まだちゃんと動く','cyan',4.0)],
 fx=[dict(cue='昔のスマホじゃないのだ！！！',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.6,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='珍しい生き物を見る目',after=True,off=0.05,se='sad')]))
B=[dict(label='今年替える',answer='そのまま'),dict(label='あと2年使う',answer='電池交換'),dict(label='もっと長く',answer='SE3')]
add('答え：いつまで使うかで決まる','いつまで使う？',dict(type='flow',heading='iPhone SE2、2027年も使う？',q='いつまで使う？',keepAll=True,branches=[
 dict(B[0],sub='電池代をかけない',cue='今年のうちに買い替えるなら',say='電池はそのまま'),dict(B[1],sub=yen(BATT),cue='あと2年使うなら',say='あと2年使うなら'),dict(B[2],sub='新しいiOSで使う',cue='それなら、中古のSE第3世代',say='SE第3世代')],
 callouts=[co('SE2は iOS 27 に対応','iOS 27','今のiOS 27にも'),co('電池交換 いちばん安い人・高い人','安い人・高い人','電池交換がいちばん安い人と','gold'),co('今日の値段 概要欄のサイトで毎日更新','毎日更新','今日の値段は、概要欄')]))
add('今のSE2、いくらの価値がある？','SE2の今の価値',dict(type='bars',heading='iPhone SE2・64GBの今の値段',unit='円',focus=True,rows=[
 dict(label='中古で買う',median=SE2,say='中古で買う',cue='中古で買うと、64GB'),dict(label='売る',sub='傷が少ない',median=SELL,say='売るとき',cue='でも、売るときは'),dict(label='割れて売る',sub='本体割れ',median=BROKEN,say='約2,100円',cue='約2,100円。'),dict(label='電池交換',sub='Apple',median=BATT,say='電池交換は、Apple',cue='電池交換は、Appleで',pick=True,pickLabel='売値より高い')],
 callouts=[co(f'割れると −{SELL-BROKEN:,}円',f'−{SELL-BROKEN:,}円','約5,000円も、消える','red'),co('2027年の節目 3月・6月・9月','3月・6月・9月','そこで見てほしい','gold')]))
add('節目①：3月、お店から消えて5年','①3月 修理',dict(type='flow',heading='節目① 3月ごろ Appleの修理',q='お店から消えて？',keepAll=True,branches=[
 dict(label='5年まで',answer='受けられる',sub='2027年3月ごろまで',cue='Appleの修理は、お店に',say='最低5年'),dict(label='5〜7年',answer='部品しだい',sub='2029年3月ごろまで',cue='5年を過ぎると、部品',say='5年を過ぎると'),dict(label='7年から',answer='受けられない',sub='2029年3月ごろから',cue='7年を過ぎると、Apple',say='7年を過ぎると')],
 callouts=[co('SE2の販売終了 2022年3月','2022年3月','SE2がAppleのお店から消えて','gold',5.0),co('XR 5年を過ぎても12月の一覧になし','一覧になし','XRは5年を過ぎた'),co('電池交換は3月までが安心','3月まで','Appleで電池を替えると決めている','gold')]))
add('3月、新しいiPhoneが出る？','3月の新型？',dict(type='photo',heading='iPhone 18・18e 3月に出る？',src=n17e,credit=C_17E,points=[
 dict(text='18・18e 2〜3月の報道',cue='iPhone 18と、18e'),dict(text='Apple 未発表',cue='まだ何も発表していない'),dict(text='17e 3月2日に発表',sub='2026年・写真の機種',cue='去年は17eが'),dict(text='電池 まだ替えない',sub='新品も考える人',cue='そのかわり、電池はまだ')],
 callouts=[co('急がないなら 発表を見てから','発表を見てから','新品も考えているなら','gold',4.0),co('新型を買わない人は 気にしなくてOK','気にしなくてOK','新型を買うつもりがない')]))
add('節目②：6月、次のiOSの発表','②6月 次のiOS',dict(type='table',heading='節目② 6月 次のiOSの発表',columns=['SE2と次のiOS','今わかること'],large=True,focus=True,emphasis=[1],rows=[
 dict(cells=['対応機種の発表','6月ごろ'],cue='6月。いつもの年なら'),dict(cells=['SE2が外れる話','まだ噂'],cue='その話、今はまだ噂'),dict(cells=['SE2のチップ','秋で8年'],cue='SE2のチップは2019年'),dict(cells=['XRのチップ','7年で対象外'],cue='ちなみにXRのチップ')],
 callouts=[co('外れても不思議じゃない でも未定','未定','だから、外れても不思議','red'),co('困っていないなら 6月の発表のあとで','6月の発表のあと','6月の発表を見てから','gold')]))
add('節目③：9月、外れたらすぐ使えない？','③9月 外れたら',dict(type='until',heading='安全の更新はいつまで？ XRからの見込み',start=2018,end=2031,today=2027.0,rows=[
 dict(label='XR',chip='対象外',chipCue='XRは2025年の秋に外れた',**{'from':2018.8},to=2027.1,text='2026年12月も更新',cue='XRは2025年の秋に外れた'),dict(label='SE2',**{'from':2020.3},to=2028.95,text='2028年末ごろ',cue='SE2も同じなら',pick=True)],
 callouts=[co('次のiOSの配信 いつもは9月','9月','いつもなら、次のiOS','gold',5.0),co('電話・写真 そのまま使える','そのまま','ならないよ。電話も'),co('安全の更新 止まる？','止まる？','安全のための更新が止まったら','red',4.5),co('SE2 あと2年の見込み','あと2年','それで、「あと2年」','gold',4.5),co('銀行アプリ 12月から iOS 18以上に','iOS 18以上','去年の12月から、iOS 18','red'),co('SE2は iOS 27 今は大丈夫','今は大丈夫','iOS 27にできるから','cyan'),co('銀行ごとの日付 右上の i マークから','右上の i マーク','銀行ごとの日付は、別の動画','gold')]))
add('種明かし：同じ電池交換が、1.7万円にも6,000円にもなる','電池交換の種明かし',dict(type='bars',heading='電池交換 1年あたりのお金',unit='円',focus=True,rows=[
 dict(label='払うお金',sub='Apple',median=BATT,say='電池交換は1万2,000円',cue='電池交換は1万2,000円'),dict(label='9月に手放す',sub='約8か月',median=17000,say='約1万7,000円',cue='約1万7,000円。'),dict(label='2年使う',median=6000,say='6,000円',cue='半分だから、6,000円',pick=True,pickLabel='約3分の1')],
 callouts=[co('12,000円 ÷ 使う年数','÷ 使う年数','使う年数で割ってみる'),co('9月に買い替え 使うのは約8か月','約8か月','まず、9月に買い替える人','red'),co('今年替えるなら 電池はそのまま','電池はそのまま','だから、今年買い替えるなら','gold'),co('秋まで待てない 今、本体を替える','今、本体','秋まで待てないくらい')]))
add('SE3に替えると、1年あたり約8,900円','SE3に替えると',dict(type='photo',heading='中古のSE3 64GB',src=se3f,credit=C_SE3F,points=[
 dict(text=f'相場 {yen(SE3)}',sub='64GB',cue='今と同じ使い心地'),dict(text=f'足すお金 {yen(SE3-SELL)}',sub='SE2を売って',cue='約2万4,000円。'),dict(text='1年 約8,900円',sub='2029年秋ごろまで',cue='1年あたりにすると、約8,900円'),dict(text='大きさ 同じ',sub='動画 13→15時間',cue='ホームボタンも大きさも同じ'),dict(text='電池85%以上 約6割',sub='中古の在庫',cue='気をつけたいのは')],
 images=[dict(src=se3b,credit=C_SE3B,cue='ホームボタンも大きさも同じ')],
 callouts=[co('電池交換との差 1.4万円→1.2万円','1.2万円','12月のはじめより','gold'),co('電池も替えると 1年 約1.3万円','約1.3万円','途中で電池も替えると','red')]))
add('13 miniと、SE2の買い直しはどう？','13 miniと買い直し',dict(type='photo',heading='中古の13 mini・別のSE2',src=mini,credit=C_MINI,points=[
 dict(text='13 mini 5.4インチ',sub='SE2より小さい',cue='それなら13 mini'),dict(text='重さ 140g',sub='SE2は148g',cue='ホームボタンをなくして'),dict(text=f'足すお金 {yen(MINI-SELL)}',sub='1年 約1.5万円',cue='SE2を売って、足すのは'),dict(text=f'別のSE2 {yen(SE2-SELL)}',sub=f'電池交換 {yen(BATT)}',cue='いいところに気づいた')],
 images=[dict(src=se2b,credit=C_SE2,cue='電池のいい別のSE2')],
 callouts=[co('広い画面にお金を出したい人向け','広い画面','画面の広さにお金を','cyan',4.5),co('SE2 電池85%以上 10台に4台未満','4台未満','85%以上ある在庫は、10台','red'),co('今のSE2に新しい電池 データ移行なし','データ移行なし','データを移す手間')]))
add('お正月のうちにやること3つ','今日やること3つ',dict(type='checklist',heading='お正月のうちにやること',items=[
 dict(text='電池の最大容量を見る',sub='設定 → バッテリー',cue='まず、設定のバッテリー',checkCue='ぼくの使いすぎ'),dict(text='今の買取額を見る',sub='概要欄のサイト・毎週更新',cue='2つ目は、いま売れる',checkCue='3つ目は？'),dict(text='いつまで使うか決める',sub='今年・あと2年・もっと長く',cue='いつまで使うかを決める',checkCue='それが決まれば')],
 callouts=[co('ずんだもんのSE2 76%','76%','ぼくのは、76%','red')]))
add('まとめ：ぼくはこれにするのだ','まとめ',dict(type='flow',heading='iPhone SE2、2027年も使う？',q='いつまで使う？',keepAll=True,branches=[
 dict(B[0],sub='電池代をかけない'),dict(B[1],sub='1年 6,000円'),dict(B[2],sub='1年 約8,900円',pick=True)],
 stamp=dict(text='これに／決めた',cue='だから、SE第3世代にするのだ',x=0.862,y=0.33,size=174),
 callouts=[co('SE3 2029年秋ごろまでの見込み','2029年秋ごろ','2029年の秋ごろまで使えて'),co('買うなら 電池85%以上','85%以上','買うときは、電池が','gold'),co('SE2とSE3 見た目はほとんど同じ','ほとんど同じ','でも、見た目はほとんど','cyan',4.5),co('電池交換は3月までに','3月まで','あと2年使う人は、3月'),co('いつまで使う？ 電池は何%？ コメントで','コメントで','みんなは今のiPhone','gold',6.0)]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='h_eXaBFQM7o',title='iPhone SEから替えると何が変わる？'),dict(id='busFbNDAlPM',title='iPhone 8・X、銀行アプリが使えなくなる？')]))
json.dump(dict(date='2026-12-29',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2026-12-29 16:22 JST・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhone SE2','2027年も使う？'],badge=[dict(text='電池交換'),dict(text='1.2万円',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
# 章の題と cue が台本と合うか
s=open(f'{D}/script.md',encoding='utf8').read().split('## 概要欄')[0];import re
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
