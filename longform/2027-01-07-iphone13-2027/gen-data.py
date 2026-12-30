"""data.json と img/ を作る。使い方: python longform/2027-01-07-iphone13-2027/gen-data.py（リポジトリの根から）。img/piggy.jpg は自作の絵"""
import json,re
from PIL import Image, ImageOps
D='longform/2027-01-07-iphone13-2027';A='longform/assets/commons/'
def img(src,out,box=None,mx=950):
    im=ImageOps.exif_transpose(Image.open(A+src)).convert('RGB')
    if box:
        w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)))
    im.thumbnail((mx,mx));im.save(f'{D}/img/{out}',quality=92);return f'{D}/img/{out}'
f13=img('iphone13-front-meidoriyo.jpg','13-front.jpg',(0,0.1,1,0.84))
b13=img('iphone13-tora.jpg','13-back.jpg')
b15=img('iphone15-back-blue-meidoriyo.jpg','15-back.jpg',(0,0.12,1,0.95))
b16=img('iphone16-ultramarine.png','16-back.jpg',(0.08,0.03,0.92,0.98))
b17=img('iphone17e-back-chinofutaba.jpg','17e-back.jpg',(0,0.06,1,0.95))
b17n=img('iphone17-back-lavender-azuresaturn.jpg','17-back.jpg')
f17n=img('iphone17-black-ahmadalikarim.jpg','17-black.jpg')
pig=f'{D}/img/piggy.jpg'
W=' / Wikimedia Commons'
C13F='iPhone 13 — メイド理世 / CC BY-SA 4.0'+W
C13B='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
C15='Back view of iPhone 15 Blue — メイド理世 / CC BY-SA 4.0'+W
C16='iPhone 16 Ultramarine Rear — Padgriffin / CC BY 4.0'+W
C17='iPhone 17e — 茅野ふたば / CC BY-SA 4.0'+W
C17N='iPhone 17 (Lavender) — AzureSaturn / CC0'+W
C17B='Black iPhone 17 — Ahmad Ali Karim / CC0'+W
# 数字（data-query.log 2026-12-30 18:29 JST）。公開の前日に取り直してここを直す
SELL,BROKEN,BATT,SCREEN=31000,7000,15600,45800
U13,U13N,U15,U16,N17,N17N=50859,50800,89654,111700,124800,159800
A15,A16,A17,A17N=U15-SELL,U16-SELL,N17-SELL,N17N-SELL
Y13,Y15,Y16,Y17,Y17N=5800,15900,14200,14000,19200
yen=lambda v:f'{v:,}円'
def co(text,accent,cue,color='cyan',dur=5.5):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,8,13)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('割ったのだ！',None,dict(type='photo',heading='6年目のiPhone 13',src=f13,credit=C13F,points=[
 dict(text='貯金箱 割った',cue='貯金箱なのだ！'),dict(text='iPhone 13 6年目',cue='ぼくの13も、もう6年目'),dict(text='15に替えたい',sub='理由は「いちばん安い」',cue='でも、なんで15')],
 images=[dict(src=pig,credit='イラスト：自作',cue='貯金箱なのだ！'),dict(src=b15,credit=C15,cue='ぼくの13も、もう6年目')],
 callouts=[co('その買い方 もったいない？','もったいない？','待って。その買い方','red',4.0)],
 fx=[dict(cue='割ったのだ！！！',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.6,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='もう、割っちゃったのだ',off=0.05,se='sad')]))
B=[dict(label='電池だけ',answer='電池交換'),dict(label='長く使いたい',answer='16か17e'),dict(label='ぜんぶ欲しい',answer='17'),dict(label='USB-Cだけ',answer='15')]
add('答え：電池だけなら、替えなくていい','答え',dict(type='flow',heading='iPhone 13、2027年も使う？',q='替えたい理由は？',keepAll=True,branches=[
 dict(B[0],sub='13を使い続ける',cue='困っているのが電池だけなら',say='電池だけなら'),dict(B[1],sub='13を売って買い替え',cue='長く使いたくて替えるなら',say='16、または17e'),dict(B[2],sub='画面・電池・カメラ',cue='画面も電池もカメラも',say='17が合うよ'),dict(B[3],sub='ケーブルをそろえる',cue='15は、充電のケーブル',say='15は、充電')],
 callouts=[co('iPhone 13 iOS 27に対応','iOS 27','今のiOS 27にも'),co('安い15 1年あたりは 16・17eより高い','16・17eより高い','実は、いちばん安い15','red'),co('今日の値段 概要欄のサイトで毎日更新','毎日更新','計算は後半で','gold')]))
add('今の13、いくらの価値がある？','13の今の価値',dict(type='bars',heading='iPhone 13・128GBの今の値段',unit='円',focus=True,rows=[
 dict(label='中古で買う',sub='12月',median=U13,say='中古で買うと',cue='中古で買うと、128GB'),dict(label='中古で買う',sub='11月',median=U13N,say='11月に',cue='11月に調べたときも'),dict(label='売る',sub='傷が少ない',median=SELL,say='約3.1万円',cue='傷が少なければ、約3.1万円',pick=True,pickLabel='貯金箱より多い'),dict(label='割れて売る',sub='本体割れ',median=BROKEN,say='約7,000円',cue='本体が割れていたら')],
 callouts=[co('大手18店の 真ん中の値段','真ん中の値段','中古で買うと、128GB','cyan',5.0),co(f'割れると −{SELL-BROKEN:,}円',f'−{SELL-BROKEN:,}円','割るのは、貯金箱だけ','red',5.0)]))
add('13は、いつまで使える？','いつまで使える？',dict(type='until',heading='iPhone 13はいつまで？ 過去実績からの見込み',start=2021,end=2031,today=2027.02,rows=[
 dict(label='新しいiOS',**{'from':2021.7},to=2029.7,text='2029年の秋ごろ',cue='これまでのiPhoneだと'),dict(label='Appleの修理',**{'from':2021.7},to=2029.7,text='2029年の秋ごろ',cue='Appleの修理も、同じころ',pick=True)],
 callouts=[co('販売終了から 最低5年は修理','最低5年','お店に出すのをやめて','cyan',4.5),co('13の販売終了 2024年9月','2024年9月','13がAppleのお店から消えた','gold',4.5),co('2024年9月＋5年＝2029年9月','2029年9月','足し算すると','gold',4.0),co('銀行アプリ 13は 今は大丈夫','今は大丈夫','銀行のアプリも大丈夫','cyan',5.0),co('設定 → 一般 → ソフトウェアアップデート','ソフトウェアアップデート','13は新しいiOSにできる','gold',5.0)]))
add('電池交換で足りる人','電池交換で足りる人',dict(type='table',heading='13の困りごとと 答え',columns=['困りごと','答え'],large=True,focus=True,emphasis=[1],rows=[
 dict(cells=['夕方に電池が切れる','電池交換'],cue='ぼくは、夕方に電池'),dict(cells=['電池のいい13に買い直す','10台に2台'],cue='電池のいい13を、中古で'),dict(cells=['画面が割れた','買い替えも'],cue='画面が割れている人は')],
 callouts=[co('動き・写真 不満なし','不満なし','ゲームもカメラも','cyan',4.0),co(f'電池交換 Apple {yen(BATT)}',yen(BATT),'なら、電池を替えるだけ','gold',5.0),co('2029年秋まで 1年 約5,800円','約5,800円','約5,800円。','gold',5.0),co('電池85%以上の13 10台に2台','10台に2台','それはおすすめしない','red'),co(f'画面の修理 Apple {yen(SCREEN)}',yen(SCREEN),'画面の修理は、約4.6万円','red')]))
add('替え先は4台。14がいない理由','替え先の4台',dict(type='bars',heading='13を売って 足すお金',unit='円',preview=True,focus=True,rows=[
 dict(label='15',sub='中古 128GB',median=A15,say='15が約5.9万円',cue='13を売って足すお金は'),dict(label='16',sub='中古 128GB',median=A16,say='16なら約8.1万円',cue='16なら約8.1万円'),dict(label='17e',sub='新品 256GB',median=A17,say='17eは約9.4万円',cue='16なら約8.1万円'),dict(label='17',sub='新品 256GB',median=A17N,say='13万円',cue='だいたい、13万円')],
 callouts=[co('比べるのは 15・16・17e・17の4台','4台','今日比べるのは','cyan',5.0),co('14 チップが13と同じ','13と同じ','わざとだよ','red',5.0),co('14の見込み 13と同じ2029年','2029年','だから、使える年数も','red',4.5),co('新品と中古の差 17e 4,020円・17 6,020円','17e 4,020円・17 6,020円','どちらも、新品と中古','gold',5.5),co('値段だけなら 15がいちばん安い','いちばん安い','ほら！やっぱり','cyan',3.5)]))
add('13から替えて増えるもの、表で見る','増えるもの',dict(type='table',heading='13から替えて 増えるもの',columns=['','15','16','17e','17'],large=True,focus=True,emphasis=[],rows=[
 dict(cells=['USB-C・2倍ズーム','○','○','○','○'],cue='上から見ていこう'),dict(cells=['AI','×','○','○','○'],cue='次は、AI'),dict(cells=['花や小物に寄る','×','○','×','○'],cue='花や小物にぐっと'),dict(cells=['保存できる量','128GB','128GB','256GB','256GB'],cue='保存できる量は'),dict(cells=['動画の時間','20時間','22時間','26時間','30時間'],cue='動画を見られる時間は'),dict(cells=['なめらかな画面','×','×','×','○'],cue='最後の、なめらかな')],
 callouts=[co('長いメールを 短くまとめる','短くまとめる','次は、AI','gold',4.0),co('13の動画 19時間','19時間','19時間。だから','cyan',4.0),co('17の画面 1秒に最大120回','最大120回','指でなぞると','gold',5.0),co('中古の15 電池85%以上 約6割','約6割','85%以上の在庫は、6割','red')]))
add('種明かし：15で延びるのは1年だけ','種明かし',dict(type='until',heading='新しいiOSはいつまで？ 過去実績からの見込み',start=2021,end=2032,today=2027.02,rows=[
 dict(label='13',chip='A15',**{'from':2021.7},to=2029.7,text='2029年秋',cue='13は、2029年の秋'),dict(label='15',chip='A16',chipCue='チップで見ると',**{'from':2023.7},to=2030.7,text='2030年秋',cue='2030年。',pick=True)],
 gain=dict(row=0,to=2030.7,label='＋1年',cue='1年しか、延びない',say='たったの1年'),
 callouts=[co('足すお金 ÷ 使える年数','÷ 使える年数','さっきの足すお金を','cyan',5.0),co('15はいつまで？','いつまで？','じゃあ、15はいつまで','gold',4.0),co(f'足すお金 {yen(A15)}',yen(A15),'5.9万円も足すのに','red',4.5)]))
add('1年あたりだと、安い15が16より高くつく','1年あたりの金額',dict(type='bars',heading='1年あたりのお金 過去実績からの見込み',unit='円',preview=True,focus=True,rows=[
 dict(label='中古の15',sub='2030年秋まで',median=Y15,say='約1.6万円',cue='足すお金を1年あたり',pick=True,pickLabel='16より高い'),dict(label='13の電池交換',sub='2029年秋まで',median=Y13,say='約5,800円',cue='13の電池交換だけなら'),dict(label='中古の16',sub='2032年秋まで',median=Y16,say='16は2032年',cue='どちらも、1年あたりは'),dict(label='新品の17e',sub='2033年秋まで',median=Y17,say='17eは2033年',cue='どちらも、1年あたりは'),dict(label='新品の17',sub='2033年秋まで',median=Y17N,say='約1.9万円',cue='約1.9万円。いちばん')],
 callouts=[co(f'電池交換 1回 {yen(BATT)}',yen(BATT),'気づいた？電池交換','gold',5.0),co('1.6万円あれば 毎年 新品の電池','毎年','毎年、新品の電池','cyan',3.5),co('13の電池交換 約3分の1','約3分の1','13の電池交換だけなら','cyan',5.0),co('16は2032年 17eは2033年','2033年','16は2032年、17e','cyan',5.0),co('1年早く終わっても 順番は同じ','順番は同じ','もし新しいiOSが','gold',5.0)]))
add('17は名機？ぜんぶ入りの1台','17は名機？',dict(type='photo',heading='iPhone 17 新品 159,800円',src=b17n,credit=C17N,points=[
 dict(text='なめらかな画面',sub='16まではProだけ',cue='なめらかな画面は、16'),dict(text='動画 30時間',sub='13は19時間',cue='電池も強いよ'),dict(text='広い写真・近い写真',sub='256GBから',cue='広い写真も撮れて'),dict(text='1年 約1.9万円',sub='4台でいちばん高い',cue='値段かな。1年'),dict(text='6.3インチ・177g',sub='13は6.1インチ・173g',cue='画面は13より大きい')],
 images=[dict(src=f17n,credit=C17B,cue='電池も強いよ'),dict(src=b17n,credit=C17N,cue='値段かな。1年')],
 callouts=[co('つむぎの推し 17は名機','17は名機','あーしは、名機だと','gold',4.0),co('スマホを見る時間が長い人 17','17','うん。スマホを見る','gold',5.0)]))
add('17eにすると、撮れなくなる写真','撮れなくなる写真',dict(type='photo',heading='17eと13のカメラ',src=b17,credit=C17,points=[
 dict(text='13 レンズ2つ',cue='13の背中には'),dict(text='17e レンズ1つ',sub='広く撮るレンズなし',cue='その片方が、広く'),dict(text='広く撮る人 16',sub='集合写真・旅行',cue='集合写真や旅行'),dict(text='広く撮らない人 17e',sub='新品・電池も新しい',cue='それなら17e'),dict(text='16 電池85%以上 約9割',sub='中古の在庫',cue='85%以上の在庫が')],
 images=[dict(src=b13,credit=C13B,cue='13の背中には'),dict(src=b17,credit=C17,cue='その片方が、広く'),dict(src=b16,credit=C16,cue='集合写真や旅行'),dict(src=b17,credit=C17,cue='それなら17e'),dict(src=b16,credit=C16,cue='16の中古は、電池')],
 callouts=[co('17e 撮れなくなる写真がある','撮れなくなる','17eにすると、13で撮れた','red',5.0),co('狭い部屋で 全員を撮る','全員を撮る','狭い部屋で','cyan',5.0)]))
add('13から替えると、変わること3つ','変わること3つ',dict(type='table',heading='13から替えると 変わること',columns=['13のもの','15','16','17e','17'],large=True,focus=True,emphasis=[],rows=[
 dict(cells=['今の充電ケーブル','×','×','×','×'],cue='1つ目は、今の充電'),dict(cells=['SIMカード','○','○','×','×'],cue='2つ目は、SIMカード'),dict(cells=['音を消すスイッチ','同じ','選べる','選べる','選べる'],cue='16からは、好きな機能',emphasis=[2,3,4])],
 callouts=[co('ライトニング → USB-C','USB-C','形が違うから','cyan',4.5),co('電話番号 そのまま','そのまま','番号はそのまま','cyan',5.0),co('eSIM 契約の情報を本体に','eSIM','カードの代わりに','gold',5.0),co('うれしい変化 アクションボタン','アクションボタン','3つ目は、うれしい','gold',5.0),co('カメラ・ライト・翻訳 長押しで','長押しで','カメラ、ライト、翻訳','gold',5.0),co('15で変わるのは ケーブルだけ','ケーブルだけ','13と同じスイッチ','cyan',5.0)]))
add('今月やること3つ','今月やること3つ',dict(type='checklist',heading='今月やること3つ',items=[
 dict(text='電池の最大容量を見る',sub='80%未満は替えどき',cue='まず、設定のバッテリー',checkCue='80%を切っていたら'),dict(text='今の買取額を見る',sub='概要欄のサイト・毎週更新',cue='今の買取の値段を見て',checkCue='店ごとの買取の値段'),dict(text='新型を待つか決める',sub='iPhone 18・Apple未発表',cue='新型を待つか、決める',checkCue='急いでいない人は')],
 callouts=[co('ずんだもんの13 79%','79%','79%なのだ','red',4.0),co('17e 2026年3月に発売','3月に発売','去年も、17eが','cyan',4.5)]))
add('まとめ：ぼくはこれにするのだ','まとめ',dict(type='flow',heading='iPhone 13、2027年も使う？',q='替えたい理由は？',keepAll=True,branches=[
 dict(B[0],sub='1年 約5,800円',pick=True),dict(B[1],sub='1年 約1.4万円'),dict(B[2],sub='1年 約1.9万円'),dict(B[3],sub='1年 約1.6万円')],
 stamp=dict(text='これに／決めた',cue='電池交換なのだ！困っている',x=0.03,y=0.33,size=174),
 callouts=[co('13の電池交換 あと2年以上の見込み','あと2年以上','あと2年以上使えるなら'),co('広い写真 16 ／ 新品 17e','16 ／ 新品 17e','広い写真も撮りたいなら','gold',4.5),co('電池は何%？ コメントで','コメントで','みんなの13は、電池','gold',6.0)]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='vgvdCT7HCnY',title='iPhoneの電池交換、全機種いくら？'),dict(id='_ees-4OS8j4',title='iPhone 13・SE 3・12・11、あと何年使える？')]))
json.dump(dict(date='2026-12-30',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2026-12-30 18:29 JST・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['iPhone 13','2027年も使う？'],badge=[dict(text='電池交換'),dict(text='1.6万円',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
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
