import sys, numpy as np, gguf
# 使い方: gen.py 出力 層 幅 FFN 専門家の数 使う数   （専門家0なら密なモデル。重みは乱数）
out, L, d, ff, E, K = sys.argv[1], *map(int, sys.argv[2:7])
V, H, KV = 4096, d//128, max(1, d//512)
rng = np.random.default_rng(1)
Q = gguf.GGMLQuantizationType.Q4_0
w = gguf.GGUFWriter(out, 'qwen3moe' if E else 'qwen3', use_temp_file=False)
w.add_block_count(L); w.add_context_length(4096); w.add_embedding_length(d)
w.add_feed_forward_length(ff*K if E else ff); w.add_head_count(H); w.add_head_count_kv(KV)
w.add_key_length(128); w.add_value_length(128); w.add_layer_norm_rms_eps(1e-6); w.add_rope_freq_base(1e6)
w.add_vocab_size(V); w.add_tokenizer_model('no_vocab'); w.add_file_type(2)
if E: w.add_expert_count(E); w.add_expert_used_count(K); w.add_expert_feed_forward_length(ff)
F32 = len(sys.argv) > 7 and sys.argv[7] == 'f32'   # 最後に f32 と付けると32ビットの重み
def q4(name, *shape):
    if F32:
        a = rng.standard_normal(shape, np.float32)/np.float32(np.sqrt(shape[-1])); w.add_tensor(name, a); return a.size*4
    return q4_(name, *shape)
def q4_(name, *shape):                       # Q4_0: 32個ごとに f16の倍率 + 4ビット×32
    n = int(np.prod(shape))//32
    a = np.empty((n,18), np.uint8)
    a[:, 2:] = np.frombuffer(rng.bytes(n*16), np.uint8).reshape(n,16)
    a[:, :2] = np.frombuffer(np.float16(1/(4.6*np.sqrt(shape[-1]))).tobytes(), np.uint8)
    w.add_tensor(name, a.reshape(*shape[:-1], shape[-1]//32*18), raw_dtype=Q); return n*18
def f(name, a): w.add_tensor(name, a.astype(np.float32)); return a.size*4
act = tot = 0
tot += q4('token_embd.weight', V, d)
o = q4('output.weight', V, d); act += o; tot += o
f('output_norm.weight', np.ones(d))
for i in range(L):
    b = f'blk.{i}.'
    for n in ('attn_norm','ffn_norm'): f(b+n+'.weight', np.ones(d))
    for n in ('attn_q_norm','attn_k_norm'): f(b+n+'.weight', np.ones(128))
    s = q4(b+'attn_q.weight',H*128,d)+q4(b+'attn_k.weight',KV*128,d)+q4(b+'attn_v.weight',KV*128,d)+q4(b+'attn_output.weight',d,H*128)
    act += s; tot += s
    if E:
        s = f(b+'ffn_gate_inp.weight', rng.standard_normal((E,d))); act += s; tot += s
        s = sum(q4(b+f'ffn_{n}_exps.weight',E,*sh) for n,sh in (('gate',(ff,d)),('down',(d,ff)),('up',(ff,d))))
        act += s*K//E; tot += s
    else:
        s = sum(q4(b+f'ffn_{n}.weight',*sh) for n,sh in (('gate',(ff,d)),('down',(d,ff)),('up',(ff,d)))); act += s; tot += s
w.write_header_to_file(); w.write_kv_data_to_file(); w.write_tensors_to_file(); w.close()
print(f'{out.split("/")[-1]}\t{act/1e6:.0f}\t{tot/1e6:.0f}')
