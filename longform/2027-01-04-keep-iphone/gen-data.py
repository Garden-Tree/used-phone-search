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
b15=img('iphone15-back-blue-meidoriyo.jpg','15-back.jpg',(0,0.12,1,0.95))
r11=img('iphone11-red-ahmadkurdi44.jpg','11-red.jpg',(0.12,0.12,0.86,0.82))
xr=img('iphonexr-coral-chinofutaba.jpg','xr-coral.jpg',(0.1,0.02,0.9,0.96))
b17=img('iphone17e-back-chinofutaba.jpg','17e-back.jpg',(0,0.06,1,0.95))
b14=img('iphone14-blue-back-hand-kkpcw.jpg','14-back.jpg',(0,0,1,0.95))
SE3F='iPhone SE 3rd Gen — Toad40 / CC BY-SA 4.0'+W
SE3B='iPhone SE 3 Starlight back — メイド理世 / CC BY-SA 4.0'+W
C13F='iPhone 13 — メイド理世 / CC BY-SA 4.0'+W
C13B='iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0'+W
C15='Back view of iPhone 15 Blue — メイド理世 / CC BY-SA 4.0'+W
C11='iPhone 11 RED — Ahmadkurdi44 / CC BY-SA 4.0'+W
CXR='iPhone XR Coral — 茅野ふたば / CC BY-SA 4.0'+W
C17='iPhone 17e — 茅野ふたば / CC BY-SA 4.0'+W
C14='IPhone 14 - 3 — KKPCW / CC BY-SA 4.0'+W
# 数字（data-query.log 2026-12-31）。公開の前日に取り直してここを直す。Y は使える年数の見込み
S=dict(SE3=18000,i13=31000,i14=40000,i12=15000,i11=11000,XR=7000)      # 売値 にこスマ 良品
BK=dict(SE3=5400,i13=7000,i14=12000,i12=4500)                         # 本体割れ
BA=dict(SE3=12000,i13=15600,i14=17200,i12=15600,i11=15600)            # 電池交換
SC=dict(SE3=20800,i13=45800,i14=45800,i12=45800)                      # 画面修理
M=dict(SE3=31009,i13=50859,i14=63980,i12=36080,i15=89654)             # 相場
U13,N17E=54980,124800
Y=dict(SE3=2.7,i13=2.7,i14=2.7,i12=1.7,i11=0.7,e=6.7)
r=lambda v:int(round(v,-2))
YB={k:r(BA[k]/Y[k]) for k in BA};YS={k:r((S[k]+BA[k])/Y[k]) for k in('SE3','i13','i14','i12')};Y17=r(N17E/Y['e'])
K13,K17=r((U13-S['i12'])/2.7),r((N17E-S['i12'])/6.7)
RB={k:M[k]-BK[k] for k in SC}
print('1年 電池',YB,'売値も',YS,'17e',Y17,'12から',K13,K17,'買い直し',RB,'差',{k:RB[k]-SC[k] for k in SC},'13→15',M['i15']-S['i13'])
yen=lambda v:f'{v:,}円'
def co(text,accent,cue,color='cyan',dur=5.0):return dict(text=text,accent=accent,cue=cue,color=color,dur=dur)
bgm=json.load(open('longform/2026-12-28-buy-2027/data.json',encoding='utf8'))['bgm']
for b,f in zip(bgm,(1,2,7,11)):b['from']=f
ch=[]
def add(title,hud,scene):ch.append(dict(title=title,hud=hud,scene=scene) if hud else dict(title=title,scene=scene))
add('引退式を始めるのだ！',None,dict(type='photo',heading='iPhone 引退式',src=se3f,credit=SE3F,points=[
 dict(text='家族のiPhone 6台',cue='家族のiPhone、6台'),dict(text='古そうな順に 引退',cue='引退は、見た目が'),dict(text='1番手 SE3',sub='じいじの1台',cue='1番手は、じいじの')],
 images=[dict(src=xr,credit=CXR,cue='家族のiPhone、6台'),dict(src=b13,credit=C13B,cue='引退は、見た目が'),dict(src=se3f,credit=SE3F,cue='1番手は、じいじの')],
 callouts=[co('いちばん 引退しなくていい？','引退しなくていい','待って。その子','red',4.0)],
 fx=[dict(cue='ただいまより、引退式',off=0.05,se='dodon',zoom=dict(x=0.06,y=0.88,s=2.4),cut=True,shake=0.4,overlay='longform/assets/fx/burst-zunda.png'),dict(cue='もう、お別れの手紙',off=0.05,se='sad')]))
add('答え：替えなくていい4台、替えどき2台','答え',dict(type='table',heading='まだ買い替えなくていい？',columns=['あなたのiPhone','答え'],large=True,focus=True,emphasis=[1],rows=[
 dict(cells=['13・14・SE3','まだ替えない'],cue='まだ早いよ。13と14'),dict(cells=['12','電池だけなら続ける'],cue='12も、困っているのが'),dict(cells=['11','秋までに次を考える'],cue='1台は11。'),dict(cells=['XR・XS','替えどき'],cue='もう1台はXR。')],
 callouts=[co('1台だけ 答えが変わる人がいる','答えが変わる人','ただし、残る4台','red'),co('今日の値段 概要欄のサイトで毎日更新','毎日更新','それは後半で','gold')]))
add('新しいiOSは、いつまで届く？','iOSはいつまで？',dict(type='until',heading='新しいiOSはいつまで？ 過去実績からの見込み',start=2018,end=2031,today=2027.02,rows=[
 dict(label='XR',chip='対象外',chipCue='XRは、もう今の',**{'from':2018.8},to=2025.7,text='iOS 27なし',cue='XRは、もう今の'),dict(label='11',**{'from':2019.7},to=2027.7,text='2027年秋',cue='11は、これまでの'),dict(label='12',**{'from':2020.8},to=2028.7,text='2028年秋',cue='1年長くて、2028年'),dict(label='13・14・SE3',**{'from':2021.7},to=2029.7,text='2029年秋',cue='2029年の秋ごろだね',pick=True)],
 callouts=[co('13・14・SE3 中のチップが同じ','チップが同じ','中のチップが、3台','gold'),co('Appleの約束ではなく 目安','目安','Appleは年数を','cyan',4.5)]))
add('電池代は、いちばん古そうな1台が安い','電池代の比べ方',dict(type='bars',heading='電池交換 1年あたりのお金',unit='円',preview=True,focus=True,rows=[
 dict(label='14',median=YB['i14'],say='約6,400円',cue='14は、1年あたり'),dict(label='13',median=YB['i13'],say='約5,800円',cue='約5,800円。14より'),dict(label='SE3',median=YB['SE3'],say='約4,400円',cue='約4,400円。'),dict(label='12',median=YB['i12'],say='約9,200円',cue='使える年数が短い'),dict(label='11',median=YB['i11'],say='約2.2万円',cue='約2.2万円。秋まで',red=True)],
 callouts=[co('電池交換 ÷ 使える年数','÷ 使える年数','電池交換のお金を'),co('電池交換 SE3 12,000円・14 17,200円','12,000円','小さい機種は、Apple','gold'),co('11 秋まで 約8か月','約8か月','急に高くなった','red',4.0)]))
add('SE3：見た目は昔、中身は13','SE3の答え',dict(type='photo',heading='iPhone SE 第3世代',src=se3f,credit=SE3F,points=[
 dict(text='チップ 13と同じ',cue='チップは13と同じ'),dict(text='発売 2022年',sub='13は2021年',cue='2022年に出た機種'),dict(text='指でポンと開く',sub='今の新品にはない',cue='じいじは、指で'),dict(text='夜の写真 苦手',cue='暗い所の写真は'),dict(text='画面 4.7インチ',sub='13は6.1インチ',cue='地図や文字が小さくて')],
 images=[dict(src=se3b,credit=SE3B,cue='2022年に出た機種'),dict(src=se3f,credit=SE3F,cue='じいじは、指で'),dict(src=se3b,credit=SE3B,cue='暗い所の写真は'),dict(src=se3f,credit=SE3F,cue='地図や文字が小さくて')],
 callouts=[co('今の大きさで 困っていない人','困っていない人','替えなくていい人は','gold'),co('電池を替えて 続投','続投','気に入っているなら','cyan',4.5)]))
add('13：15に替えても、延びるのは1年','13の答え',dict(type='photo',heading='13から15に 替えると？',src=f13,credit=C13F,points=[
 dict(text='足すお金 約5.9万円',sub='13を売って中古の15',cue='13を売って、中古の15'),dict(text='使える年数 ＋1年',sub='見込み',cue='それで延びるのは'),dict(text='充電 USB-C',cue='もちろん、良くなる所'),dict(text='写真 大きく切り取れる',cue='写真も細かく撮れる'),dict(text='13は 電池を替えて続投',cue='それなら、13は電池')],
 images=[dict(src=b15,credit=C15,cue='13を売って、中古の15'),dict(src=b13,credit=C13B,cue='でも、ぼくは今の写真')],
 callouts=[co('5.9万円で ＋1年','＋1年','5.9万円で、たった','red',4.0),co('13 mini・13 Pro 考え方は同じ','考え方は同じ','13 miniと13 Pro')]))
add('その電池、まだ替えなくていいかも','電池は替える？',dict(type='table',heading='その電池 もう替える？',columns=['最大容量','答え'],large=True,focus=True,emphasis=[1],rows=[
 dict(cells=['80%以上・夕方OK','そのまま'],cue='80%以上あって、夕方'),dict(cells=['80%未満','交換を考える'],cue='80%を切ったら'),dict(cells=['今年中に買い替える','そのまま'],cue='電池はそのまま。その'),dict(cells=['急に電源が落ちる','早めに点検'],cue='それは数字に関係なく')],
 callouts=[co('交換の前に 数字を1つ見る','数字を1つ','さっそく、電池を','cyan',4.5),co('設定 → バッテリー → 最大容量','最大容量','設定のバッテリーを','gold',5.5),co('ずんだもんの13 82%','82%','ぼくのは、82%','cyan',3.5)]))
add('12：電池代は売値より高い。それでも？','12の答え',dict(type='bars',heading='12の人 1年あたりのお金',unit='円',preview=True,focus=True,rows=[
 dict(label='中古の13',sub='に替える',median=K13,say='約1.5万円',cue='12を売って中古の13'),dict(label='新品の17e',sub='に替える',median=K17,say='約1.6万円',cue='それでも、約1.6万円'),dict(label='電池交換',sub='12を続ける',median=YB['i12'],say='約9,200円',cue='約9,200円。')],
 callouts=[co('売値 15,000円 ＜ 電池交換 15,600円','15,600円','12は、売ると','red'),co('ほんとうに 引退？ 替えた場合と比べる','替えた場合','そう見えるよね','cyan',5.0),co('電池だけの悩みなら 12も続投','続投','だから、電池だけの','gold'),co('写真を消してばかり・画面割れ → 替えどき','替えどき','写真を消してばかり','red')]))
add('11とXR：花束を渡す2台','替えどきの2台',dict(type='photo',heading='11とXR 次の1台は？',src=r11,credit=C11,points=[
 dict(text='11 電池はそのまま',sub='秋までに次を選ぶ',cue='そう。だから電池に'),dict(text='XR iOS 27なし',say='新しいiOSが来ない',cue='新しいiOSが来ない機種'),dict(text='XR 電池代は売値の2倍',say='電池交換は約1.6万円',sub=f"{yen(15600)}・売値 {yen(S['XR'])}",cue='電池交換は約1.6万円'),dict(text='安く 中古の13',sub='電池85%以上',cue='選ぶなら、安く'),dict(text='長く 新品の17e',sub='6年くらい',cue='6年くらい使いたい')],
 images=[dict(src=xr,credit=CXR,cue='おばさんのXRは'),dict(src=b13,credit=C13B,cue='選ぶなら、安く'),dict(src=b17,credit=C17,cue='6年くらい使いたい')],
 callouts=[co('11 すぐ使えなくなる わけではない','わけではない','いとこの11は','cyan',4.5),co('店ごとの電池の数字は 概要欄のサイト','概要欄のサイト','店ごとの電池の数字','gold')]))
add('種明かし：14だけ、答えが変わる人がいる','答えが変わる1台',dict(type='bars',heading='売値も足した 1年あたりのお金',unit='円',preview=True,focus=True,rows=[
 dict(label='新品の17e',sub='に替える',median=Y17,say='約1.9万円',cue='比べるのは、新品の17e'),dict(label='SE3',sub='を続ける',median=YS['SE3'],say='約1.1万円',cue='SE第3世代は、約1.1'),dict(label='13',sub='を続ける',median=YS['i13'],say='13は約1.7万円',cue='13は約1.7万円'),dict(label='12',sub='を続ける',median=YS['i12'],say='12は約1.8万円',cue='13は約1.7万円'),dict(label='14',sub='を続ける',median=YS['i14'],say='約2.1万円',cue='約2.1万円。',red=True)],
 callouts=[co('今売れば もらえるお金','もらえるお金','今売れば、もらえる'),co('（売値＋電池交換）÷ 年数'.replace('（','').replace('）',''),'売値','いちばん厳しく','gold'),co('17eより安ければ 続けてOK','続けてOK','これより安ければ','cyan',4.0),co(f"14の売値 {yen(S['i14'])}",yen(S['i14']),'14は、今売ると','gold'),co('14 電池が元気なら 続ける','続ける','といっても、電池が','cyan'),co('電池が弱った＋次も6年 → 17eと比べる','17eと比べる','電池が弱ってきて','red'),co('14の人は 今の売値も見ておく','今の売値','お母さんに、すぐ','gold',4.0)]))
add('画面が割れたら、13は答えが逆になる','画面が割れたら',dict(type='pairs',heading='画面が割れたら 直す？買い直す？',unit='円',legend=['画面修理','同じ機種を買い直す'],colors=['brand600','price'],focus=True,rows=[
 dict(label='SE3',a=SC['SE3'],b=RB['SE3'],cue='画面の修理は約2.1万円'),dict(label='14',a=SC['i14'],b=RB['i14'],cue='うん。修理が約4.6万円'),dict(label='13',a=SC['i13'],b=RB['i13'],cue='13は、買い直すほうが'),dict(label='12',a=SC['i12'],b=RB['i12'],cue='12はもっと差があって')],
 callouts=[co('買い直す ＝ 中古の値段 − 割れた1台の売値','買い直す','割れた1台を売って','cyan',6.0),co('13は 買い直すほうが安い','買い直す','逆になったのだ','red',4.0),co('保証サービスに入っている人は 先に確認','先に確認','Appleの保証サービス','gold')]))
add('今日やること3つ','今日やること',dict(type='checklist',heading='今日やること',items=[
 dict(text='電池の最大容量を見る',sub='設定 → バッテリー',cue='まず、設定で電池の',checkCue='ぼくは82%だから'),dict(text='困りごとを1つ書く',sub='なければ そのまま',cue='2つ目は、困って',checkCue='買い替えより、ずっと'),dict(text='今の売値を見る',sub='概要欄のサイト・毎週更新',cue='今の売値を見ておく',checkCue='3つとも、5分で')],
 callouts=[co('充電が遅い → 充電器を替える','充電器','それ、充電器を','cyan',4.5),co('14の人は とくに見ておく','14の人','買取の値段は','gold',4.5)]))
add('まとめ：引退式は中止なのだ','まとめ',dict(type='flow',heading='まだ買い替えなくていい？',q='今の1台は？',keepAll=True,branches=[
 dict(label='13・SE3',answer='続投',sub='電池は80%を切ってから',pick=True),dict(label='14',answer='続投',sub='電池が弱ったら 比べる'),dict(label='12',answer='続投',sub='電池だけの悩みなら'),dict(label='11・XR',answer='次の1台',sub='13・17e')],
 stamp=dict(text='続投／決定',cue='ぼくの13は、続投に',x=0.055,y=0.35,size=155),
 callouts=[co('14 電池が弱ったら 17eと比べる','17eと比べる','14は、電池が弱ったら','gold',4.5),co('12 電池だけの悩みなら 続ける','続ける','12は、電池だけの','cyan',4.0),co('11・XR おつかれさまでした','おつかれさま','長いあいだ、おつかれ','red',4.0),co('今のiPhone どれで、何年目？','何年目？','みんなのiPhoneは','cyan')]))
add('次におすすめの動画',None,dict(type='endScreen',heading='次はこちらの動画がおすすめ',videos=[dict(id='iTxhBA56Joo',title='iPhoneの下取り、最大6.3万円差！'),dict(id='fVGbmOALHII',title='iPhone SE2、2027年も使う？')]))
json.dump(dict(date='2026-12-31',shops=18,showNextHud=True,source='script.md（data-query.log・集計 2026-12-31・18店）。公開の前日に取り直す',
 thumbnail=dict(lines=['まだ替えなくていい','iPhone 4台'],badge=[dict(text='電池代'),dict(text='1年4,400円',red=True)],footer='【2027年1月】'),bgm=bgm,chapters=ch),open(f'{D}/data.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=2)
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
