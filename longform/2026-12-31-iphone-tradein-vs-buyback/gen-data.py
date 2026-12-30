"""data.json と img/ を作る。使い方: python longform/2026-12-31-iphone-tradein-vs-buyback/gen-data.py（リポジトリの根から）"""
import json, os, re
from PIL import Image, ImageOps

D = 'longform/2026-12-31-iphone-tradein-vs-buyback'
A = 'longform/assets/commons/'
os.makedirs(f'{D}/img', exist_ok=True)


def img(src, out, box=None, mx=950):
    im = ImageOps.exif_transpose(Image.open(A + src)).convert('RGB')
    if box:
        w, h = im.size
        im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    im.thumbnail((mx, mx))
    im.save(f'{D}/img/{out}', quality=92)
    return f'{D}/img/{out}'


p15b = img('iphone15-back-blue-meidoriyo.jpg', '15-blue.jpg', (0, 0.12, 1, 0.95))
p15k = img('iphone15-black-back.jpg', '15-black.jpg', (0.04, 0.08, 0.96, 0.94))
p16 = img('iphone16-ultramarine.png', '16-blue.jpg', (0.08, 0.03, 0.92, 0.98))
p14 = img('iphone14-blue-back-hand-kkpcw.jpg', '14-blue.jpg', (0, 0.1, 1, 0.92))
p13 = img('iphone13-tora.jpg', '13-white.jpg')
psim = img('sim-card-multisize-izzzyy.jpg', 'sim-card.jpg', (0.05, 0.05, 0.95, 0.95))

W = ' / Wikimedia Commons'
C15B = 'Back view of iPhone 15 Blue — メイド理世 / CC BY-SA 4.0' + W
C15K = 'Back of iPhone 15 — ThePhotoGraphIc / CC BY-SA 4.0' + W
C16 = 'IPhone 16 Ultramarine Rear — Padgriffin / CC BY 4.0' + W
C14 = 'IPhone 14 - 3 — KKPCW / CC BY-SA 4.0' + W
C13 = 'iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0' + W
CSIM = 'Multi-size T-Mobile SIM card — Izzzyy / CC0' + W


def co(text, accent, cue, color='cyan', dur=5.5):
    return dict(text=text, accent=accent, cue=cue, color=color, dur=dur)


bgm = json.load(open('longform/2026-12-28-buy-2027/data.json', encoding='utf8'))['bgm']
for b, f in zip(bgm, (1, 2, 7, 11)):
    b['from'] = f

ch = []


def add(title, hud, scene):
    ch.append(dict(title=title, hud=hud, scene=scene) if hud else dict(title=title, scene=scene))


# Ch1: 0:00 3万円も損するのだ！？（茶番・1枚目に答えの金額は出さない）
add(
    '3万円も損するのだ！？',
    None,
    dict(
        type='photo',
        heading='iPhone 15 どこで売る？',
        src=p15b,
        credit=C15B,
        points=[
            dict(text='大晦日の夜に急ぐ', cue='大晦日の夜に'),
            dict(text='ドコモ下取りへ直行', cue='ドコモの下取りに'),
            dict(text='いつもと同じ店で安心？', cue='安心なのだ！'),
        ],
        images=[
            dict(src=p15k, credit=C15K, cue='ドコモの下取りに'),
        ],
        callouts=[
            co('出す場所で 金額が激変', '激変', 'ええっ、今すぐ出すのは', 'red', 4.5),
            co('差は 3万円以上', '3万円以上', '3万円！？', 'gold', 4.5),
        ],
        fx=[
            dict(
                cue='行ってくるのだ！！！',
                off=0.05,
                se='dodon',
                zoom=dict(x=0.06, y=0.88, s=2.4),
                cut=True,
                shake=0.6,
                overlay='longform/assets/fx/burst-zunda.png',
            ),
            dict(cue='危なかったのだ', off=0.05, se='sad'),
        ],
    ),
)

# Ch2: 0:28 答え：売る場所の正解は4つ
B = [
    dict(label='現金で自由', answer='買取専門店'),
    dict(label='乗換・長期', answer='au増額'),
    dict(label='Appleで新品', answer='Apple'),
    dict(label='画面が割れ', answer='イオシス'),
]
add(
    '答え：売る場所の正解は4つ',
    '売る場所の4択',
    dict(
        type='flow',
        heading='iPhone どこに売る？',
        q='重視するのは？',
        keepAll=True,
        branches=[
            dict(B[0], sub='中古・生活費に', cue='自由に次を買いたい人は'),
            dict(B[1], sub='30か月以上', cue='au に乗り換える人や'),
            dict(B[2], sub='下取り額が割引に', cue='Apple で買うなら'),
            dict(B[3], sub='破損の上限が高い', cue='割れた iPhone は'),
        ],
        callouts=[
            co('容量と割れで 順位が変わる', '順位が変わる', 'それが大間違い', 'red', 5.5),
            co('買取3社の値段 サイトで毎週更新', '毎週更新', '買取3社の値段は、概要欄', 'gold', 5.5),
        ],
    ),
)

# Ch3: 1:10 15で比べる、3.5万円の差
add(
    '15で比べる、3.5万円の差',
    'iPhone 15で比較',
    dict(
        type='bars',
        heading='iPhone 15・128GB 良品で比較',
        unit='円',
        preview=True,
        focus=True,
        rows=[
            dict(label='au増額', sub='条件あり', median=66000, say='約6.6万円', cue='au の増額で最大', pick=True, pickLabel='最大3.5万円差', red=True),
            dict(label='買取上限', sub='イオシス現金', median=64000, say='約6.4万円', cue='イオシスの上限が'),
            dict(label='Apple最大', sub='割引・GC', median=62000, say='約6.2万円', cue='Apple の下取りは'),
            dict(label='ソフトバンク', sub='PayPay', median=46080, say='約4.6万円', cue='ソフトバンクは、約4.6万円'),
            dict(label='ドコモ', sub='dポイント', median=31000, say='約3.1万円', cue='ドコモの良品は'),
        ],
        callouts=[
            co('ドコモの2倍！', '2倍', 'ドコモの2倍もある', 'gold', 4.5),
            co('現金で戻る 買取店', '現金', '現金で戻ってくる', 'cyan', 4.5),
            co('上下で 35,000円差', '35,000円差', '3.5万円も差が', 'red', 5.0),
        ],
    ),
)

# Ch4: 13・14・16・SE3も全部比べた
add(
    '13・14・16・SE3も全部比べた',
    '全機種まとめ表',
    dict(
        type='table',
        heading='主要iPhone 良品の下取り・買取比較',
        columns=['機種', 'ドコモ', 'SB', 'au', 'Apple', '買取最高'],
        large=True,
        focus=True,
        emphasis=[5],
        rows=[
            dict(cells=['SE3 64', '8,000', '7,920', '8,800', '19,000', '19,000'], cue='SE3 の 64GB', emphasis=[4, 5]),
            dict(cells=['13 128', '14,000', '28,080', '20,900', '39,000', '32,000'], cue='iPhone 13 の 128GB', emphasis=[4]),
            dict(cells=['14 128', '21,000', '30,960', '35,200', '50,000', '43,000'], cue='iPhone 14 も', emphasis=[4]),
            dict(cells=['16 128', '43,000', '74,880', '92,400', '90,000', '84,000'], cue='iPhone 16 は、ドコモ', emphasis=[3]),
            dict(cells=['16Pro 128', '58,000', '98,640', '121,000', '116,000', '101,000'], cue='iPhone 16 Pro だよ', emphasis=[3]),
        ],
        callouts=[
            co('多くの機種で ドコモが控えめ', '控えめ', 'ドコモがいちばん控えめ', 'cyan', 4.0),
            co('SE3は2倍以上の差', '2倍以上', 'どちらも約1.9万円', 'gold', 6.0),
            co('13は ドコモと2.5万円差', '2.5万円差', 'おいしいお肉', 'gold', 4.5),
            co('16で 49,400円差', '49,400円差', '4.9万円も差がある', 'red', 4.0),
            co('16 Proで 63,000円差', '63,000円差', '6.3万円！？', 'red', 5.5),
            co('大手18店の在庫と 買取店で集計', '大手18店', 'このチャンネルは、大手18店', 'cyan', 5.0),
        ],
    ),
)

# Ch5: 3:05 落とし穴：ポイント縛りとauの条件
add(
    '落とし穴：ポイント縛りとauの条件',
    'ポイント縛り注意',
    dict(
        type='table',
        heading='お金の戻り方と 主な条件',
        columns=['売り先', '戻り方', '注意点'],
        large=True,
        focus=True,
        rows=[
            dict(cells=['ドコモ', 'dポイント', '店舗割引か進呈'], cue='ドコモは dポイント'),
            dict(cells=['SB', 'PayPay', '出金・譲渡不可'], cue='特に PayPay ポイント'),
            dict(cells=['Apple', '割引・GC', 'Apple製品専用'], cue='Apple も、新しい製品'),
            dict(cells=['au増額', 'Ponta等', '30か月/乗換のみ'], cue='au の増額特典も'),
            dict(cells=['買取店', '現金・振込', '自由に使える'], cue='買取店は銀行振込や現金'),
        ],
        callouts=[
            co('現金じゃない 落とし穴に注意', '現金じゃない', 'ここに大きな落とし穴', 'red', 5.5),
            co('条件外だと 15は −約2万円', '−約2万円', '約2万円ぶん減って', 'red', 4.0),
            co('au最高額は 新品同様だけ', '新品同様', '新品同様の場合だけ', 'red', 5.0),
            co('中古購入なら 現金がいちばん', '現金', '中古でも生活費でも', 'gold', 4.5),
        ],
    ),
)

# Ch6: 種明かし①：容量が増えると1位が逆転
add(
    '種明かし①：容量が増えると1位が逆転',
    '256GBで逆転',
    dict(
        type='pairs',
        heading='256GBだと 下取りと買取が逆転',
        unit='円',
        legend=['下取り最高', '買取最高'],
        colors=['brand600', 'price'],
        rows=[
            dict(label='15 256GB', a=66000, b=73000, cue='iPhone 15 の 256GB', diffLabel='＋7,000円'),
            dict(label='16 256GB', a=92400, b=95000, cue='16 の 256GB', diffLabel='＋2,600円'),
        ],
        callouts=[
            co('Apple・au・SB 容量一律', '容量一律', '容量が何GBでも', 'cyan', 5.0),
            co('買取店とドコモ 大容量で増額', '大容量で増額', 'いっぽう買取店とドコモは', 'gold', 5.0),
            co('15 256GBは 買取が＋7,000円', '＋7,000円', '7,000円も逆転', 'gold', 5.0),
            co('128GBの13・14は 下取りが強い', '下取りが強い', '逆に iPhone 13', 'cyan', 5.0),
            co('視聴者の9割以上が 未登録', '9割以上', '9割以上がまだ登録', 'red', 5.0),
        ],
    ),
)

# Ch7: 買取6社で比べたら、1万円差
add(
    '買取6社で比べたら、1万円差',
    '買取6社の差',
    dict(
        type='bars',
        heading='iPhone 15・128GB 買取6社の上限',
        unit='円',
        preview=True,
        focus=True,
        rows=[
            dict(label='イオシス', median=64000, say='約6.4万円', cue='イオシスが約6.4万円', pick=True, pickLabel='最高額', red=True),
            dict(label='モバステ', median=63000, say='モバステ', cue='モバステとじゃんぱら'),
            dict(label='じゃんぱら', median=63000, say='じゃんぱら', cue='モバステとじゃんぱら'),
            dict(label='ソフマップ', median=60000, say='ソフマップ', cue='ソフマップは約6万円'),
            dict(label='ネットオフ', median=59850, say='ネットオフ', cue='ネットオフの美品も'),
            dict(label='にこスマ', median=53500, say='約5.4万円', cue='にこスマの良品は'),
        ],
        callouts=[
            co('同じ15でも 店で値段が違う', '値段が違う', 'それが違うの', 'cyan', 4.0),
            co('1位と6位で 10,500円差', '10,500円差', '1位と6位で', 'gold', 4.0),
            co('機種ごとに 1位の店が変わる', '1位の店が変わる', '機種で1位が変わるの', 'red', 6.0),
            co('SB版は 約2割ダウン', '約2割ダウン', 'ソフトバンク版だと約2割', 'red', 5.0),
            co('目立つキズで −16,000円', '−16,000円', '目立つキズがあると', 'cyan', 4.0),
            co('非正規修理で 大幅ダウンも', '大幅ダウン', '非正規の店で修理した', 'red', 5.0),
            co('16eの実録 右上の i マークから', '右上の i マークから', '査定が5.4万円下がった', 'cyan', 5.5),
        ],
    ),
)

# Ch8: 種明かし②：画面割れは、店で2倍ちがう
add(
    '種明かし②：画面割れは、店で2倍ちがう',
    '画面割れの値段',
    dict(
        type='bars',
        heading='割れた iPhone 16 5社の値段',
        unit='円',
        preview=True,
        focus=True,
        rows=[
            dict(label='イオシス', sub='破損の上限', median=40000, say='約4万円', cue='イオシスの破損品が', pick=True, pickLabel='最高額', red=True),
            dict(label='au', sub='破損Dランク', median=25300, say='約2.5万円', cue='au の破損品が'),
            dict(label='SB', sub='良品外', median=23040, say='約2.3万円', cue='ソフトバンクが約2.3万円'),
            dict(label='にこスマ', sub='本体割れ', median=19500, say='約2万円', cue='にこスマだと約2万円'),
            dict(label='ドコモ', sub='画面割れ', median=12900, say='約1.3万円', cue='ドコモの割れは約1.3万円'),
        ],
        callouts=[
            co('割れた値段は 店で2倍ちがう', '2倍', '店で値段が2倍', 'red', 5.0),
            co('イオシスは 上限の金額', '上限', 'ただし、イオシスは上限', 'cyan', 5.0),
            co('13割れは 最大14,000円', '最大14,000円', 'イオシスが上限で約1.4万円', 'gold', 5.5),
            co('auは クモの巣割れだと不可', '不可', 'クモの巣みたいに', 'red', 5.0),
            co('au増額は 割れると対象外', '対象外', '増額特典も、割れが', 'cyan', 4.0),
        ],
    ),
)

# Ch9: 6:50 売る前にやる4つの準備
add(
    '売る前にやる4つの準備',
    '売る前の4準備',
    dict(
        type='checklist',
        heading='売る前にやる 4つの準備',
        items=[
            dict(text='バックアップをとる', sub='写真・LINEの移行準備', cue='1つ目は、何なのだ？', checkCue='初期化したら消えちゃう'),
            dict(text='「探す」をオフにする', sub='オンだと査定不可', cue='2つ目は、大事なやつ', checkCue='査定してもらえない'),
            dict(text='修理歴と残債を確認', sub='利用制限に注意', cue='3つ目は、何を見る', checkCue='減額や不可になるよ'),
            dict(text='初期化前にSIM確認', sub='eSIMは先に移す', cue='4つ目の、初期化と', checkCue='先に新しいスマホへ'),
        ],
        callouts=[
            co('発送前に 4つだけ確認', '4つだけ確認', '最後に4つだけ確認', 'red', 3.5),
            co('物理SIMは 抜いてから発送', 'SIM', '物理 SIM カードは抜いて', 'cyan', 4.5),
            co('eSIMは 先に新機種へ移行', 'eSIM', 'eSIM を使っている人は', 'gold', 5.0),
        ],
    ),
)

# Ch10: 7:45 売ったお金で、次はどう買う？
add(
    '売ったお金で、次はどう買う？',
    '次の買い方・初売り',
    dict(
        type='photo',
        heading='1月2日 Appleの初売りが開始',
        src=p16,
        credit=C16,
        points=[
            dict(text='1/2〜 Apple初売り', cue='1月2日から Apple'),
            dict(text='初売りが安い機種あり', cue='初売りのほうがオトク'),
            dict(text='中古が安い機種も逆転', cue='中古のほうが安い機種'),
        ],
        images=[
            dict(src=p14, credit=C14, cue='売ったお金、ちょうど'),
            dict(src=p13, credit=C13, cue='中古のほうが安い機種'),
        ],
        callouts=[
            co('初売りvs中古 右上の i マークから', '右上の i マークから', '比べた動画もカードに', 'gold', 5.5),
            co('下取り派？買取店派？ コメントへ', 'コメントへ', 'どっちが多いのだ', 'cyan', 5.5),
        ],
    ),
)

# Ch11: 8:15 まとめ：ぼくはここに売るのだ
add(
    'まとめ：ぼくはここに売るのだ',
    'まとめと決断',
    dict(
        type='flow',
        heading='iPhone どこに売る？ まとめ',
        q='重視するのは？',
        keepAll=True,
        branches=[
            dict(B[0], sub='15は最大＋3.3万', pick=True),
            dict(B[1], sub='15は最大6.6万'),
            dict(B[2], sub='割引・GC受け取り'),
            dict(B[3], sub='16割れ 最大4万'),
        ],
        stamp=dict(text='これに／決めた', cue='買取専門店にするのだ！', x=0.032, y=0.415, size=148),
        callouts=[
            co('ドコモ比 最大＋3.3万円', '最大＋3.3万円', '上限で3.3万円', 'gold', 4.5),
            co('今の機種と何GBか コメントへ', 'コメントへ', '10秒でコメントで教えて', 'gold', 5.5),
            co('次回どっち？ 返却 vs 15', '返却 vs 15', 'どっちを見たいのだ', 'cyan', 5.5),
        ],
    ),
)

# Ch12: 8:50 次におすすめの動画
add(
    '次におすすめの動画',
    None,
    dict(
        type='endScreen',
        heading='次はこちらの動画がおすすめ',
        videos=[
            dict(id='2NEIomXBDeI', title='iPhone 16e 1年半実録・査定5.4万円ダウン'),
            dict(id='bIXZawy1cWI', title='Appleの初売りと中古iPhone、どっちが安い？'),
        ],
    ),
)

json.dump(
    dict(
        date='2026-12-31',
        shops=18,
        showNextHud=True,
        source='kaitori-6shops.md（下取り4社・買取6社 2026-12-27〜31）',
        thumbnail=dict(
            lines=['iPhoneの下取り', '最大6.3万円差'],
            badge=[dict(text='ドコモ5.8万'), dict(text='au12.1万', red=True)],
            footer='【2027年1月】',
        ),
        bgm=bgm,
        chapters=ch,
    ),
    open(f'{D}/data.json', 'w', encoding='utf8', newline='\n'),
    ensure_ascii=False,
    indent=2,
)

# 章題と cue の一致チェック
s = open(f'{D}/script.md', encoding='utf8').read().split('## 概要欄')[0]
P = re.split(r'\n## \d+:\d\d ', s)[1:]


def cues(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ('cue', 'checkCue', 'chipCue'):
                yield v
            else:
                yield from cues(v)
    elif isinstance(o, list):
        for v in o:
            yield from cues(v)


assert len(P) == len(ch), (len(P), len(ch))
errs = 0
for p, c in zip(P, ch):
    if p.split('\n')[0] != c['title']:
        print('題不一致:', p.split('\n')[0], '!=', c['title'])
        errs += 1
    L = [l for l in p.splitlines() if re.match('(つむぎ|ずんだもん): ', l)]
    for q in cues(c['scene']):
        n = sum(q in l for l in L)
        if n != 1:
            print('cue不一致:', n, c['title'], repr(q))
            errs += 1
print(f'gen-data.py done: {len(ch)} chapters, {errs} errors')
if errs:
    raise SystemExit(1)
