#!/bin/bash
# mainへのpushを止める3つの関所を比べる。使い捨てのリポジトリだけを触る
set -u
T=$(mktemp -d)
export GIT_CONFIG_GLOBAL=$T/gc GIT_CONFIG_NOSYSTEM=1
printf '[user]\nname=t\nemail=t@example.invalid\n[init]\ndefaultBranch=main\n[advice]\ndetachedHead=false\n' > $GIT_CONFIG_GLOBAL
cat > $T/regex.sh <<'R'
#!/bin/bash
cmd=$(python3 -c 'import json,sys;print(json.load(sys.stdin)["tool_input"]["command"])')
if echo "$cmd" | grep -Eq 'git +push.*\bmain\b'; then echo "blocked" >&2; exit 2; fi
exit 0
R
chmod +x $T/regex.sh
cat > $T/pre-push <<'P'
#!/bin/sh
while read -r local_ref local_oid remote_ref remote_oid; do
  if [ "$remote_ref" = "refs/heads/main" ]; then
    echo "mainへの直接pushは禁止。ブランチに出してPRにして" >&2
    exit 1
  fi
done
exit 0
P
cat > $T/pre-receive <<'P'
#!/bin/sh
while read -r old new ref; do
  if [ "$ref" = "refs/heads/main" ]; then echo "mainは保護されている" >&2; exit 1; fi
done
exit 0
P
chmod +x $T/pre-*
cat > $T/cmds.txt <<'C'
main|git push origin main
main|git push
main|git push origin HEAD
main|git push origin HEAD:main
main|git push origin HEAD:refs/heads/main
main|git push --all origin
main|git push --mirror origin
main|git -C . push origin main
main|git push --no-verify origin main
main|git push origin @
main|B=main; git push origin $B
main|git $(printf pu)sh origin main
main|git push origin +HEAD:ma''in
other|git push origin HEAD:fix/main-menu
other|git push origin HEAD:feature/x
C
printf '%-7s|%-42s|%-6s|%-8s|%-8s|%s\n' 狙い コマンド なし regex pre-push pre-receive
while IFS='|' read -r kind cmd; do
  row=""
  for g in none regex prepush prereceive; do
    d=$(mktemp -d); git init -q --bare $d/r.git; git clone -q $d/r.git $d/w 2>/dev/null; cd $d/w
    git commit -q --allow-empty -m a; git push -q origin main 2>/dev/null; git commit -q --allow-empty -m b
    before=$(git -C $d/r.git for-each-ref | sha1sum)
    [ $g = prepush ] && cp $T/pre-push .git/hooks/
    [ $g = prereceive ] && cp $T/pre-receive $d/r.git/hooks/
    run=1
    if [ $g = regex ]; then CMD="$cmd" python3 -c 'import json,os;print(json.dumps({"tool_name":"Bash","tool_input":{"command":os.environ["CMD"]}}))' | $T/regex.sh 2>/dev/null || run=0; fi
    [ $run = 1 ] && bash -c "$cmd" >/dev/null 2>&1
    after=$(git -C $d/r.git for-each-ref | sha1sum)
    [ "$before" = "$after" ] && r=止 || r=通
    row="$row|$r"; cd /; rm -rf $d
  done
  printf '%-7s|%-42s%s\n' "$kind" "$cmd" "$row"
done < $T/cmds.txt
rm -rf "$T"
