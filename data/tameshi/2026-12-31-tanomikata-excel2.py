"""3,000行の売上表に、印を4つだけ入れる。python3 2026-12-31-tanomikata-excel2.py <表.xlsx> <正解.txt>"""
import sys, random, datetime, xlsxwriter
R = random.Random(12311650)
mise = ['駅前', '本町', '港', '東', '西', '南']; shina = ['棚', '机', '椅子', '照明', '時計', '鏡', '本箱', '台車']
rows = sorted([(datetime.date(2026, 1, 1) + datetime.timedelta(R.randrange(360)), R.choice(mise), R.choice(shina), R.randrange(1, 9), R.randrange(30, 900) * 100) for _ in range(3000)])
# 印は、違う店の、大きめの行に1つずつ
ms = R.sample(mise, 4); ix = [R.choice([i for i, r in enumerate(rows) if r[1] == m and r[4] > 50000 and i > 200]) for m in ms]
wb = xlsxwriter.Workbook(sys.argv[1]); ws = wb.add_worksheet('売上')
F = lambda **k: wb.add_format(k); yen = F(num_format='#,##0'); day = F(num_format='yyyy/m/d')
ws.set_column(0, 4, 12); ws.freeze_panes(1, 0)
for c, h in enumerate(['日付', '店', '品名', '数量', '金額']): ws.write(0, c, h)
log = []
for i, r in enumerate(rows):
    k = ix.index(i) if i in ix else -1
    a, b, d = yen, None, day
    if k == 0: a, b, d = F(num_format='#,##0', font_strikeout=True), F(font_strikeout=True), F(num_format='yyyy/m/d', font_strikeout=True)
    if k == 2: a = F(num_format='#,##0', bg_color='#FFFF00')
    ws.write_datetime(i + 1, 0, r[0], d)
    for c, v in ((1, r[1]), (2, r[2]), (3, r[3])): ws.write(i + 1, c, v, b)
    ws.write(i + 1, 4, r[4], a)
    if k == 1: ws.write_comment(i + 1, 4, f'打ち間違い。正しくは{r[4] // 10:,}円')
    if k == 3: ws.set_row(i + 1, None, None, {'hidden': True})
    if k >= 0: log.append(f"{['取り消し線', 'コメント（10分の1が正しい）', '黄色とテキストボックス', '隠した行'][k]}\t{i + 2}行目\t{r}")
ws.insert_textbox(1, 6, '黄色の行は返品。合計に入れない')
wb.close()
open(sys.argv[2], 'w').write('\n'.join(log + [f'{m}\t全部足すと {sum(r[4] for r in rows if r[1] == m)}' for m in mise]) + '\n')
