// Knowledge graph for "LLM from Scratch" — based on Giles Thomas's series
// https://www.gilesthomas.com/llm-from-scratch
// Series walks through Sebastian Raschka's "Build a Large Language Model (from Scratch)"

var GRAPH_DATA = window.GRAPH_DATA = {
  meta: {
    title: "LLM from Scratch — Concept Graph",
    subtitle: "An interactive map of how large language models work",
    source: "Based on Giles Thomas's 'Writing an LLM from scratch' series",
    sourceUrl: "https://www.gilesthomas.com/llm-from-scratch",
    book: "Sebastian Raschka — Build a Large Language Model (from Scratch)",
    license: "Educational synthesis; original posts CC BY 4.0",
  },

  categories: {
    foundations: { id: "foundations", name: "Foundations", color: "#60a5fa", order: 1 },
    attention:   { id: "attention",   name: "Attention",   color: "#a78bfa", order: 2 },
    block:       { id: "block",       name: "Transformer Block", color: "#34d399", order: 3 },
    output:      { id: "output",      name: "Output & Loss", color: "#fbbf24", order: 4 },
    training:    { id: "training",    name: "Training",    color: "#f472b6", order: 5 },
    finetune:    { id: "finetune",    name: "Fine-tuning", color: "#fb923c", order: 6 },
    practice:    { id: "practice",    name: "Scaling & Practice", color: "#94a3b8", order: 7 },
  },

  nodes: [
    // ── FOUNDATIONS ──────────────────────────────────────────────
    {
      id: "llm",
      label: "Large Language Model",
      short: "LLM",
      category: "foundations",
      stage: 0,
      summary: "A neural network trained to predict the next token in a sequence. Modern LLMs are usually decoder-only transformers (GPT-style).",
      content: `A **Large Language Model (LLM)** is a neural network trained on massive text corpora to model language — typically by predicting the next token given previous ones.

### Key points
- LLMs need not be transformers, and transformers need not be GPTs — but in practice the dominant design is a **decoder-only transformer**.
- Training is expensive: GPT-3 was trained on ~300 billion tokens.
- The model never “sees” raw text: everything is tokens → embeddings → layers → logits.

### Mental model
Think of an LLM as a machine that, given a sequence of tokens, repeatedly answers: *“What comes next?”* Chaining those answers produces generation.

### Historical roots
The original transformer (Vaswani et al., 2017) was built for **machine translation** with an **encoder** (input language → embedding of meaning) and a **decoder** (embedding + previous outputs → next token). Later work found:
- **Encoder-only** models (e.g. BERT) excel at classification and fill-in-the-blank.
- **Decoder-only** models (GPT family) excel at open-ended generation via next-token prediction.`,
      sources: [
        { part: 1, title: "Understanding large language models", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-1" }
      ],
      keyIdeas: ["Next-token prediction", "Decoder-only GPT architecture", "Transformers dominate practice"]
    },
    {
      id: "transformer",
      label: "Transformer Architecture",
      short: "Transformer",
      category: "foundations",
      stage: 0,
      summary: "The neural architecture behind modern LLMs: stacked blocks of attention + feed-forward networks with residual connections.",
      content: `The **transformer** is the architecture that made modern LLMs practical. It replaces sequential RNNs with **parallel attention** over the whole sequence (subject to causal masks in GPTs).

### Original design (encoder–decoder)
1. **Encoder**: input text → rich embedding of meaning.
2. **Decoder**: uses that embedding + previously generated tokens to emit the next token one-by-one.
3. Both sides use **self-attention** so each token can “look at” relevant others.

### Why stack many layers?
Each multi-head attention + feed-forward block produces context vectors of the same shape as its inputs. You can feed those into another block. Like a CNN (edges → shapes → faces), early layers capture low-level patterns; deeper layers build richer representations.

GPT-2 small uses **12 layers**; GPT-3 used **96**.`,
      sources: [
        { part: 1, title: "Understanding large language models", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-1" },
        { part: 13, title: "Attention heads are dumb", url: "https://www.gilesthomas.com/2025/05/llm-from-scratch-13-taking-stock-part-1-attention-heads-are-dumb" }
      ],
      keyIdeas: ["Encoder vs decoder", "Stacked layers = hierarchical meaning", "Attention replaces fixed bottlenecks"]
    },
    {
      id: "tokenization",
      label: "Tokenization",
      short: "Tokens",
      category: "foundations",
      stage: 1,
      summary: "Convert raw text into a sequence of integer token IDs the model can process.",
      content: `LLMs cannot process raw characters or words directly. **Tokenization** maps text → a list of integer IDs from a fixed vocabulary.

### Simple approach (pedagogical)
1. Split text into words and punctuation.
2. Assign each unique string an ID.
3. Encode/decode with that map; unknown words become \`<|unk|>\`.

Problems: huge vocabularies, brittle on rare/new words, special-token injection risks.

### Byte Pair Encoding (BPE)
Modern tokenizers (e.g. OpenAI’s **tiktoken**) learn subword units:
- Start from characters/bytes.
- Iteratively merge the most frequent adjacent pairs.
- Result: common words are single tokens; rare words split into pieces.
- No true “unknown” words if you go down to bytes.

GPT-2 vocabulary size: **50,257** tokens.`,
      sources: [
        { part: 2, title: "Embeddings and tokenisation", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-2" }
      ],
      keyIdeas: ["Text → integer IDs", "BPE subwords", "Special tokens carefully handled"]
    },
    {
      id: "embeddings",
      label: "Token Embeddings",
      short: "Token Emb.",
      category: "foundations",
      stage: 1,
      summary: "Learned dense vectors that represent each token’s meaning in a continuous space.",
      content: `Token IDs are discrete labels. Neural nets need continuous vectors. An **embedding table** maps each token ID to a dense vector of size \`d_model\` (768 for GPT-2 small; 12,288 for GPT-3).

### Why not raw IDs?
Token 123 vs 124 has no “halfway” meaning. Continuous embeddings let the network learn that “king” and “queen” are related.

### Equivalence to one-hot × matrix
Feeding a one-hot vector through a linear layer is the same as looking up a row of the embedding matrix. So embeddings are a trainable input projection from **vocab space** → **embedding space**.

### Classic intuition (Word2Vec)
\`king − man + woman ≈ queen\` — arithmetic in embedding space can encode analogies (and biases).

### Trained with the model
LLM embeddings are **not** frozen Word2Vec; they are trained end-to-end with the rest of the network.`,
      sources: [
        { part: 2, title: "Embeddings and tokenisation", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-2" },
        { part: 3, title: "Data + token & position embeddings", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-3" }
      ],
      keyIdeas: ["Lookup table = linear layer on one-hots", "d_model dimensions", "Trained end-to-end"]
    },
    {
      id: "position-embeddings",
      label: "Position Embeddings",
      short: "Pos. Emb.",
      category: "foundations",
      stage: 1,
      summary: "Extra vectors added so the model knows token order — attention alone is permutation-blind.",
      content: `Self-attention has **no inherent notion of order**. The two “the”s in *“The cat ate the Christmas turkey”* would be treated identically without position information.

### Solution in GPT-2 style models
Maintain a second embedding table of size \`context_length × d_model\`. For position *i*, look up that vector and **add** it element-wise to the token embedding:

\`\`\`
input_embedding[i] = token_embedding[token_i] + position_embedding[i]
\`\`\`

These position embeddings are also **learned** during training (absolute positional embeddings). Other models use sinusoidal encodings or relative/RoPE schemes.

### Input embeddings
The sum is what the first transformer block actually sees.`,
      sources: [
        { part: 3, title: "Data + token & position embeddings", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-3" }
      ],
      keyIdeas: ["Attention is order-blind", "Add token + position vectors", "Learned absolute positions in GPT-2"]
    },
    {
      id: "dataset-window",
      label: "Sliding-Window Dataset",
      short: "Dataset",
      category: "foundations",
      stage: 1,
      summary: "How text is chopped into input/target pairs for next-token training.",
      content: `To train next-token prediction, raw documents become tensors of inputs and targets.

### Shifted targets
For input tokens \`[t0, t1, t2, t3]\`, targets are \`[t1, t2, t3, t4]\` — every position predicts the *next* token. One forward pass yields many training signals.

### Sliding window parameters
- **max_length** (context length): how many tokens per example.
- **stride**: how far to advance the window. Stride = max_length means no overlap; smaller stride means more overlapping samples (risk of overfitting if overdone).

### Batches
Multiple sequences are stacked into a batch for GPU efficiency. Larger batches → smoother gradient estimates but more VRAM.`,
      sources: [
        { part: 3, title: "Data + token & position embeddings", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-3" },
        { part: 11, title: "Batches", url: "https://www.gilesthomas.com/2025/04/llm-from-scratch-11-batches" }
      ],
      keyIdeas: ["Input → shifted targets", "stride vs max_length", "Batching for efficiency"]
    },

    // ── ATTENTION ────────────────────────────────────────────────
    {
      id: "self-attention",
      label: "Self-Attention",
      short: "Self-Attn",
      category: "attention",
      stage: 2,
      summary: "For each token, compute how much to attend to every other token and mix their representations into a context vector.",
      content: `**Self-attention** lets every token build a **context vector** that blends information from other tokens in the sequence — e.g. “cat” can pull in “fat” and “sat”.

### Pipeline (per token)
1. Compute **attention scores** vs all tokens (including itself).
2. Softmax → **attention weights** (sum to 1).
3. Weighted sum of value vectors → **context vector**.

### Why it matters
Earlier seq2seq RNNs compressed the whole input into one fixed-length hidden state (**bottleneck**). Attention keeps a representation whose size **grows with sequence length** — no fixed bottle.

### History note
Attention first appeared so decoders could look back at encoder states; **self**-attention applies the same idea within one sequence.`,
      sources: [
        { part: 4, title: "History of attention", url: "https://www.gilesthomas.com/2024/12/llm-from-scratch-4" },
        { part: 5, title: "More on self-attention", url: "https://www.gilesthomas.com/2025/01/llm-from-scratch-5-self-attention" },
        { part: 6, title: "Coding non-trainable self-attention", url: "https://www.gilesthomas.com/2025/01/llm-from-scratch-6-coding-self-attention-part-1" },
        { part: 7, title: "Wrapping up non-trainable attention", url: "https://www.gilesthomas.com/2025/02/llm-from-scratch-7-coding-self-attention-part-2" }
      ],
      keyIdeas: ["Scores → softmax weights → context vectors", "Solves fixed-length bottleneck", "Per-token mixing of the sequence"]
    },
    {
      id: "qkv",
      label: "Query, Key, Value",
      short: "Q / K / V",
      category: "attention",
      stage: 2,
      summary: "Three learned projections: query = what I'm looking for, key = what I am, value = what I contribute.",
      content: `Trainable self-attention uses three matrices: **Wq**, **Wk**, **Wv**. Each projects input embeddings from dimension *d* into a space of size *c* (often *c = d* or *d / num_heads*).

### The matching story
- **Query** (x · Wq): “what this token is looking for.”
- **Key** (x · Wk): “what this token is / offers for matching.”
- **Value** (x · Wv): “what content to mix in if attended to.”

Attention score between tokens *m* and *p*:
\`\`\`
score(m, p) = (x_m Wq) · (x_p Wk) / √c
\`\`\`
Then softmax → weights; context = weighted sum of value vectors.

### Why “dumb” heads still work
A single head is a simple matcher: *when I see X, look for Y*. Multi-head + many layers compose those dumb matchers into rich understanding. Query/key spaces can be “low-resolution” match spaces; value space stays rich.

### Matrix form (whole sequence X)
\`\`\`
Q = X Wq,  K = X Wk,  V = X Wv
Ω = Q Kᵀ
A = softmax(Ω / √c)
C = A V
\`\`\`
Five multiplies + a transpose for the whole sequence.`,
      sources: [
        { part: 8, title: "Trainable self-attention", url: "https://www.gilesthomas.com/2025/03/llm-from-scratch-8-trainable-self-attention" },
        { part: 13, title: "Attention heads are dumb", url: "https://www.gilesthomas.com/2025/05/llm-from-scratch-13-taking-stock-part-1-attention-heads-are-dumb" }
      ],
      keyIdeas: ["Query = looking for", "Key = what I am", "Value = content to mix", "Scaled dot-product"]
    },
    {
      id: "scaled-dot-product",
      label: "Scaled Dot-Product Attention",
      short: "Scaled DP",
      category: "attention",
      stage: 2,
      summary: "Dot product of queries and keys, divided by √d_k, then softmax — the core attention formula.",
      content: `**Scaled dot-product attention** is the concrete formula behind self-attention:

\`\`\`
Attention(Q, K, V) = softmax(Q Kᵀ / √d_k) V
\`\`\`

### Why scale by √d_k?
Dot products grow with dimension. Large scores push softmax into a region with tiny gradients. Dividing by √d_k keeps magnitudes well-behaved for training.

### Softmax
Converts scores to a probability distribution over tokens (weights sum to 1 per query row).`,
      sources: [
        { part: 8, title: "Trainable self-attention", url: "https://www.gilesthomas.com/2025/03/llm-from-scratch-8-trainable-self-attention" }
      ],
      keyIdeas: ["QKᵀ / √d_k", "Softmax weights", "Stable gradients"]
    },
    {
      id: "causal-attention",
      label: "Causal (Masked) Attention",
      short: "Causal Attn",
      category: "attention",
      stage: 2,
      summary: "Mask future tokens so each position only attends to itself and the past — required for autoregressive generation.",
      content: `**Causal attention** means: when predicting at position *i*, you must not look at tokens *i+1, i+2, …*. Causes cannot come after effects.

### Why
At training time we process the whole sequence at once for efficiency, but we must still mimic left-to-right generation. Without the mask, the model would “cheat” by seeing the answer.

### How (efficient version)
1. Compute attention scores Ω = Q Kᵀ.
2. Set future positions to **−∞** with an upper-triangular mask (\`torch.triu\`, diagonal=1).
3. Softmax: e^{−∞} = 0, so future weights become exactly zero. No second renormalization needed.

### Why −∞ not 0?
Softmax of 0 is still positive. Only −∞ becomes a true zero after softmax.

### Production note
Textbook implementations still compute full matrices. Real systems use FlashAttention / triangular kernels to skip wasted work.`,
      sources: [
        { part: 9, title: "Causal attention", url: "https://www.gilesthomas.com/2025/03/llm-from-scratch-9-causal-attention" }
      ],
      keyIdeas: ["No looking at the future", "Mask scores with −∞", "Enables parallel training of autoregressive models"]
    },
    {
      id: "multi-head",
      label: "Multi-Head Attention",
      short: "MHA",
      category: "attention",
      stage: 2,
      summary: "Run several attention heads in parallel; each can learn a different matching pattern, then concatenate and project.",
      content: `One attention head learns one style of matching. **Multi-head attention** runs *h* heads in parallel so they can specialize (e.g. article↔noun, subject↔verb, long-range coreference — though real heads learn abstract patterns).

### Implementation idea (GPT-2 style)
- Project Q/K/V once to full \`d_out\`, then **reshape/split** into *h* heads of size \`d_out / h\`.
- Attention per head in parallel via batched matmuls.
- Concatenate head outputs and apply an output linear layer.

### Parameter layout
Wq/Wk/Wv are wide matrices: columns are side-by-side stripes for each head. \`view\` + \`transpose\` turn that into a heads dimension for batched math.

### Why heads are “dumb” alone
A single head is a simple pattern matcher. **Multi-head × deep stacks** compose those matchers into sophisticated context vectors.`,
      sources: [
        { part: 12, title: "Multi-head attention", url: "https://www.gilesthomas.com/2025/04/llm-from-scratch-12-multi-head-attention" },
        { part: 13, title: "Attention heads are dumb", url: "https://www.gilesthomas.com/2025/05/llm-from-scratch-13-taking-stock-part-1-attention-heads-are-dumb" }
      ],
      keyIdeas: ["Parallel specialized matchers", "Split d_model across heads", "Concat + output projection"]
    },
    {
      id: "attention-complexity",
      label: "Attention Complexity",
      short: "O(n²)",
      category: "attention",
      stage: 2,
      summary: "Standard self-attention is quadratic in sequence length — the main limit on context windows.",
      content: `Attention scores form an *n × n* matrix for sequence length *n*. Memory and compute scale as **O(n²)** in context length (plus linear terms in model width).

### Practical consequences
- Context length is limited by VRAM and latency.
- Long-context research (sparse attention, FlashAttention, linear attention, sliding windows, etc.) attacks this cost.
- Understanding the quadratic bottleneck is essential for scaling.

### Intuition
Every token compares itself to every other (allowed) token. Double the context → roughly 4× the attention work.`,
      sources: [
        { part: 14, title: "Complexity of self-attention at scale", url: "https://www.gilesthomas.com/2025/05/llm-from-scratch-14-taking-stock-part-2-the-complexity-of-self-attention-at-scale" }
      ],
      keyIdeas: ["O(n²) memory & compute", "Limits context windows", "Motivation for efficient attention"]
    },

    // ── TRANSFORMER BLOCK ────────────────────────────────────────
    {
      id: "layer-norm",
      label: "Layer Normalization",
      short: "LayerNorm",
      category: "block",
      stage: 3,
      summary: "Normalize each token’s vector to mean 0 and variance 1 (then scale & shift) for stable deep training.",
      content: `**Layer normalization** re-centers and re-scales each token’s activation vector independently:

1. Subtract the mean → mean 0.
2. Divide by standard deviation → variance 1.
3. Multiply by learned **γ** (scale) and add learned **β** (shift).

### Why
Deep stacks amplify or kill signals (**exploding / vanishing gradients**). Norm keeps activations on a consistent scale — like leveling audio signals before mixing.

### Audio metaphor
Remove DC bias (mean → 0) and set roughly consistent volume (variance → 1) so later layers can “mix” fairly.

### Pre-norm vs post-norm
GPT-2-style blocks often apply LayerNorm **before** attention/FFN (pre-norm), with residuals around the sublayers.`,
      sources: [
        { part: 16, title: "Layer normalisation", url: "https://www.gilesthomas.com/2025/07/llm-from-scratch-16-layer-normalisation" }
      ],
      keyIdeas: ["Mean 0, variance 1 per token", "Learned scale & shift", "Stabilizes deep training"]
    },
    {
      id: "feed-forward",
      label: "Feed-Forward Network",
      short: "FFN / MLP",
      category: "block",
      stage: 3,
      summary: "Per-token MLP that expands, applies nonlinearity (GELU), and projects back — where much of the 'thinking' happens.",
      content: `After attention gathers “what to think about,” the **feed-forward network (FFN)** processes each context vector **independently**:

1. Linear expand: \`d_model → 4 × d_model\` (e.g. 768 → 3072).
2. **GELU** activation (smooth ReLU-like; better gradients than ReLU’s hard zero region).
3. Linear project back: \`4 × d_model → d_model\`.

### Attention gathers; FFN thinks
Attention mixes information across tokens. The FFN is a position-wise pattern-matcher / knowledge store — often holding more parameters than attention.

### Parameter count (GPT-2 small style)
- Attention (Q,K,V + out): ~4 × 768²
- FFN: ~8 × 768²  
→ **~2× more params in FFN than attention** per layer.

### Mental model
Without the FFN, the model can build rich contextual representations but struggles to *compute* with them for next-token prediction.`,
      sources: [
        { part: 17, title: "The feed-forward network", url: "https://www.gilesthomas.com/2025/08/llm-from-scratch-17-the-feed-forward-network" }
      ],
      keyIdeas: ["Expand → GELU → project", "Per-token (no cross-talk)", "Often more params than attention"]
    },
    {
      id: "residuals",
      label: "Residual Connections",
      short: "Residuals",
      category: "block",
      stage: 3,
      summary: "Add the sublayer input back to its output — layers learn refinements ('commentary') on a preserved base.",
      content: `**Residual (shortcut) connections** add a sublayer’s input to its output:

\`\`\`
x ← x + Sublayer(Norm(x))
\`\`\`

### More than a gradient trick
They help gradients flow, but they also **change the meaning** of representations: each layer adds a **delta** (commentary) on top of a preserved core rather than replacing it.

### Talmud metaphor (from the series)
Like a page of Talmud: the core text (Mishna) stays in the center; successive commentaries accumulate around it. Layer 1 adds notes; layer 2 comments on that; … until the final representation is richly annotated.

### In a transformer block
Typically **two** residual paths:
1. Around multi-head attention.
2. Around the feed-forward network.

Each block thus adds two layers of “commentary.”`,
      sources: [
        { part: 18, title: "Residuals, shortcuts, and the Talmud", url: "https://www.gilesthomas.com/2025/08/llm-from-scratch-18-residuals-shortcut-connections-and-the-talmud" }
      ],
      keyIdeas: ["x + Sublayer(x)", "Learn refinements not replacements", "Helps gradients as a side effect"]
    },
    {
      id: "dropout",
      label: "Dropout",
      short: "Dropout",
      category: "block",
      stage: 3,
      summary: "Randomly zero activations during training so knowledge is distributed, not concentrated in fragile paths.",
      content: `**Dropout** randomly sets a fraction of activations to zero during training (then scales remaining ones). At inference, dropout is off.

### Why
Forces the network to spread knowledge across many units rather than relying on a few brittle pathways → better generalization.

### Where in GPT-style models
Applied to attention weights and after residual sublayers (exact placement varies by implementation).

### Training tip from the series
For large-scale base model training, **removing dropout** sometimes *improved* test loss — classic regularization can be too strong when data is huge.`,
      sources: [
        { part: 10, title: "Dropout", url: "https://www.gilesthomas.com/2025/03/llm-from-scratch-10-dropout" },
        { part: "32c", title: "Interventions: removing dropout", url: "https://www.gilesthomas.com/2026/02/llm-from-scratch-32c-interventions-removing-dropout" }
      ],
      keyIdeas: ["Random zeroing at train time", "Spreads knowledge", "May hurt when data is abundant"]
    },
    {
      id: "transformer-block",
      label: "Transformer Block",
      short: "Block",
      category: "block",
      stage: 3,
      summary: "One full layer: Norm → MHA → residual, then Norm → FFN → residual. Stack many of these.",
      content: `A **transformer block** (decoder-only / GPT style) is the repeated unit of the model:

\`\`\`
# Attention sublayer
residual = x
x = LayerNorm(x)
x = MultiHeadAttention(x)   # causal
x = Dropout(x)
x = x + residual

# Feed-forward sublayer
residual = x
x = LayerNorm(x)
x = FeedForward(x)          # expand → GELU → project
x = Dropout(x)
x = x + residual
\`\`\`

Stack *N* of these (12 for GPT-2 small). Depth builds hierarchical context; width (*d_model*, heads) builds capacity per layer.

### After the last block
Final LayerNorm → linear **output head** → logits over vocabulary.`,
      sources: [
        { part: 19, title: "Wrapping up Chapter 4", url: "https://www.gilesthomas.com/2025/08/llm-from-scratch-19-wrapping-up-chapter-4" }
      ],
      keyIdeas: ["Norm → Attn → +residual", "Norm → FFN → +residual", "Stack N identical blocks"]
    },

    // ── OUTPUT & LOSS ────────────────────────────────────────────
    {
      id: "logits",
      label: "Logits & Output Head",
      short: "Logits",
      category: "output",
      stage: 4,
      summary: "A linear layer projects final context vectors into vocabulary space — raw scores for each possible next token.",
      content: `After the last transformer block, each position has a rich context vector. The **output head** is a single linear layer (no bias in the book’s GPT-2 style):

\`\`\`
logits = context_vectors @ W_out   # shape: [batch, seq, vocab_size]
\`\`\`

### Why so simple?
If W_out is (tied to) the **transpose of the embedding matrix**, this is like projecting from embedding space back toward vocab space — nearest token directions become high scores.

### Softmax at decode / loss time
Logits are unnormalized. Softmax turns them into a probability distribution over the vocabulary. For generation you sample or take argmax; for training you use cross-entropy on the logits directly.

### Weight tying
GPT-2 reuses embedding weights as the output projection (shared parameters). Modern practice sometimes unties them.`,
      sources: [
        { part: 15, title: "From context vectors to logits", url: "https://www.gilesthomas.com/2025/05/llm-from-scratch-15-from-context-vectors-to-logits" },
        { part: "32g", title: "Interventions: weight tying", url: "https://www.gilesthomas.com/2026/03/llm-from-scratch-32g-interventions-weight-tying" }
      ],
      keyIdeas: ["Linear map to vocab_size", "Softmax → probabilities", "Optional weight tying with embeddings"]
    },
    {
      id: "cross-entropy",
      label: "Cross-Entropy Loss",
      short: "CE Loss",
      category: "output",
      stage: 4,
      summary: "Loss = −log(p_correct). Average over all positions and batch items. Drives gradient descent.",
      content: `Training needs a scalar **loss**: how wrong are the predicted next tokens?

### Formula (per position)
If the model assigns probability *p* to the true next token:
\`\`\`
L = −log(p)
\`\`\`
- Perfect prediction (*p* → 1): *L* → 0
- Confident and wrong (*p* → 0): *L* → ∞

### Over a batch
Average *L* over all *batch × sequence* positions. Prefix positions all contribute — one sequence of length *n* gives *n* training signals.

### Why not compare full distributions?
You only need the probability of the correct class. Softmax already couples all logits (they sum to 1), so boosting the correct token automatically suppresses others.

### PyTorch
\`F.cross_entropy\` takes **raw logits** (applies log-softmax internally) and integer target IDs.`,
      sources: [
        { part: 20, title: "Cross entropy loss", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-20-starting-training-cross-entropy-loss" }
      ],
      keyIdeas: ["−log p_correct", "Average over positions", "Built on softmax probabilities"]
    },
    {
      id: "perplexity",
      label: "Perplexity",
      short: "PPL",
      category: "output",
      stage: 4,
      summary: "exp(cross-entropy) — an interpretable measure of how 'surprised' the model is by the data.",
      content: `**Perplexity** is:
\`\`\`
PPL = exp(average cross-entropy loss)
\`\`\`

### Intuition
If the model’s average probability for the correct token is *p*, perplexity is about *1/p*. PPL = 100 means the model is as confused as if it were choosing uniformly among 100 options.

### Usage
- Report alongside loss for human-readable tracking.
- Lower is better; comparable only under the same tokenizer/dataset.

### Limits
Great for language-modeling quality; weaker as a proxy for instruction-following usefulness after fine-tuning.`,
      sources: [
        { part: 21, title: "Perplexed by perplexity", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-21-perplexed-by-perplexity" }
      ],
      keyIdeas: ["PPL = e^{CE}", "Effective branching factor", "Same-tokenizer comparisons only"]
    },

    // ── TRAINING ─────────────────────────────────────────────────
    {
      id: "gradient-descent",
      label: "Gradient Descent & Backprop",
      short: "Gradients",
      category: "training",
      stage: 5,
      summary: "Compute how each parameter affects loss; step a little opposite the gradient to reduce error.",
      content: `**Gradient descent** updates every trainable weight to reduce loss:

\`\`\`
θ ← θ − η · ∂L/∂θ
\`\`\`
where *η* is the **learning rate**.

### Backpropagation
Gradients flow backward from the loss through every layer (chain rule). Deep stacks can suffer **vanishing** or **exploding** gradients — mitigated by LayerNorm, residuals, careful init, and gradient clipping.

### Optimizers
Adam/AdamW track momentum and adaptive scales per parameter — standard for transformers.`,
      sources: [
        { part: 20, title: "Starting training", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-20-starting-training-cross-entropy-loss" },
        { part: 22, title: "Finally training our LLM", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-22-finally-training-our-llm" }
      ],
      keyIdeas: ["θ − η ∇L", "Backprop through the stack", "AdamW is typical"]
    },
    {
      id: "learning-rate",
      label: "Learning Rate & Schedules",
      short: "LR",
      category: "training",
      stage: 5,
      summary: "How big each update is. Warmup + decay schedules stabilize early training and improve final loss.",
      content: `The **learning rate** controls step size. Too high → loss spikes / divergence. Too low → slow or stuck training.

### Schedules
- **Warmup**: start small, ramp up so early chaotic gradients don’t wreck weights.
- **Decay / cosine**: gradually lower LR so the model settles into a minimum.

### Finding good values
Empirically critical. The series spent significant effort sweeping LR for GPT-2-small-scale training on consumer and cloud GPUs.`,
      sources: [
        { part: "32e", title: "Interventions: the learning rate", url: "https://www.gilesthomas.com/2026/03/llm-from-scratch-32e-interventions-learning-rate" }
      ],
      keyIdeas: ["Step size hyperparameter", "Warmup + decay", "Highly sensitive"]
    },
    {
      id: "weight-decay",
      label: "Weight Decay",
      short: "Weight Decay",
      category: "training",
      stage: 5,
      summary: "L2-style penalty that shrinks weights — regularizes and interacts with AdamW.",
      content: `**Weight decay** gently pulls parameters toward zero each step (related to L2 regularization). In **AdamW** it is decoupled from the adaptive gradient update.

### Effects
- Reduces overfitting.
- Changes the effective solution the optimizer finds.
- The “right” value depends on model size, data, and other hyperparameters — worth sweeping.`,
      sources: [
        { part: "32f", title: "Interventions: weight decay", url: "https://www.gilesthomas.com/2026/03/llm-from-scratch-32f-interventions-weight-decay" }
      ],
      keyIdeas: ["Regularization toward zero", "AdamW decouples decay", "Tune empirically"]
    },
    {
      id: "grad-clip",
      label: "Gradient Clipping",
      short: "Grad Clip",
      category: "training",
      stage: 5,
      summary: "Cap gradient norms to prevent rare huge updates from destabilizing training.",
      content: `**Gradient clipping** rescales gradients when their global norm exceeds a threshold:

\`\`\`
if ‖g‖ > max_norm:
    g ← g · (max_norm / ‖g‖)
\`\`\`

### Why
Even with LayerNorm and good LR, occasional batches produce huge gradients → **loss spikes**. Clipping softens those shocks.

### Series finding
Clipping reduced loss spikes and improved final test loss for from-scratch GPT-2-small training.`,
      sources: [
        { part: "32b", title: "Interventions: gradient clipping", url: "https://www.gilesthomas.com/2026/02/llm-from-scratch-32b-interventions-gradient-clipping" }
      ],
      keyIdeas: ["Cap gradient norm", "Tames loss spikes", "Cheap insurance"]
    },
    {
      id: "batches-tensors",
      label: "Batches & Tensors",
      short: "Batches",
      category: "training",
      stage: 5,
      summary: "Process multiple sequences at once with higher-order tensors; more throughput and smoother gradients.",
      content: `A single sequence is a matrix (*n × d*). A **batch** is a 3D tensor (*b × n × d*). Attention and linear layers use **batched matrix multiplication** so the same code trains many sequences in parallel.

### Tradeoffs
- Larger *b* → better GPU utilization, less noisy gradients.
- Larger *b* → more VRAM.
- When VRAM is tight, use **gradient accumulation** to simulate large batches.`,
      sources: [
        { part: 11, title: "Batches", url: "https://www.gilesthomas.com/2025/04/llm-from-scratch-11-batches" },
        { part: "32k", title: "Gradient accumulation", url: "https://www.gilesthomas.com/2026/04/llm-from-scratch-32k-interventions-training-our-best-model-locally-gradient-accumulation" }
      ],
      keyIdeas: ["b × n × d tensors", "Smoother updates", "Accumulation mimics large batches"]
    },
    {
      id: "base-training",
      label: "Base Model Training",
      short: "Pretraining",
      category: "training",
      stage: 5,
      summary: "Train next-token prediction on large unlabeled corpora to create a base model.",
      content: `**Pretraining** (base model training) optimizes cross-entropy on huge text corpora. No instructions — just raw language modeling.

### Series milestones
- Toy training on small text (book chapter 5).
- Full **GPT-2 small**-scale train on an RTX 3090 (~48 hours).
- Multi-GPU cloud training with DDP.
- Loading OpenAI GPT-2 weights for comparison.

### Outcome
A base model that continues text / answers in a limited way, but is not yet a helpful assistant until fine-tuned.`,
      sources: [
        { part: 22, title: "Finally training our LLM", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-22-finally-training-our-llm" },
        { part: 28, title: "Training a base model on RTX 3090", url: "https://www.gilesthomas.com/2025/12/llm-from-scratch-28-training-a-base-model-from-scratch" },
        { part: 29, title: "DDP training in the cloud", url: "https://www.gilesthomas.com/2026/01/llm-from-scratch-29-ddp-training-a-base-model-in-the-cloud" }
      ],
      keyIdeas: ["Unlabeled next-token training", "Hardware-bound", "Foundation for fine-tuning"]
    },

    // ── FINE-TUNING ──────────────────────────────────────────────
    {
      id: "classification-ft",
      label: "Classification Fine-tuning",
      short: "Class. FT",
      category: "finetune",
      stage: 6,
      summary: "Replace the vocab head with a small classifier; train on labeled examples (e.g. spam detection).",
      content: `**Classification fine-tuning** turns a next-token model into a label predictor:

1. Take a pretrained base model.
2. Swap or attach a classification head (e.g. 2 classes) on the last token’s hidden state.
3. Train on labeled datasets with cross-entropy over classes.

Much cheaper than pretraining — you’re adapting existing representations.`,
      sources: [
        { part: 23, title: "Fine-tuning for classification", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-23-fine-tuning-classification" }
      ],
      keyIdeas: ["Reuse base features", "New small head", "Labeled data"]
    },
    {
      id: "instruction-ft",
      label: "Instruction Fine-tuning",
      short: "Instruct FT",
      category: "finetune",
      stage: 6,
      summary: "Train on instruction–response pairs so the base model becomes a helpful assistant.",
      content: `**Instruction fine-tuning** (supervised fine-tuning / SFT) trains the model on examples like:

\`\`\`
### Instruction: ...
### Input: ...
### Response: ...
\`\`\`

The loss is still next-token prediction, but only (or primarily) on the response tokens.

### Effect
Shifts the base model from “text continuator” toward “follows instructions.”

### Evaluation
Manual review + automated metrics + **LLM-as-a-judge**. The series found that **lower pretrain loss ≠ better instruction quality** as strongly as one might hope.`,
      sources: [
        { part: 25, title: "Instruction fine-tuning", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-25-instruction-fine-tuning" },
        { part: 26, title: "Evaluating the fine-tuned model", url: "https://www.gilesthomas.com/2025/11/llm-from-scratch-26-evaluating-the-fine-tuned-model" },
        { part: 30, title: "LLM-as-a-judge results", url: "https://www.gilesthomas.com/2026/01/llm-from-scratch-30-digging-into-llm-as-a-judge" }
      ],
      keyIdeas: ["Instruction–response format", "Still LM loss on answers", "Loss ≠ usefulness perfectly"]
    },
    {
      id: "transcript-hack",
      label: "Transcript / Prompt Hack",
      short: "Prompt Hack",
      category: "finetune",
      stage: 6,
      summary: "Even a base model can chat a bit if you format the prompt like a dialogue transcript.",
      content: `Before instruction tuning, you can sometimes get usable behavior from a **base model** by framing the prompt as a play script or chat log:

\`\`\`
User: What is 2+2?
Assistant:
\`\`\`

The model continues in the “Assistant” voice. Quality is limited compared to true instruction-tuned models, but it illustrates that “chat” is partly a **formatting and distribution** phenomenon.`,
      sources: [
        { part: 24, title: "The transcript hack", url: "https://www.gilesthomas.com/2025/10/llm-from-scratch-24-the-transcript-hack" }
      ],
      keyIdeas: ["Format as dialogue", "Base models can partially chat", "SFT still wins"]
    },

    // ── SCALING & PRACTICE ───────────────────────────────────────
    {
      id: "ddp",
      label: "Distributed Data Parallel",
      short: "DDP",
      category: "practice",
      stage: 7,
      summary: "Train across multiple GPUs: each GPU gets a data shard; gradients are synchronized.",
      content: `**DistributedDataParallel (DDP)** replicates the model on each GPU, splits the batch, and all-reduces gradients so every replica stays in sync.

### Why
A single RTX 3090 can train GPT-2 small, but multi-GPU (e.g. 8× A100) cuts wall-clock time dramatically.

### Concepts
- One process per GPU.
- Effective batch size = per-GPU batch × world size (× accumulation steps).
- Network bandwidth matters for gradient sync.`,
      sources: [
        { part: 29, title: "DDP training in the cloud", url: "https://www.gilesthomas.com/2026/01/llm-from-scratch-29-ddp-training-a-base-model-in-the-cloud" }
      ],
      keyIdeas: ["Data parallel", "Gradient all-reduce", "Larger effective batches"]
    },
    {
      id: "amp",
      label: "Mixed Precision (AMP)",
      short: "AMP",
      category: "practice",
      stage: 7,
      summary: "Train with float16/bfloat16 math where safe for speed and memory; keep sensitive ops in float32.",
      content: `**Automatic Mixed Precision (AMP)** uses lower-precision floats for most matmuls (faster, less memory) while keeping master weights / some ops in float32 for stability.

### Tradeoff explored in the series
Does AMP hurt final test loss vs full float32? Empirically often a small or negligible difference relative to the speed win — but worth measuring for your setup.`,
      sources: [
        { part: "32h", title: "Interventions: full fat float32", url: "https://www.gilesthomas.com/2026/04/llm-from-scratch-32h-interventions-full-fat-float32" }
      ],
      keyIdeas: ["fp16/bf16 speedups", "fp32 where needed", "Measure quality impact"]
    },
    {
      id: "grad-accum",
      label: "Gradient Accumulation",
      short: "Grad Accum",
      category: "practice",
      stage: 7,
      summary: "Sum gradients over several micro-batches before stepping — simulate a large batch on small GPUs.",
      content: `When the desired batch doesn’t fit in VRAM:

1. Run micro-batch 1 → backward (don’t step).
2. Run micro-batch 2 → backward (accumulate).
3. … after *k* micro-batches → optimizer step & zero grad.

Effective batch size ≈ micro_batch × k × num_gpus.

Essential for local training of stronger configurations.`,
      sources: [
        { part: "32k", title: "Gradient accumulation", url: "https://www.gilesthomas.com/2026/04/llm-from-scratch-32k-interventions-training-our-best-model-locally-gradient-accumulation" }
      ],
      keyIdeas: ["Micro-batches", "Delay optimizer.step()", "Match large-batch training"]
    },
    {
      id: "interventions",
      label: "Training Interventions",
      short: "Interventions",
      category: "practice",
      stage: 7,
      summary: "Systematic ablations: clipping, dropout off, LR, weight decay, bias, AMP, noise estimation — stack what helps.",
      content: `After a working training pipeline, the series ran a long **interventions** study on GPT-2-small-scale models:

| Intervention | Rough takeaway |
|---|---|
| Gradient clipping | Fewer spikes, better loss |
| Remove dropout | Often better test loss at this scale |
| Attention QKV bias | Little help (modern default: no bias) |
| Learning rate schedule | High impact |
| Weight decay | Needs tuning |
| Weight tying | Trade params vs quality |
| Full float32 vs AMP | Small quality delta |
| Noise study | Separate signal from run-to-run variance |

**Meta-lesson:** measure noise with repeated runs; loss improvements don’t always transfer to instruction-following quality.`,
      sources: [
        { part: "32a–32m", title: "Interventions mini-series", url: "https://www.gilesthomas.com/2026/02/llm-from-scratch-32a-interventions-baseline-model" },
        { part: "32m", title: "Interventions conclusion", url: "https://www.gilesthomas.com/2026/04/llm-from-scratch-32m-interventions-conclusion" }
      ],
      keyIdeas: ["Ablate one change at a time", "Quantify noise", "Stack winners carefully"]
    },
    {
      id: "jax-rebuild",
      label: "Reimplement in JAX",
      short: "JAX Capstone",
      category: "practice",
      stage: 7,
      summary: "Rebuild GPT-2 from notes in JAX, adding components from bigrams up and watching loss fall.",
      content: `The series capstone: reimplement the full stack in **JAX** from personal notes (no book peeking), growing from a bigram-style model to GPT-2 small:

1. Training loop first.
2. Add embeddings, attention, blocks, etc. one at a time.
3. Watch validation loss drop as each piece lands.

Confirms real understanding: if you can rebuild it, you own it.`,
      sources: [
        { part: "34a", title: "JAX training loop", url: "https://www.gilesthomas.com/2026/06/llm-from-scratch-34a-building-a-jax-training-loop-for-an-llm-training-run" },
        { part: "34b", title: "From bigrams to GPT-2 in JAX", url: "https://www.gilesthomas.com/2026/07/llm-from-scratch-34b-building-and-training-gpt-2-small-in-jax" }
      ],
      keyIdeas: ["Implement from notes", "Incremental components", "Loss as a teacher"]
    },
    {
      id: "attention-bias",
      label: "Attention Bias Terms",
      short: "QKV Bias",
      category: "practice",
      stage: 7,
      summary: "Optional bias on Q/K/V projections — modern LLMs often omit them with little downside.",
      content: `Linear layers for Q, K, V can include bias vectors. Older code sometimes defaulted to bias=True; many modern LLMs set **bias=False** for attention projections.

Empirical check in the interventions series: adding bias did not meaningfully help the GPT-2-small training setup.`,
      sources: [
        { part: "32d", title: "Interventions: adding attention bias", url: "https://www.gilesthomas.com/2026/02/llm-from-scratch-32d-interventions-adding-attention-bias" }
      ],
      keyIdeas: ["Optional on Q/K/V", "Often disabled today", "Measure before assuming"]
    },
  ],

  edges: [
    // Foundations flow
    { source: "llm", target: "transformer", relation: "implemented-as", label: "uses" },
    { source: "llm", target: "tokenization", relation: "requires", label: "needs" },
    { source: "tokenization", target: "embeddings", relation: "feeds", label: "→" },
    { source: "embeddings", target: "position-embeddings", relation: "combined-with", label: "+" },
    { source: "position-embeddings", target: "dataset-window", relation: "trained-via", label: "trained on" },
    { source: "transformer", target: "transformer-block", relation: "composed-of", label: "stacks" },

    // Into attention
    { source: "embeddings", target: "self-attention", relation: "input-to", label: "input" },
    { source: "position-embeddings", target: "self-attention", relation: "input-to", label: "input" },
    { source: "self-attention", target: "qkv", relation: "uses", label: "uses" },
    { source: "qkv", target: "scaled-dot-product", relation: "computes", label: "via" },
    { source: "scaled-dot-product", target: "causal-attention", relation: "masked-as", label: "masked" },
    { source: "causal-attention", target: "multi-head", relation: "parallelized-as", label: "× heads" },
    { source: "multi-head", target: "attention-complexity", relation: "costs", label: "O(n²)" },
    { source: "self-attention", target: "transformer", relation: "core-of", label: "core of" },

    // Block internals
    { source: "multi-head", target: "transformer-block", relation: "part-of", label: "in block" },
    { source: "layer-norm", target: "transformer-block", relation: "part-of", label: "in block" },
    { source: "feed-forward", target: "transformer-block", relation: "part-of", label: "in block" },
    { source: "residuals", target: "transformer-block", relation: "part-of", label: "in block" },
    { source: "dropout", target: "transformer-block", relation: "part-of", label: "in block" },
    { source: "multi-head", target: "layer-norm", relation: "preceded-by", label: "after norm" },
    { source: "layer-norm", target: "feed-forward", relation: "precedes", label: "then" },
    { source: "feed-forward", target: "residuals", relation: "wrapped-by", label: "+ residual" },
    { source: "multi-head", target: "residuals", relation: "wrapped-by", label: "+ residual" },
    { source: "dropout", target: "multi-head", relation: "regularizes", label: "regularizes" },
    { source: "dropout", target: "feed-forward", relation: "regularizes", label: "regularizes" },

    // Output path
    { source: "transformer-block", target: "logits", relation: "outputs-to", label: "final →" },
    { source: "embeddings", target: "logits", relation: "weight-tie", label: "weight tie" },
    { source: "logits", target: "cross-entropy", relation: "scored-by", label: "loss" },
    { source: "cross-entropy", target: "perplexity", relation: "converts-to", label: "exp(·)" },
    { source: "cross-entropy", target: "gradient-descent", relation: "drives", label: "drives" },

    // Training
    { source: "gradient-descent", target: "learning-rate", relation: "uses", label: "uses" },
    { source: "gradient-descent", target: "weight-decay", relation: "uses", label: "uses" },
    { source: "gradient-descent", target: "grad-clip", relation: "stabilized-by", label: "clip" },
    { source: "dataset-window", target: "batches-tensors", relation: "batched-as", label: "batched" },
    { source: "batches-tensors", target: "base-training", relation: "enables", label: "enables" },
    { source: "gradient-descent", target: "base-training", relation: "optimizes", label: "optimizes" },
    { source: "cross-entropy", target: "base-training", relation: "objective", label: "objective" },
    { source: "base-training", target: "classification-ft", relation: "enables", label: "then" },
    { source: "base-training", target: "instruction-ft", relation: "enables", label: "then" },
    { source: "base-training", target: "transcript-hack", relation: "allows", label: "allows" },
    { source: "instruction-ft", target: "classification-ft", relation: "related", label: "related" },

    // Practice
    { source: "base-training", target: "ddp", relation: "scaled-with", label: "scales with" },
    { source: "base-training", target: "amp", relation: "sped-up-by", label: "AMP" },
    { source: "batches-tensors", target: "grad-accum", relation: "extended-by", label: "accum" },
    { source: "base-training", target: "interventions", relation: "improved-by", label: "ablations" },
    { source: "interventions", target: "grad-clip", relation: "includes", label: "includes" },
    { source: "interventions", target: "dropout", relation: "tunes", label: "tunes" },
    { source: "interventions", target: "learning-rate", relation: "tunes", label: "tunes" },
    { source: "interventions", target: "weight-decay", relation: "tunes", label: "tunes" },
    { source: "interventions", target: "attention-bias", relation: "tests", label: "tests" },
    { source: "interventions", target: "amp", relation: "tests", label: "tests" },
    { source: "transformer", target: "jax-rebuild", relation: "reimplemented-as", label: "rebuild" },
    { source: "base-training", target: "jax-rebuild", relation: "validates", label: "validates" },
    { source: "layer-norm", target: "gradient-descent", relation: "stabilizes", label: "stabilizes" },
    { source: "residuals", target: "gradient-descent", relation: "helps", label: "helps grads" },
  ],

  pipeline: [
    { id: "p1", label: "1. Text → Tokens", nodes: ["tokenization"] },
    { id: "p2", label: "2. Embed + Position", nodes: ["embeddings", "position-embeddings"] },
    { id: "p3", label: "3. Transformer Blocks × N", nodes: ["transformer-block", "multi-head", "feed-forward", "layer-norm", "residuals"] },
    { id: "p4", label: "4. Logits → Next Token", nodes: ["logits", "cross-entropy"] },
    { id: "p5", label: "5. Train & Fine-tune", nodes: ["base-training", "instruction-ft"] },
  ],

  learningPath: [
    "llm", "transformer", "tokenization", "embeddings", "position-embeddings", "dataset-window",
    "self-attention", "qkv", "scaled-dot-product", "causal-attention", "dropout", "batches-tensors", "multi-head",
    "attention-complexity", "logits", "layer-norm", "feed-forward", "residuals", "transformer-block",
    "cross-entropy", "perplexity", "gradient-descent", "base-training",
    "classification-ft", "transcript-hack", "instruction-ft",
    "learning-rate", "weight-decay", "grad-clip", "attention-bias", "ddp", "amp", "grad-accum", "interventions", "jax-rebuild"
  ]
};
