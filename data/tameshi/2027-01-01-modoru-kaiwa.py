# 間をあけて戻った会話の費用。入力1トークンの定価を1とした比で数える（出力は5。表の4社分のモデルは全部、出力が入力の5倍）
# 単位は「入力1,000トークン分」
MUKASHI, MEMO, TOI, KOTAE, DE = 200, 5, 1, 1, 5
RYOKIN = {  # 名前: (書き込み, 読み出し)
    'Claude Opus 5.6 保存1時間': (2.0, .05),
    'Claude Opus 5.6 保存5分': (1.25, .05),
    'GPT-6.3 Astra 保存30分': (1.25, .05),
    'GPT-6.3 Astra 保存12時間': (2.5, .05),
    'Gemini 4 1月11日まで': (1.0, .05),
    'Gemini 4 1月12日から': (1.25, .05),
}
def tsuzuki(w, r, mae, k, atatakai):
    """前の文脈mae千トークンに続けてk回聞く。atatakai=前の文脈がキャッシュに残っているか"""
    goukei, nokori, atarashii = 0, mae if atatakai else 0, 0 if atatakai else mae
    for _ in range(k):
        goukei += nokori * r + (atarashii + TOI) * w + KOTAE * DE
        nokori += atarashii + TOI
        atarashii = KOTAE
    return goukei
for k in (1, 5, 20):
    print(f'\n戻ってから{k}回聞く')
    print('| 料金 | キャッシュが残るうちに続ける | 消えた後に続ける | 戻ってからメモを書かせ、新しい会話へ | 離れる前にメモを書かせ、新しい会話へ |')
    print('| --- | --- | --- | --- | --- |')
    for n, (w, r) in RYOKIN.items():
        atsui, samui = tsuzuki(w, r, MUKASHI, k, True), tsuzuki(w, r, MUKASHI, k, False)
        shin = tsuzuki(w, r, MEMO, k, False)
        ato = (MUKASHI + TOI) * w + MEMO * DE + shin
        mae = MUKASHI * r + TOI * w + MEMO * DE + shin
        print(f'| {n} | {atsui:.0f} | {samui:.0f} | {ato:.0f} | {mae:.0f} |')
# 実際の記録の2回を定価で計算：Opus 5.6（入力4、1時間の書き込み8、読み出し0.2、出力20。100万トークンあたりドル）
def hiyou(kaki, yomi, nyu, shutsu): return (kaki*8 + yomi*.2 + nyu*4 + shutsu*20)/1e6
a, b = hiyou(161816, 31149, 2, 335), hiyou(2712, 205534, 2, 439)
print(f'\n返事1回の費用の比（3時間33分あけた回÷1分半あけた回）: {a/b:.1f}倍')
