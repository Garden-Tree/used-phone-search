"""data.json と img/ を作る。使い方: python longform/2027-01-07-iphone11-2027/gen-data.py（リポジトリの根から）。img/cake.jpg は cake.py で描いた自作の絵"""
import json,re
from PIL import Image, ImageOps
D='longform/2027-01-07-iphone11-2027';A='longform/assets/commons/'
def img(src,out,box=None,mx=950):
    im=ImageOps.exif_transpose(Image.open(A+src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
r11=img('iphone11-red-ahmadkurdi44.jpg','11-red.jpg',(0.12,0.12,0.86,0.82))
p11=img('iphone11-purple-rberchie.jpg','11-purple.jpg',(0.06,0.22,1,0.92))
f13=img('iphone13-front-meidoriyo.jpg','13-front.jpg',(0,0.1,1,0.84))
b13=img('iphone13-tora.jpg','13-back.jpg')
b15=img('iphone15pro-back-naturaltitanium-meidoriyo.jpg','15pro-back.jpg',(0.12,0.13,0.88,0.9))
f15=img('iphone15pro-front-dynamicisland-sploopydoppy.jpg','15pro-front.jpg')
b17=img('iphone17e-back-chinofutaba.jpg','17e-back.jpg',(0,0.06,1,0.95))
f17=img('iphone17e-pink-kyu3a.jpg','17e-front.jpg',(0.05,0.05,1,0.95))
cake=f'{D}/img/cake.jpg'
W=' / Wikimedia Commons'
C11R='iPhone 11 RED — Ahmadkurdi44 / CC BY-SA 4.0'+W
C11P='iPhone 11 — Rberchie / CC BY-SA 4.0'+W
C13F='iPhone 13 — メイド理世 / CC BY-SA 4.0'+W
C13B='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
C15B='Back view of iPhone 15 Pro Natural titanium — メイド理世 / CC BY-SA 4.0'+W
C15F='iPhone Dynamic Island — SploopyDoppy / CC0'+W
C17='iPhone 17e — 茅野ふたば / CC BY-SA 4.0'+W
C17F='iPhone 17e Soft Pink Model — Kyu3a / CC BY-SA 4.0'+W
# 数字（data-query.log 2026-12-30 22:02 JST）。公開の前日に取り直してここを直す
SELL,BROKEN,BATT,SCREEN=11550,2000,15600,30800
U11,U13,U15P,N17E=30980,54980,108180,124800
A13,A15P,A17E=U13-SELL,U15P-SELL,N17E-SELL
Y13,Y15P,Y17E,Y13B=16100,20600,16900,20300
yen=lambda v:f'{v:,}円'
def co(text,accent,cue,color='cyan',dur=5.5):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,7,12)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('お誕生日なのだ！',None,dict(type='photo',heading='今年8歳のiPhone 11',src=r11,credit=C11R,points=[
 dict(text='iPhone 11 8歳',cue='ぼくのiPhone 11なのだ'),dict(text='あと8年使う',sub='ずんだもんの予定',cue='この調子で'),dict(text='秋に 節目が2つ',cue='待って。その誕生日')],
 images=[dict(src=r11,credit=C11R,cue='ぼくのiPhone 11なのだ'),dict(src=cake,credit='イラスト：自作',cue='ケーキを買ってきた'),dict(src=p11,credit=C11P,cue='待って。その誕生日')],
 callouts=[co('iPhone 11 2019年9月に発売','2019年9月','11の発売って','cyan',4.0)],
 fx=[dict(cue='お誕生日おめでとう',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='もう8本立てちゃった',off=0.05,se='sad')]))
B=[dict(label='秋まで',answer='今のまま'),dict(label='2年ちょっと',answer='13'),dict(label='画面とカメラ',answer='15 Pro'),dict(label='6年以上',answer='17e')]
add('答え：あと何年使いたいかで選ぶ','答え',dict(type='flow',heading='iPhone 11、2027年も使う？',q='あと何年 使いたい？',keepAll=True,branches=[
 dict(B[0],sub='電池もそのまま',cue='秋までに替えるつもり',say='今のまま'),dict(B[1],sub='中古・いちばん安い',cue='あと何年使いたいかで',say='中古の13'),dict(B[2],sub='中古・Proの機能',cue='画面やカメラも良く',say='15 Pro'),dict(B[3],sub='新品・256GB',cue='6年以上使うなら',say='新品の17e')],
 callouts=[co('iPhone 11 iOS 27に対応','iOS 27','今は大丈夫。iOS 27'),co('17e 1年あたりは 13とほぼ同じ','13とほぼ同じ','ところが1年あたり','red'),co('今日の値段 概要欄のサイトで毎日更新','毎日更新','計算は後半で','gold')]))
add('今の11、いくらの価値がある？','11の今の価値',dict(type='bars',heading='iPhone 11・64GBの今の値段',unit='円',focus=True,rows=[
 dict(label='中古で買う',sub='真ん中の値段',median=U11,say='約3.1万円',cue='中古で買うと、64GB'),dict(label='売る',sub='傷が少ない',median=SELL,say='約1.2万円',cue='売るときは約1.2万円'),dict(label='割れて売る',sub='本体割れ',median=BROKEN,say='約2,000円',cue='約2,000円。')],
 callouts=[co('大手18店の 真ん中の値段','真ん中の値段','中古で買うと、64GB','cyan',5.0),co(f'割れると −{SELL-BROKEN:,}円',f'−{SELL-BROKEN:,}円','ケーキ1個で','red',5.0)]))
add('今年の秋、節目が2つ重なる','秋の節目2つ',dict(type='until',heading='iPhone 11の節目 過去実績からの見込み',start=2019,end=2029,today=2027.02,rows=[
 dict(label='新しいiOS',**{'from':2019.7},to=2027.7,text='2027年の秋ごろ',cue='1つ目は、新しいiOS'),dict(label='Appleの修理',**{'from':2019.7},to=2027.7,text='2027年9月ごろ',cue='2つ目は、Appleの修理',pick=True)],
 callouts=[co('次のiOS Appleは未発表','未発表','まだ分からないよ','cyan',4.5),co('XS・XR 7年で対象外','7年で対象外','ただ、1つ前の','red',4.5),co('販売終了から 最低5年は修理','最低5年','お店に出すのをやめて','cyan',4.5),co('2022年9月＋5年＝2027年9月','2027年9月','足し算すると','gold',5.0),co('9月から先 部品があれば修理','部品があれば','そこから先は','red',4.5),co('電話・写真 そのまま使える','そのまま使える','それはないよ','cyan',4.0),co('銀行アプリ iOS 27なら今は大丈夫','今は大丈夫','銀行のアプリも','cyan',5.0),co('秋までに ゆっくり決める','ゆっくり決める','じゃあ、秋までに','gold',4.0)]))
add('電池交換していい人、待ったほうがいい人','電池は替える？',dict(type='table',heading='11の電池 替える？',columns=['あなたの11','答え'],large=True,focus=True,emphasis=[1],rows=[
 dict(cells=['秋までに買い替える','電池はそのまま'],cue='秋までに買い替えるなら'),dict(cells=['来年も11を使う','電池交換'],cue='電話と連絡くらいで'),dict(cells=['画面が割れた','買い替え'],cue='画面の修理は')],
 callouts=[co(f'電池交換 Apple {yen(BATT)}',yen(BATT),'Appleの電池交換は','gold',4.5),co(f'11の売値 {yen(SELL)}',yen(SELL),'さっきの売る値段','red',4.5),co('電池代を 次の1台へ','次の1台へ','そのお金を','cyan',4.5),co('電池交換は 9月より前に','9月より前','それなら、修理の節目','gold',5.0),co(f'画面の修理 Apple {yen(SCREEN)}',yen(SCREEN),'それなら、次の1台に','red',4.0)]))
add('替え先は3台。14と15がいない理由','替え先の3台',dict(type='bars',heading='11を売って 足すお金',unit='円',preview=True,focus=True,rows=[
 dict(label='13',sub='中古 128GB',median=A13,say='約4.3万円',cue='11を売って足すお金は'),dict(label='15 Pro',sub='中古 128GB',median=A15P,say='約9.7万円',cue='約9.7万円。新品'),dict(label='17e',sub='新品 256GB',median=A17E,say='約11.3万円',cue='約9.7万円。新品')],
 callouts=[co('比べるのは 13・15 Pro・17e','13・15 Pro・17e','今日比べるのは','cyan',4.5),co('14 チップは13と同じで 約1万円高い','約1万円高い','14は、チップが','red',5.0),co('15＋約1.8万円＝15 Pro','15 Pro','15は、あと約1.8','gold',5.0),co('17e 新品と中古の差 4,020円','4,020円','中古でも、数千円','gold',5.0),co('13・15 Pro 電池85%以上でそろえた値段','電池85%以上','13と15 Proは、電池','cyan',5.0)]))
add('11から替えて変わるもの、表で見る','変わるもの',dict(type='table',heading='11から替えて 変わるもの',columns=['','13','15 Pro','17e'],large=True,focus=True,emphasis=[],rows=[
 dict(cells=['有機ELの画面・5G','○','○','○'],cue='上から見ていこう'),dict(cells=['USB-C・AI','×','○','○'],cue='次は、USB-CとAI'),dict(cells=['なめらかな画面','×','○','×'],cue='指についてくる'),dict(cells=['保存できる量','128GB','128GB','256GB'],cue='保存できる量は'),dict(cells=['動画の時間','19時間','23時間','26時間'],cue='動画を見られる時間も'),dict(cells=['広い写真','○','○','×'],cue='でも、最後の広い写真')],
 callouts=[co('iPhone 11 4Gまで・液晶の画面','4Gまで・液晶','11は4Gまで','red',5.0),co('長いメールを 短くまとめる','短くまとめる','長いメールを','gold',4.5),co('11の64GBの 4倍','4倍','写真を消さなくて','cyan',3.5),co('11の動画 17時間','17時間','公式だと17時間','cyan',4.5)]))
add('あと何年使える？17eは2033年の見込み','あと何年使える？',dict(type='until',heading='新しいiOSはいつまで？ 過去実績からの見込み',textAfter=True,start=2021,end=2034,today=2027.02,rows=[
 dict(label='13',**{'from':2021.7},to=2029.7,text='2029年秋',cue='これまでのiPhoneだと'),dict(label='15 Pro',**{'from':2023.7},to=2031.7,text='2031年秋',cue='15 Proは、2031年'),dict(label='17e',**{'from':2026.2},to=2033.7,text='2033年秋',cue='2033年。',pick=True)],
 callouts=[co('11が 14歳になる年','14歳','ぼくの11が、14歳','gold',4.0)]))
add('種明かし：いちばん高い17eが、13とほぼ同じ','種明かし',dict(type='bars',heading='1年あたりのお金 過去実績からの見込み',unit='円',preview=True,focus=True,rows=[
 dict(label='中古の13',sub='2029年秋まで',median=Y13,say='約1.6万円',cue='まず13は、1年あたり'),dict(label='中古の15 Pro',sub='2031年秋まで',median=Y15P,say='約2.1万円',cue='真ん中の15 Proは'),dict(label='新品の17e',sub='2033年秋まで',median=Y17E,say='約1.7万円',cue='約1.7万円。')],
 callouts=[co('足すお金 ÷ 使える年数','÷ 使える年数','足すお金を、使える','cyan',5.0),co(f'電池交換 1回 {yen(BATT)}',yen(BATT),'電池交換1回分と','gold',4.0),co(f'13との差 1年 {Y17E-Y13:,}円',f'{Y17E-Y13:,}円','高いけど、長く','gold',5.0),co('1年早く終わると 17e 約2万円','約2万円','もし1年早く','cyan',4.5),co('1年早く終わると 13 約2.6万円','約2.6万円','13は約2.6万円','red',5.0),co('選ぶ基準 あと何年使うか','あと何年使うか','ろうそくを消す前に','gold',4.0)]))
add('15 Proは、だれのための1台？','15 Proが合う人',dict(type='photo',heading='iPhone 15 Pro 中古 約10.8万円',src=b15,credit=C15B,points=[
 dict(text='なめらかな画面',sub='文字が追いやすい',cue='なめらかな画面は、スク'),dict(text='3倍ズーム',sub='運動会・発表会',cue='3倍ズームもついてる'),dict(text='花や小物に寄る',cue='花や小物にも'),dict(text='電池85%以上 約半分',sub='中古の在庫',cue='気になるのは電池'),dict(text='SIMカード 使える',cue='SIMカードは、今のを')],
 images=[dict(src=f15,credit=C15F,cue='なめらかな画面は、スク'),dict(src=b15,credit=C15B,cue='3倍ズームもついてる'),dict(src=f15,credit=C15F,cue='SIMカードは、今のを')],
 callouts=[co('画面とカメラに お金を出したい人','画面とカメラ','画面とカメラに、お金','gold',4.0)]))
add('17eにすると、減るもの2つ','17eで減るもの',dict(type='photo',heading='11から17eで 減るもの',src=b17,credit=C17,points=[
 dict(text='11 レンズ2つ',cue='1つ目は、広い写真'),dict(text='17e レンズ1つ',sub='広く撮るレンズなし',cue='17eは、1つだけ'),dict(text='集合写真 13か15 Pro',cue='そういう写真を'),dict(text='SIMカード 入らない',sub='eSIMだけ',cue='SIMカード。17eには'),dict(text='電話番号 そのまま',sub='携帯の会社で手続き',cue='番号はそのまま')],
 images=[dict(src=p11,credit=C11P,cue='1つ目は、広い写真'),dict(src=b17,credit=C17,cue='17eは、1つだけ'),dict(src=b13,credit=C13B,cue='そういう写真を'),dict(src=f17,credit=C17F,cue='SIMカード。17eには')],
 callouts=[co('17e 減るものが2つ','2つ','待って。17eに','red',4.0),co('買う前に eSIMの対応を確認','eSIMの対応','買う前に、自分の','gold',4.5)]))
add('13は、値段より先に電池を見る','13の選び方',dict(type='photo',heading='iPhone 13 中古 約5.5万円',src=f13,credit=C13F,points=[
 dict(text='使い方 ほぼ同じ',cue='うん。使い方は'),dict(text='ケーブル そのまま',cue='充電ケーブルも'),dict(text='電池85%以上',sub='10台に2台',cue='85%以上の13は'),dict(text='電池交換も足すと',sub='1年 約2万円',cue='電池交換も足すと')],
 images=[dict(src=b13,credit=C13B,cue='気をつけたいのは')],
 callouts=[co('17eは 1年 約1.7万円','約1.7万円','17eより、高く','red',3.5),co('値段より先に 電池の数字','電池の数字','だから13は','gold',4.5),co('電池85%以上だけ サイトで探せる','サイトで探せる','85%以上だけを','cyan',5.0)]))
add('今月やること3つ','今月やること3つ',dict(type='checklist',heading='今月やること3つ',items=[
 dict(text='あと何年使うか決める',sub='2年なら13・6年なら17e',cue='まず、あと何年',checkCue='なら、17eが合いそう'),dict(text='今の買取額を見る',sub='概要欄のサイト・毎週更新',cue='今の買取の値段を見て',checkCue='店ごとの買取の値段'),dict(text='新型を待つか決める',sub='iPhone 18e・Apple未発表',cue='新型を待つか、決める',checkCue='急いでいない人は')],
 callouts=[co('17e 2026年3月に発売','3月に発売','今年の3月も','cyan',4.0),co('11の節目 9月','9月','11の節目は秋','gold',4.5)]))
add('まとめ：ぼくはこれにするのだ','まとめ',dict(type='flow',heading='iPhone 11、2027年も使う？',q='あと何年 使いたい？',keepAll=True,branches=[
 dict(B[0],sub='電池代は次の1台へ'),dict(B[1],sub='1年 約1.6万円'),dict(B[2],sub='1年 約2.1万円'),dict(B[3],sub='1年 約1.7万円',pick=True)],
 stamp=dict(text='これに／決めた',cue='17eなのだ！1台を',x=0.89,y=0.33,size=174),
 callouts=[co('買うのは 3月の発表を見てから','3月の発表','でも買うのは','gold',4.5),co('安く済ませる 電池のいい13','電池のいい13','いいね。安く','cyan',4.5),co('秋までに替えるなら 電池交換なし','電池交換なし','秋までに替えるなら','red',4.5),co('11は何年目？ コメントで','コメントで','みんなの11は','gold',6.0)]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='ARXtjpbIF2E',title='17eを新品で買う？同じ値段の15 Pro・16？'),dict(id='_ees-4OS8j4',title='iPhone 13・SE 3・12・11、あと何年使える？')]))
json.dump(dict(date='2026-12-30',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2026-12-30 22:02 JST・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhone 11','2027年も使う？'],badge=[dict(text='電池交換'),dict(text='1.6万円',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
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
