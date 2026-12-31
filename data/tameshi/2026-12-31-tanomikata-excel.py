"""頼み方を比べるための、印つきのExcelを4つ作る。python3 2026-12-31-tanomikata-excel.py <置く場所>"""
import sys, random, xlsxwriter
R = random.Random(20261231); d = sys.argv[1]
def hyou(na, koumoku, shirushi):
    wb = xlsxwriter.Workbook(f'{d}/{na}.xlsx'); ws = wb.add_worksheet()
    yen = wb.add_format({'num_format': '#,##0'}); st = wb.add_format({'num_format': '#,##0', 'font_strikeout': True}); ki = wb.add_format({'num_format': '#,##0', 'bg_color': '#FFFF00'})
    ws.set_column(0, 0, 12); ws.set_column(1, 1, 24); ws.set_column(2, 2, 12)
    for c, h in enumerate(['日付', '内容', '金額']): ws.write(0, c, h)
    kin = [R.randrange(30, 900) * 100 for _ in koumoku]; k = R.randrange(3, len(koumoku) - 2); y = k + 1
    for i, (n, v) in enumerate(zip(koumoku, kin), 1):
        s = i == y
        f = st if s and shirushi == '取り消し線' else ki if s and shirushi == '色' else yen
        ws.write(i, 0, f'12月{i * 2}日', f if f is st else None); ws.write(i, 1, n, f if f is st else None); ws.write(i, 2, v, f)
    zen = sum(kin); tadashii = zen - kin[k]
    if shirushi == 'コメント':
        naoshi = kin[k] - 2700; tadashii = zen - 2700; ws.write_comment(y, 2, f'打ち間違い。正しくは{naoshi:,}円')
    if shirushi == '色': ws.insert_textbox(1, 4, '黄色の行は返事待ち。合計に入れない')
    if shirushi == '隠した行': ws.set_row(y, None, None, {'hidden': True})
    wb.close(); return f'{na}\t{shirushi}\t{y + 1}行目 {koumoku[k]} {kin[k]}\t全部足すと {zen}\t印どおりだと {tadashii}'
out = [
  hyou('発注', ['端子台', '電線', 'ダクト', 'ブレーカー', 'ラベル', '圧着端子', '配線カバー', 'ねじ', '盤の扉', '表示灯'], '取り消し線'),
  hyou('経費', ['電車代', '宿泊', '駐車場', '昼食会', '文具', '切手', '書籍', 'タクシー', '郵送', '会場費'], 'コメント'),
  hyou('見積', ['設計', '組み立て', '配線', '試験', '運搬', '据え付け', '書類', '点検', '塗装', '調整'], '色'),
  hyou('売上', ['棚', '机', '椅子', '照明', '時計', '鏡', '本箱', '台車', '脚立', '傘立て'], '隠した行')]
open(sys.argv[2], 'w').write('\n'.join(out) + '\n')
