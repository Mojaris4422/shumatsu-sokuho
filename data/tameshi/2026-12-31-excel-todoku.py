"""Excelの表をAIに渡す前に、よく使われる読み方で何が残るかを見る。
作る:   python3 2026-12-31-excel-todoku.py tsukuru <フォルダ>
読む:   python3 2026-12-31-excel-todoku.py yomu <表.xlsx>
あぶない所を並べる: python3 2026-12-31-excel-todoku.py miru <表.xlsx>
要るもの: xlsxwriter, openpyxl, pandas, markitdown, LibreOffice, pdftotext
"""
import sys, os, subprocess, tempfile, zipfile, re, csv, glob

def tsukuru(d):
    import xlsxwriter
    os.makedirs(d, exist_ok=True)
    # 印を全部のせた1枚（読み方を比べる用）
    for naosu in (False, True):
        wb = xlsxwriter.Workbook(f"{d}/{'naoshita' if naosu else 'shirushi'}.xlsx")
        ws = wb.add_worksheet('発注')
        f = lambda **k: wb.add_format(k)
        yen = f(num_format='#,##0'); st = f(font_strikeout=True); sty = f(font_strikeout=True, num_format='#,##0')
        ki = f(bg_color='#FFFF00', num_format='#,##0')
        head = ['区分', '品番', '品名', '金額', '割引率'] + (['状態'] if naosu else [])
        for c, h in enumerate(head): ws.write(0, c, h)
        rows = [('盤', 123, '制御盤A', 410000, .1, ''), ('盤', 124, '制御盤B', 520000, 0, '取り消し'),
                ('盤', 125, '端子台', 31000, 0, '金額は未確定'), ('線', 7, 'ケーブル', 86000, .125, '正しくは68000円'),
                ('線', 8, 'ダクト', 27000, 0, '隠した行'), ('線', 9, 'ラベル', 4000, 0, '')]
        code = f(num_format='00000'); pct = f(num_format='0%')
        for i, (k, b, n, y, w, j) in enumerate(rows, 1):
            if naosu:
                ws.write(i, 0, k); ws.write_string(i, 1, f'{b:05d}'); ws.write(i, 2, n); ws.write(i, 3, y, yen); ws.write(i, 4, w, f(num_format='0.0%')); ws.write(i, 5, j)
                continue
            s = j == '取り消し'
            ws.write(i, 1, b, code); ws.write(i, 2, n, st if s else None)
            ws.write(i, 3, y, sty if s else ki if '未確定' in j else yen); ws.write(i, 4, w, pct)
        if naosu:
            ws.write(8, 0, '注意：税抜き。前の値段から直したもの：端子台 28000円 → 31000円。予算（千円）'); ws.write(8, 3, 1235)
        else:
            ws.merge_range(1, 0, 3, 0, '盤'); ws.merge_range(4, 0, 6, 0, '線')
            ws.write_comment(4, 3, '正しくは68000円')
            ws.set_row(5, None, None, {'hidden': True})
            ws.write(8, 0, '予算（千円）'); ws.write(8, 3, 1234567, f(num_format='#,##0,'))
            ws.write_rich_string(9, 0, '端子台 ', f(font_strikeout=True), '28000円', ' 31000円')
            ws.insert_textbox(1, 6, '金額は税抜き。黄色は未確定')
            h = wb.add_worksheet('旧単価'); h.write(0, 0, '旧単価の控え'); h.hide()
        wb.close()

def soffice(p, fmt, out):
    subprocess.run(['soffice', '--headless', '--convert-to', fmt, '--outdir', out, p], capture_output=True, timeout=120)

def yomu(p):
    import pandas as pd, openpyxl
    from markitdown import MarkItDown
    print('## pandas（read_excel、全シート）')
    for n, df in pd.read_excel(p, sheet_name=None).items(): print(f'[{n}]'); print(df.to_csv(index=False))
    print('## openpyxl（値だけ）')
    for ws in openpyxl.load_workbook(p, data_only=True):
        print(f'[{ws.title}]')
        for r in ws.iter_rows(values_only=True): print(r)
    print('## markitdown'); print(MarkItDown().convert(p).text_content)
    with tempfile.TemporaryDirectory() as t:
        soffice(p, 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,true,false,false,false,-1', t)
        for q in sorted(glob.glob(t + '/*.csv')): print('## LibreOffice CSV', os.path.basename(q)); print(open(q).read())
        soffice(p, 'pdf', t)
        for q in glob.glob(t + '/*.pdf'): print('## PDFにしてpdftotext'); print(subprocess.run(['pdftotext', '-layout', q, '-'], capture_output=True, text=True).stdout)

def miru(p):
    """文字だけを取り出すと落ちるものを並べる"""
    import openpyxl
    from openpyxl.cell.rich_text import CellRichText
    n = 0
    def deru(*a):
        nonlocal n; n += 1; print(*a)
    for ws in openpyxl.load_workbook(p, rich_text=True):
        if ws.sheet_state != 'visible': deru(f'{ws.title}: 隠したシート')
        if ws.auto_filter.ref: deru(f'{ws.title}: 絞りこみ {ws.auto_filter.ref}')
        for k, d in ws.row_dimensions.items():
            if d.hidden: deru(f'{ws.title} {k}行: 隠した行', [c.value for c in ws[k]])
        for k, d in ws.column_dimensions.items():
            if d.hidden: deru(f'{ws.title} {k}列: 隠した列')
        for m in ws.merged_cells.ranges: deru(f'{ws.title} {m}: 結合したセル')
        for r in ws.iter_rows():
            for c in r:
                w = f'{ws.title} {c.coordinate} {c.value!s}:'
                if c.comment: deru(w, 'コメント', c.comment.text)
                if c.value is None: continue
                if c.font and c.font.strike: deru(w, '取り消し線')
                if isinstance(c.value, CellRichText) and any(getattr(x, 'font', None) and x.font.strike for x in c.value): deru(w, '一部に取り消し線')
                if c.fill and c.fill.fill_type: deru(w, '塗りつぶし', c.fill.fgColor.rgb if c.fill.fgColor.type == 'rgb' else '（テーマの色）')
                nf = c.number_format
                if re.search(r'[0#],+(?![0#])', nf) or re.fullmatch('0{2,}', nf): deru(w, '見た目と中身の数が違う書式', nf)
    z = zipfile.ZipFile(p)
    for q in z.namelist():
        if q.startswith('xl/drawings/') and q.endswith('.xml'):
            t = ''.join(re.findall(r'<a:t[^>]*>([^<]*)</a:t>', z.read(q).decode()))
            if t: deru('テキストボックスや図形:', t)
    print(f'{n}か所')

if __name__ == '__main__':
    {'tsukuru': tsukuru, 'yomu': yomu, 'miru': miru}[sys.argv[1]](sys.argv[2])
