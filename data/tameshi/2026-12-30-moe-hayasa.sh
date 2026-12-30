# 使い方: run.sh 回数 スレッド数 モデル名...   （llama-bench と bw は先に作っておく。環境は .md を見る）
R=$1; T=$2; shift 2
for r in $(seq $R); do for m in "$@"; do
 s=$(GGML_NO_BACKTRACE=1 timeout 60 ../b2/bin/llama-bench -m $m.gguf -p 0 -n 32 -t $T -r 2 -lm none -o csv 2>/dev/null | tail -1 | awk -F'","' '{print $(NF-1)}')
 echo "$r $T $m $s"; done; ./bw $T 4096 | sed "s/^/$r /"; done
