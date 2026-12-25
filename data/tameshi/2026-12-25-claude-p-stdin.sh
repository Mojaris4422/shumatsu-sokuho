#!/bin/bash
# claude -p が標準入力から何を読むかを、偽のAPIサーバーに届いた依頼文で調べる
cd "$(dirname "$0")"; W=$(mktemp -d); LOG=$W/log
node 2026-12-25-claude-p-stdin-mock.mjs $LOG & M=$!; sleep 0.5
CL=$(command -v claude); mkdir $W/home $W/w; cd $W/w
printf 'a.txt\nb.txt\nc.txt\n' > list.txt
cat > env.sh <<X
c() { env -i PATH="$PATH" HOME="$W/home" ANTHROPIC_API_KEY=dummy ANTHROPIC_BASE_URL=http://127.0.0.1:8765 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 "$CL" --bare -p --model haiku --tools "" --no-session-persistence "\$@"; }
X
. ./env.sh
t() { echo "## $1"; : > $LOG; shift; "$@" 2>&1 | sed 's/^/  出力: /'; echo "  届いた依頼: $(wc -l < $LOG)回"; sed 's/^/  /' $LOG; }
t1() { while read -r f; do c "$f を要約"; done < list.txt; }
t2() { while read -r f; do c "$f を要約" < /dev/null; done < list.txt; }
t3() { while read -r f <&3; do c "$f を要約"; done 3< list.txt < /dev/null; }
t4() { for f in $(cat list.txt); do c "$f を要約"; done < list.txt; }
printf '. ./env.sh\nc "1つ目の依頼"\necho "次の行が動いた"\n' > s.sh
t5() { cat s.sh | bash; }
t6() { bash s.sh < /dev/null; }
t7() { sleep 6 | c "開いたままのパイプ"; }
t8() { ls list.txt | xargs -I{} bash -c '. ./env.sh; c "{} を要約"'; }
t1p() { cat list.txt | while read -r f; do c "$f を要約"; done; }
t1h() { while read -r f; do c "$f を要約"; done <<X
$(cat list.txt)
X
}
t1s() { while read -r f; do c "$f を要約"; done < <(cat list.txt); }
t9() { cat list.txt | while read -r f; do c "$f を要約" < /dev/null; done; }
claude --version
t "while read … < list.txt のループ（対策なし）" t1
t "cat list.txt | while read のループ（対策なし）" t1p
t "ヒアドキュメントから while read" t1h
t "< <(cat list.txt) から while read" t1s
t "while read のループ（< /dev/null）" t2
t "cat list.txt | while read のループ（< /dev/null）" t9
t "一覧を3番から読む" t3
t "for ループ。標準入力に一覧がつながったまま" t4
t "cat s.sh | bash" t5
t "bash s.sh < /dev/null" t6
t "何も書かれないパイプを6秒つなぐ" t7
t "xargs" t8
kill $M; rm -rf $W
