// Full lessons + quizzes for every concept in the LLM Concept Graph
// Learn in-app; progress saved to localStorage key "llm-graph-progress"

var LESSONS = window.LESSONS = {
  llm: {
    objectives: [
      "Explain what an LLM optimizes for during pretraining",
      "Distinguish encoder-only, decoder-only, and encoder–decoder designs",
      "Describe the high-level path from text to next-token prediction",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "What is an LLM?",
        body: `A **Large Language Model** is a neural network trained on enormous amounts of text so it can model the statistics of language. In practice, nearly all modern “chat” models are trained first as **next-token predictors**: given tokens so far, assign a probability to every possible next token.

That single objective is surprisingly powerful. If you can predict the next word well across books, code, web pages, and dialogue, you have internalized grammar, facts, style, and many reasoning patterns that show up in text.`,
      },
      {
        title: "Not all LLMs are GPT — but GPT-style dominates",
        body: `Three big families appear in the history of transformers:

1. **Encoder–decoder** (original Transformer, T5, BART): encoder reads the input; decoder generates the output. Natural for translation.
2. **Encoder-only** (BERT, ModernBERT): build a bidirectional representation of the whole input. Great for classification and span labeling.
3. **Decoder-only** (GPT-2/3/4, LLaMA, etc.): only the left-to-right stack. Generation is “free” by sampling next tokens.

Giles’s series follows a **decoder-only GPT-2-style** model: the same architecture OpenAI used for early GPTs, small enough to study end-to-end.`,
      },
      {
        title: "The pipeline you will learn",
        body: `Every generation step looks roughly like this:

1. **Tokenize** text → integer IDs  
2. **Embed** IDs + add **position** information  
3. Run through **N transformer blocks** (attention + feed-forward + residuals + norms)  
4. Project to **logits** over the vocabulary  
5. **Softmax** (or sampling) → next token; append and repeat  

Training uses the same forward pass, but compares predictions to true next tokens with **cross-entropy loss** and updates weights with gradient descent.

Cost scales with data and parameters. GPT-3-scale training was hundreds of billions of tokens; even a 124M GPT-2-small run is a serious hobby project on one GPU.`,
      },
      {
        title: "What “understanding” means here",
        body: `The model does not look up a dictionary definition. It learns **vector representations** and computations that make next-token prediction accurate. “Understanding” in this stack means: after many layers of attention and MLPs, the hidden state at the last position points toward good continuations.

Later lessons unpack each piece so that stack stops being magic.`,
      },
    ],
    takeaways: [
      "Pretraining objective = next-token prediction on huge text",
      "GPT-style models are decoder-only transformers",
      "Path: tokens → embeddings → blocks → logits → sample",
    ],
    quiz: [
      {
        q: "What is the standard pretraining objective for GPT-style LLMs?",
        choices: [
          "Classify documents into topics",
          "Predict the next token given previous tokens",
          "Translate every sentence into French",
          "Compress text with a fixed codebook only",
        ],
        answer: 1,
        explain: "Decoder-only GPTs are trained as language models: maximize the probability of each next token given the left context.",
      },
      {
        q: "BERT is best described as which architecture family?",
        choices: ["Decoder-only", "Encoder-only", "Pure RNN", "Mixture-of-experts router only"],
        answer: 1,
        explain: "BERT is encoder-only and bidirectional; GPTs are decoder-only and causal.",
      },
      {
        q: "In a decoder-only LLM, what does the final linear layer typically produce?",
        choices: [
          "A single sentiment score",
          "A fixed 512-bit hash of the prompt",
          "Logits over the vocabulary for next-token prediction",
          "A parse tree of the sentence",
        ],
        answer: 2,
        explain: "The output head maps hidden states to vocab-sized logits; softmax turns them into next-token probabilities.",
      },
    ],
  },

  transformer: {
    objectives: [
      "State why transformers replaced RNNs for large-scale LMs",
      "Explain what stacking many identical blocks buys you",
      "Relate encoder/decoder history to modern GPT stacks",
    ],
    estMinutes: 7,
    sections: [
      {
        title: "From RNNs to attention",
        body: `Before transformers, sequence models often used **RNNs/LSTMs**: process one token at a time, carrying a hidden state forward. That is sequential (hard to parallelize) and forces the past into a single fixed-size state — a **bottleneck** for long inputs.

The 2017 Transformer paper replaced recurrence with **self-attention**: every position can look at every other (allowed) position in parallel. Training large models on GPUs became far more efficient.`,
      },
      {
        title: "Original transformer vs GPT",
        body: `The original model had **6 encoder + 6 decoder** blocks for translation. Encoders read the source language; decoders generate the target while attending to encoder outputs and previous outputs.

Researchers then discovered:
- Encoders alone → strong classifiers / NLU (BERT)
- Decoders alone → strong generators (GPT)

A modern GPT is basically **a deep stack of decoder blocks** with causal masking — no encoder tower.`,
      },
      {
        title: "Why depth?",
        body: `One multi-head attention layer is a set of simple pattern matchers. Stacking layers is like a CNN hierarchy: early layers capture local/simple structure; deeper layers build richer combinations.

GPT-2 small uses **12 layers** with width 768; GPT-3 used **96**. Same block recipe, repeated. Depth is where compositional “understanding” accumulates — especially once residuals let each layer add a refinement instead of rewriting the whole state.`,
      },
    ],
    takeaways: [
      "Attention enables parallel sequence modeling without a fixed RNN bottleneck",
      "GPT = stack of causal decoder blocks",
      "Depth composes simple attention patterns into rich representations",
    ],
    quiz: [
      {
        q: "A major practical advantage of transformers over classic RNNs is:",
        choices: [
          "They never need training data",
          "Sequence positions can be processed with much more parallelism",
          "They only work on images",
          "They require no floating-point math",
        ],
        answer: 1,
        explain: "Self-attention over a sequence is highly parallel on GPUs; RNNs are inherently sequential across time.",
      },
      {
        q: "GPT-style models are primarily:",
        choices: ["Encoder-only", "Decoder-only stacks with causal masks", "Always encoder–decoder", "k-NN over the training set"],
        answer: 1,
        explain: "GPTs generate left-to-right with causal self-attention only (decoder-style).",
      },
      {
        q: "Why stack many identical transformer blocks?",
        choices: [
          "Each layer must use a different vocabulary",
          "To build hierarchical / richer representations over repeated refinements",
          "Because attention only works on the 12th layer",
          "To avoid using embeddings",
        ],
        answer: 1,
        explain: "Multiple layers let representations deepen; residuals + norms make that stack trainable.",
      },
    ],
  },

  tokenization: {
    objectives: [
      "Explain why models use tokens instead of raw characters or whole words only",
      "Describe how Byte Pair Encoding (BPE) builds a vocabulary",
      "Know GPT-2’s approximate vocabulary size",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "Text must become integers",
        body: `Neural nets in this architecture consume **sequences of discrete IDs**. Tokenization is the map:

\`text → [id₁, id₂, …, idₙ]\`

A **decode** map goes back to text for display. Everything the model “knows” about spelling and word pieces lives in how those IDs were defined and how embeddings train.`,
      },
      {
        title: "Word-level tokenizers (teaching toy)",
        body: `A simple pedagogical tokenizer splits on whitespace/punctuation and assigns each unique string an ID. Problems:

- Exploding vocabulary (every typo and rare name)
- Unknown words at test time → \`<|unk|>\`
- Special strings can collide with control tokens if you’re careless

Useful for learning the interface (encode/decode), not for production LLMs.`,
      },
      {
        title: "Byte Pair Encoding (BPE)",
        body: `**BPE** learns subwords from data:

1. Start with a base alphabet (bytes or characters).
2. Count adjacent pairs in the corpus.
3. Merge the most frequent pair into a new symbol; repeat until you hit a target vocab size.

Common words become single tokens; rare words split into pieces. With a byte-level base, you essentially never hit a hard “unknown.”

**GPT-2 vocabulary size: 50,257** (via tiktoken / GPT-2 BPE).`,
      },
      {
        title: "Practical details",
        body: `- Leading spaces often belong to the token (\`" dog"\` vs \`"dog"\`).
- Document separators may use special IDs (e.g. end-of-text).
- Modern chat models use richer special-token schemes for roles; base GPT-2 is simpler.

Tokenization choices change **all** training statistics — you cannot compare perplexities across different tokenizers fairly.`,
      },
    ],
    takeaways: [
      "Tokens = integer vocabulary units the model actually sees",
      "BPE = learned subwords from merge rules",
      "GPT-2: ~50k BPE tokens; spaces matter",
    ],
    quiz: [
      {
        q: "Why not feed raw Unicode code points only, with no learned merges?",
        choices: [
          "It is impossible on GPUs",
          "Sequences become much longer and the model must relearn common chunks from scratch",
          "Unicode is not ordered",
          "Softmax cannot output characters",
        ],
        answer: 1,
        explain: "Character/byte-only sequences are long; subword BPE shortens sequences and gives the model frequent chunks as atomic units.",
      },
      {
        q: "BPE builds its vocabulary primarily by:",
        choices: [
          "Randomly sampling Wikipedia titles",
          "Iteratively merging the most frequent adjacent symbol pairs",
          "Clustering GloVe vectors",
          "Parsing English grammar rules",
        ],
        answer: 1,
        explain: "BPE is a frequency-based merge process starting from characters/bytes.",
      },
      {
        q: "Approximate GPT-2 vocabulary size is:",
        choices: ["256", "1,024", "50,257", "12 million"],
        answer: 2,
        explain: "GPT-2 BPE uses a vocab of 50,257 tokens.",
      },
    ],
  },

  embeddings: {
    objectives: [
      "Explain why discrete token IDs need dense embeddings",
      "Relate embedding lookup to a one-hot × weight matrix",
      "State typical embedding sizes for GPT-2 small vs GPT-3",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "IDs are not numbers with meaning",
        body: `Token 124 being next to 123 does **not** mean those tokens are related. Neural nets want continuous vectors where similar directions can mean similar roles.

An **embedding table** is a matrix of shape \`[vocab_size × d_model]\`. Looking up token *i* returns row *i* — a vector of length \`d_model\`.`,
      },
      {
        title: "One-hot view",
        body: `If you represent token *i* as a one-hot vector of length vocab, multiplying by the embedding matrix selects row *i*. So embedding lookup ≡ a linear layer on one-hots — which is why embeddings are trainable with backprop.

Classic Word2Vec showed geometry like \`king − man + woman ≈ queen\`. LLM embeddings are trained **jointly** with the whole model, not frozen from a separate word2vec run.`,
      },
      {
        title: "Dimensions",
        body: `- **GPT-2 small (124M)**: \`d_model = 768\`
- **GPT-3**: \`d_model = 12,288\` in the largest configuration discussed in the series

More dimensions → more capacity (and cost) per token representation.`,
      },
      {
        title: "What embeddings learn",
        body: `Early in training, rows are random. Gradient descent sculpts them so that tokens that appear in similar contexts land in useful regions of space — syntax, topic, code keywords, etc. The rest of the network depends on those coordinates.`,
      },
    ],
    takeaways: [
      "Embedding = trainable vector per token ID",
      "Lookup ≡ one-hot × embedding matrix",
      "GPT-2 small uses 768-D embeddings",
    ],
    quiz: [
      {
        q: "Why not feed token IDs directly as scalar inputs?",
        choices: [
          "Scalars cannot be stored in RAM",
          "IDs are arbitrary labels; 123.5 has no meaningful interpolation between tokens",
          "Softmax requires strings",
          "GPUs cannot multiply integers",
        ],
        answer: 1,
        explain: "Token IDs are categorical labels; dense embeddings give a continuous, learnable representation.",
      },
      {
        q: "Embedding lookup is mathematically like:",
        choices: [
          "Convolving with a 3×3 kernel",
          "Multiplying a one-hot vector by the embedding weight matrix",
          "Taking a Fourier transform of the sentence",
          "Sorting the vocabulary alphabetically",
        ],
        answer: 1,
        explain: "A one-hot selects one row of the embedding matrix — same as a linear layer on one-hots.",
      },
      {
        q: "GPT-2 small’s embedding dimension d_model is typically:",
        choices: ["64", "768", "50,257", "12,288"],
        answer: 1,
        explain: "GPT-2 small uses 768-dimensional hidden states/embeddings; 12,288 is GPT-3 scale.",
      },
    ],
  },

  "position-embeddings": {
    objectives: [
      "Explain why attention needs position information",
      "Describe absolute learned position embeddings as used in GPT-2",
      "Write the input embedding formula token + position",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Attention is bag-of-vectors without order",
        body: `Plain self-attention mixes vectors based on content similarity (after Q/K projections). If you shuffle the sequence, the same multiset of token embeddings can produce the same interactions — **order is not built in**.

Language cares about order: “dog bites man” ≠ “man bites dog.”`,
      },
      {
        title: "GPT-2 absolute position embeddings",
        body: `Keep a second table of shape \`[context_length × d_model]\`. For position index *i* (0-based), look up that vector and **add** it to the token embedding:

\`\`\`
x_i = TokenEmb(token_i) + PosEmb(i)
\`\`\`

Both tables train with the model. Context length (e.g. 1024 for GPT-2) caps how many positions you have embeddings for.`,
      },
      {
        title: "Other schemes (for later reading)",
        body: `Sinusoidal encodings (original Transformer), relative positions, and **RoPE** (rotary) appear in modern models. The series’ GPT-2-style model sticks to **learned absolute** positions — enough to understand the problem and the classic fix.`,
      },
    ],
    takeaways: [
      "Without positions, attention is permutation-sensitive only via content",
      "GPT-2: add learned PosEmb(i) to each token embedding",
      "Context length limits known positions",
    ],
    quiz: [
      {
        q: "Why add position embeddings?",
        choices: [
          "To compress the vocabulary",
          "So the model can distinguish token order / position in the sequence",
          "To replace LayerNorm",
          "To make softmax faster",
        ],
        answer: 1,
        explain: "Self-attention alone does not encode absolute order; position signals supply it.",
      },
      {
        q: "In GPT-2-style models, token and position embeddings are combined by:",
        choices: ["Concatenation only", "Element-wise addition", "XOR", "Max pooling"],
        answer: 1,
        explain: "Standard GPT-2 input is the sum of token and position embeddings.",
      },
      {
        q: "If context_length is 1024, what happens to position index 2000?",
        choices: [
          "It reuses PosEmb(0) automatically always",
          "There is no trained absolute embedding for that index without extension tricks",
          "It becomes a special UNK position token",
          "It is ignored by loss only",
        ],
        answer: 1,
        explain: "Absolute tables only have rows for trained positions; longer context needs extrapolation methods or a larger table.",
      },
    ],
  },

  "dataset-window": {
    objectives: [
      "Build input/target pairs for causal LM training",
      "Explain max_length and stride",
      "See why one sequence yields many supervision signals",
    ],
    estMinutes: 7,
    sections: [
      {
        title: "Shifted targets",
        body: `For language modeling, if inputs are \`[t0, t1, t2, t3]\`, targets are \`[t1, t2, t3, t4]\`. At each position the model predicts the **next** token. One forward pass trains all positions at once.`,
      },
      {
        title: "Sliding windows over a document",
        body: `- **max_length**: context size of each training example  
- **stride**: how far to move the window for the next example  

If stride = max_length, chunks don’t overlap. Smaller stride → more samples, more correlation (possible overfitting if data is tiny).

If there isn’t room for a full target window at the end of the text, that incomplete pair is dropped.`,
      },
      {
        title: "Batches",
        body: `Stack many sequences into a batch tensor \`[batch, seq]\` for GPU efficiency. Larger batches average gradients over more tokens (smoother updates) but need more memory.`,
      },
    ],
    takeaways: [
      "Targets = inputs shifted left by one",
      "stride controls overlap between windows",
      "Every position contributes a loss term",
    ],
    quiz: [
      {
        q: "For input tokens [A, B, C], the LM targets are typically:",
        choices: ["[A, B, C]", "[B, C, next]", "[C, B, A]", "[CLS, A, B]"],
        answer: 1,
        explain: "Each position predicts the following token; the last target is the token after C.",
      },
      {
        q: "Setting stride equal to max_length means:",
        choices: [
          "Windows heavily overlap",
          "Consecutive windows do not overlap",
          "Batch size must be 1",
          "Loss is only on the first token",
        ],
        answer: 1,
        explain: "Non-overlapping chunks when stride = window length.",
      },
      {
        q: "Why is a shifted target sequence used instead of only the final next token?",
        choices: [
          "Because attention cannot see the last token",
          "So every prefix in the window provides a training signal in one forward pass",
          "To double the vocabulary",
          "It is required by BPE",
        ],
        answer: 1,
        explain: "Causal LMs train on all positions: each prefix predicts its next token.",
      },
    ],
  },

  "self-attention": {
    objectives: [
      "Describe scores → weights → context vectors",
      "Contrast attention with a fixed-length RNN bottleneck",
      "State what a context vector represents",
    ],
    estMinutes: 9,
    sections: [
      {
        title: "The job of self-attention",
        body: `For each token, self-attention builds a **context vector**: a blend of information from other tokens in the sequence (and itself). Example: while processing “cat” in “the fat cat sat…”, the model may pull in “fat” and “sat.”`,
      },
      {
        title: "Three steps",
        body: `1. **Scores**: how much should this position care about each other position?  
2. **Weights**: softmax scores so they form a distribution (sum to 1).  
3. **Context**: weighted sum of value vectors from those positions.

Toy versions use raw embedding dot products for scores; real models use learned Q/K/V projections (next lessons).`,
      },
      {
        title: "Why this beat fixed bottlenecks",
        body: `Old seq2seq RNNs often compressed the entire source into one hidden vector before decoding — disastrous for long sentences. Attention keeps a representation **proportional to sequence length**: more tokens → more places to store information.

Self-attention applies that idea **within** one sequence (decoder-only GPTs only look left, via causal masks).`,
      },
    ],
    takeaways: [
      "Context vector = weighted mix of other tokens’ values",
      "Softmax turns scores into attention weights",
      "Attention avoids single fixed-length sequence summaries",
    ],
    quiz: [
      {
        q: "Attention weights for one query position should:",
        choices: [
          "Each be exactly 0 or 1 only",
          "Sum to 1 after softmax (as a distribution over keys)",
          "Sum to the vocabulary size",
          "Always be uniform",
        ],
        answer: 1,
        explain: "Softmax normalizes scores into a probability distribution over positions.",
      },
      {
        q: "A context vector is best described as:",
        choices: [
          "The raw token ID",
          "A mixture of value vectors weighted by attention",
          "The learning rate schedule",
          "The BPE merge table",
        ],
        answer: 1,
        explain: "C = A V: weights times values.",
      },
      {
        q: "Compared to a fixed-size RNN encoder state, attention’s representation of the input:",
        choices: [
          "Is always length 1",
          "Grows with the number of tokens",
          "Cannot be trained",
          "Ignores all previous tokens",
        ],
        answer: 1,
        explain: "You keep per-token states; capacity scales with sequence length (memory permitting).",
      },
    ],
  },

  qkv: {
    objectives: [
      "Define query, key, and value roles",
      "Write the score as a scaled dot product of projections",
      "Explain why a single head can be a simple matcher",
    ],
    estMinutes: 10,
    sections: [
      {
        title: "Three learned projections",
        body: `From input matrix X (sequence of embeddings):

\`\`\`
Q = X Wq   # what each position is looking for
K = X Wk   # what each position offers for matching
V = X Wv   # what content to mix if selected
\`\`\`

Wq, Wk, Wv are trained. They project from \`d_model\` into a space of size \`d_k\` (often \`d_model / num_heads\` per head).`,
      },
      {
        title: "Matching in query/key space",
        body: `Score between position *m* and *p*:

\`\`\`
score(m,p) = (q_m · k_p) / √d_k
\`\`\`

Intuition from the series: query space encodes “what I’m looking for”; key space encodes “what I am.” High dot product → good match → high attention weight after softmax.

**Value** space can stay rich: matching can be dumb/low-res while the mixed content is detailed.`,
      },
      {
        title: "Matrix form for the whole sequence",
        body: `\`\`\`
Ω = Q Kᵀ / √d_k
A = softmax(Ω)    # row-wise
C = A V
\`\`\`

With careful packing, the whole sequence’s attention is a handful of matmuls — the engine of the Transformer.`,
      },
      {
        title: "Heads are dumb; stacks are smart",
        body: `One head might only learn “nouns look for nearby articles.” Multi-head + many layers compose many such rules into deep behavior. Don’t expect a single head to encode a full sentence meaning alone.`,
      },
    ],
    takeaways: [
      "Q = looking for, K = identity for match, V = payload",
      "Scores = scaled Q·K; context = weighted V",
      "Simple matchers compose across heads and layers",
    ],
    quiz: [
      {
        q: "In the usual story, the query vector represents:",
        choices: [
          "The raw byte of the token",
          "What this position is searching for in other positions",
          "The optimizer state",
          "The dropout mask",
        ],
        answer: 1,
        explain: "Queries are compared to keys to decide where to attend.",
      },
      {
        q: "Values are used to:",
        choices: [
          "Compute the attention scores only",
          "Provide the content that gets mixed into context vectors",
          "Replace LayerNorm",
          "Store the learning rate",
        ],
        answer: 1,
        explain: "Weights from QK decide mixing; V supplies what is mixed.",
      },
      {
        q: "Why project with three different matrices instead of using X for Q, K, and V raw?",
        choices: [
          "Matmul is illegal on X",
          "Training can learn different spaces for matching vs content",
          "It reduces vocab size",
          "Softmax needs three inputs by definition of exp",
        ],
        answer: 1,
        explain: "Separate Wq/Wk/Wv let matching features differ from the values being aggregated.",
      },
    ],
  },

  "scaled-dot-product": {
    objectives: [
      "Write the scaled dot-product attention formula",
      "Explain the √d_k scaling",
      "Connect softmax to attention weights",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "The formula",
        body: `\`\`\`
Attention(Q,K,V) = softmax(Q Kᵀ / √d_k) V
\`\`\`

This is the standard core inside each attention head.`,
      },
      {
        title: "Why scale?",
        body: `Dot products of random vectors grow with dimension. Large magnitudes push softmax into saturated regions (near one-hot) with **tiny gradients**. Dividing by √d_k keeps scores in a healthier range for training.

This is a small algebraic factor with a large practical effect on deep stacks.`,
      },
      {
        title: "Softmax row-wise",
        body: `For each query row, softmax over keys → weights ≥ 0 summing to 1. Then multiply by V. Masking (causal) happens **before** softmax by setting forbidden scores to −∞.`,
      },
    ],
    takeaways: [
      "Formula: softmax(QKᵀ/√d_k) V",
      "Scaling stabilizes softmax gradients",
      "Mask before softmax, not after, when possible",
    ],
    quiz: [
      {
        q: "We divide by √d_k primarily to:",
        choices: [
          "Normalize the vocabulary",
          "Keep dot-product magnitudes from saturating softmax",
          "Encrypt the keys",
          "Increase sequence length",
        ],
        answer: 1,
        explain: "Without scaling, high-d dot products make softmax peaky and hard to train.",
      },
      {
        q: "In Attention(Q,K,V), softmax is applied to:",
        choices: ["V only", "Q only", "The (scaled) scores QKᵀ", "The token IDs"],
        answer: 2,
        explain: "Softmax turns scores into attention weights before multiplying V.",
      },
      {
        q: "If d_k = 64, the scale factor is:",
        choices: ["64", "8", "1/64", "4096"],
        answer: 1,
        explain: "√64 = 8.",
      },
    ],
  },

  "causal-attention": {
    objectives: [
      "Define causal (masked) self-attention",
      "Explain masking with −∞ before softmax",
      "Why causal masks are required for autoregressive LMs",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "No peeking at the future",
        body: `When predicting token *t_{i+1}* from positions ≤ *i*, the model must not use tokens *i+1, i+2, …*. **Causal attention** enforces that: position *i* may attend only to positions *j ≤ i*.

“Causal” = causes don’t come after effects. This is why Hugging Face class names like \`AutoModelForCausalLM\` say “causal.”`,
      },
      {
        title: "How to implement",
        body: `Efficient recipe:

1. Compute scores Ω = QKᵀ  
2. Build upper-triangular mask (future positions)  
3. Set masked scores to **−∞**  
4. Softmax → future weights become 0 exactly  

Why not zero the weights after softmax? Then rows no longer sum to 1 and early positions get artificially small context vectors. Why not put 0 in scores? Softmax(0) is still positive. Only −∞ → 0 after softmax.`,
      },
      {
        title: "Training vs inference",
        body: `Training feeds whole sequences in parallel **with the mask** so every position is a legal next-token task. Inference generates one token at a time (or uses KV cache), which is naturally causal.

Textbook code still computes full n×n matrices; production kernels (FlashAttention, etc.) avoid wasted flops on masked entries.`,
      },
    ],
    takeaways: [
      "Causal = attend only to past + self",
      "Mask scores with −∞, then softmax",
      "Required so parallel training matches left-to-right generation",
    ],
    quiz: [
      {
        q: "Causal masking prevents a token from attending to:",
        choices: ["Itself", "Earlier tokens", "Later tokens", "Its own embedding"],
        answer: 2,
        explain: "Future positions are masked out for autoregressive LMs.",
      },
      {
        q: "Forbidden attention scores are set to −∞ because:",
        choices: [
          "Softmax then maps them to zero weight",
          "It reduces vocabulary size",
          "AdamW requires negative scores",
          "BPE forbids positive scores",
        ],
        answer: 0,
        explain: "e^{−∞} = 0, so those positions get zero attention mass.",
      },
      {
        q: "Without a causal mask during LM training on full sequences, the model could:",
        choices: [
          "Never train",
          "Cheat by looking at future tokens that won’t be available at generation time",
          "Only learn embeddings",
          "Skip softmax",
        ],
        answer: 1,
        explain: "Bidirectional visibility would leak the answer during training.",
      },
    ],
  },

  "multi-head": {
    objectives: [
      "Explain the benefit of multiple heads",
      "Describe split/concat implementation at a high level",
      "Relate head dimension to d_model / h",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "Many matchers in parallel",
        body: `One head learns one family of matching patterns. **Multi-head attention** runs *h* heads so different heads can specialize (syntax, short-range, long-range, etc. — though learned patterns are often alien).

Outputs are combined (concatenate then linear projection) into one context vector per position of size \`d_model\`.`,
      },
      {
        title: "Implementation sketch",
        body: `Common efficient pattern:

1. Project Q,K,V to full \`d_model\`  
2. Reshape to \`[batch, heads, seq, d_head]\` with \`d_head = d_model / h\`  
3. Attention per head in parallel  
4. Merge heads → output projection  

GPT-2 small: **12 heads**, 768 width → **64 dims per head**.`,
      },
      {
        title: "Why not one huge head?",
        body: `Multiple subspaces let the model attend to different relationships at once without forcing a single similarity metric to capture everything. Empirically multi-head wins; theoretically it’s richer multi-subspace matching.`,
      },
    ],
    takeaways: [
      "h heads = h parallel attention patterns",
      "d_head = d_model / h typically",
      "Concat + output Linear recombines heads",
    ],
    quiz: [
      {
        q: "If d_model = 768 and there are 12 heads, d_head is usually:",
        choices: ["768", "64", "12", "50,257"],
        answer: 1,
        explain: "768 / 12 = 64.",
      },
      {
        q: "Multi-head attention’s main idea is:",
        choices: [
          "Use dropout 12 times",
          "Run several attention mechanisms in parallel and combine results",
          "Share one head across all layers only",
          "Replace FFN entirely",
        ],
        answer: 1,
        explain: "Parallel heads capture diverse relations; outputs are merged.",
      },
      {
        q: "After heads produce their outputs, GPT-style MHA typically:",
        choices: [
          "Averages them with equal weight only and stops",
          "Concatenates head outputs and applies an output linear layer",
          "Discards all but head 0",
          "Converts them to token IDs immediately",
        ],
        answer: 1,
        explain: "Concat + W_o is the standard combine step.",
      },
    ],
  },

  "attention-complexity": {
    objectives: [
      "State the O(n²) cost of dense self-attention",
      "Connect complexity to context-length limits",
      "Name why efficient attention research exists",
    ],
    estMinutes: 5,
    sections: [
      {
        title: "Quadratic scores",
        body: `For sequence length *n*, attention scores are an *n × n* matrix (per head, per layer, per batch item). Memory and compute for dense attention scale as **O(n²)** in *n* (times model width factors).

Double the context → roughly **4×** attention cost.`,
      },
      {
        title: "Why you care",
        body: `Long context is useful (books, big codebases, long chats) but VRAM and latency blow up. That’s why you hear about FlashAttention (IO-efficient exact attention), sliding windows, sparse patterns, and linearized approximations.

For learning GPT-2 small, short contexts keep the quadratic term manageable.`,
      },
    ],
    takeaways: [
      "Dense attention ~ O(n²) in sequence length",
      "Context length is a systems constraint as much as a model one",
      "Efficient attention ≈ attack memory/compute of the n×n map",
    ],
    quiz: [
      {
        q: "Dense self-attention score matrices have shape proportional to:",
        choices: ["n", "n²", "log n", "vocab size only"],
        answer: 1,
        explain: "n queries × n keys → n² scores (per head).",
      },
      {
        q: "If you 2× the sequence length, dense attention compute roughly:",
        choices: ["Halves", "Stays the same", "About 4×", "About 2× only always"],
        answer: 2,
        explain: "Quadratic: (2n)² = 4n².",
      },
      {
        q: "FlashAttention is primarily about:",
        choices: [
          "Changing the loss to hinge loss",
          "Computing attention more memory-efficiently without changing the math result (exact attention)",
          "Removing all masks",
          "Training without GPUs",
        ],
        answer: 1,
        explain: "FlashAttention reorders the computation for better IO; it’s still exact attention.",
      },
    ],
  },

  "layer-norm": {
    objectives: [
      "Describe mean/variance normalization per token vector",
      "Explain the role of learned γ and β",
      "Connect LayerNorm to training stability",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "What LayerNorm does",
        body: `For each token’s activation vector independently:

1. Subtract mean → mean 0  
2. Divide by standard deviation → variance ≈ 1  
3. Multiply by learned **γ**, add learned **β**

So the network can still re-scale and shift after normalization.`,
      },
      {
        title: "Why bother?",
        body: `Deep stacks amplify or kill signals (**exploding / vanishing gradients** and unstable activations). Normalization keeps magnitudes in a consistent band — Giles’s metaphor: level audio channels before mixing so one mic doesn’t drown the band.

GPT-2-style blocks often use **pre-norm**: normalize before attention/FFN, then residual add.`,
      },
      {
        title: "LayerNorm vs BatchNorm (intuition)",
        body: `BatchNorm normalizes across the batch dimension — awkward for variable-length NLP and small batches. **LayerNorm** normalizes across features for each example/token, which fits transformers well.`,
      },
    ],
    takeaways: [
      "Per-token feature normalization + learned scale/shift",
      "Stabilizes deep residual stacks",
      "Pre-norm is common in GPT-2-style code",
    ],
    quiz: [
      {
        q: "LayerNorm in transformers typically normalizes:",
        choices: [
          "Across the batch for each single feature only",
          "Across the feature dimension of each token’s vector",
          "Only the vocabulary logits",
          "The learning rate",
        ],
        answer: 1,
        explain: "Each position’s hidden vector is re-centered and re-scaled across channels.",
      },
      {
        q: "After mean/var normalization, γ and β:",
        choices: [
          "Are discarded",
          "Allow the model to learn scale and shift",
          "Store token IDs",
          "Are the attention masks",
        ],
        answer: 1,
        explain: "Affine parameters restore representational flexibility.",
      },
      {
        q: "A primary motivation for LayerNorm is:",
        choices: [
          "Reducing vocab size",
          "Stabilizing training of deep networks",
          "Replacing BPE",
          "Making attention non-causal",
        ],
        answer: 1,
        explain: "Normalized activations/gradients make deep residual networks trainable.",
      },
    ],
  },

  "feed-forward": {
    objectives: [
      "Describe the expand → GELU → project MLP",
      "Contrast FFN (per-token) with attention (across tokens)",
      "Appreciate FFN parameter count vs attention",
    ],
    estMinutes: 9,
    sections: [
      {
        title: "Position-wise MLP",
        body: `After attention mixes information **across** tokens, the **feed-forward network** processes each position **independently**:

\`\`\`
h → Linear(d → 4d) → GELU → Linear(4d → d)
\`\`\`

For GPT-2 small: 768 → 3072 → 768.`,
      },
      {
        title: "Attention gathers; FFN thinks",
        body: `Series intuition: attention decides **what to think about** (which tokens to blend). The FFN is a big per-token function approximator — where a lot of factual/pattern computation lives.

Parameter count: FFN is about **2×** the attention matmul parameters per layer (order-of-magnitude: ~8 d² vs ~4 d²). Ignoring that block is ignoring most of the weights.`,
      },
      {
        title: "GELU",
        body: `**GELU** is a smooth nonlinearity (vs ReLU’s hard corner and flat negative region). Original Transformer used ReLU; GPT popularized GELU in this slot. Nonlinearity is required so the stack isn’t just one big linear map.`,
      },
    ],
    takeaways: [
      "FFN = wide MLP applied per position",
      "No cross-token mixing inside FFN (attention did that)",
      "Often the majority of block parameters",
    ],
    quiz: [
      {
        q: "The feed-forward network mixes information across different token positions:",
        choices: [
          "Yes, that’s its main job",
          "No — it runs independently on each position’s vector",
          "Only on even layers",
          "Only during inference",
        ],
        answer: 1,
        explain: "Cross-token mixing is attention; FFN is position-wise.",
      },
      {
        q: "Typical FFN hidden width in GPT-2-style blocks is:",
        choices: ["d_model / 4", "4 × d_model", "vocab size", "batch size"],
        answer: 1,
        explain: "Expand by 4× then project back.",
      },
      {
        q: "Relative to attention projections, the FFN usually has:",
        choices: [
          "Far fewer parameters",
          "Roughly more parameters (about 2× attention’s big matmuls)",
          "Zero parameters",
          "Only integer weights",
        ],
        answer: 1,
        explain: "Two wide layers (d×4d and 4d×d) dominate parameter count.",
      },
    ],
  },

  residuals: {
    objectives: [
      "Write the residual update x + Sublayer(x)",
      "Explain residuals as additive refinements",
      "Separate gradient-flow benefits from architectural meaning",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "The equation",
        body: `\`\`\`
x ← x + Sublayer(Norm(x))
\`\`\`

Each sublayer (attention or FFN) predicts a **delta** added onto the stream. The original signal still flows forward.`,
      },
      {
        title: "More than a gradient hack",
        body: `Residuals help gradients reach early layers (skip paths). But they also change **semantics**: layers refine a running representation instead of replacing it wholesale.

**Talmud metaphor** (from the series): core text remains; each layer adds commentary around it. After many layers you have richly annotated states — not a totally new book each time.`,
      },
      {
        title: "Two residuals per block",
        body: `Standard decoder block:

1. Residual around multi-head attention  
2. Residual around feed-forward  

So each block adds two rounds of “commentary.”`,
      },
    ],
    takeaways: [
      "Residual = add sublayer output to its input",
      "Layers learn refinements; identity path preserved",
      "Helps depth train; also redefines representation flow",
    ],
    quiz: [
      {
        q: "A residual connection computes:",
        choices: ["x − Sublayer(x)", "x + Sublayer(x)", "x * Sublayer(x)", "concat(x, Sublayer(x)) only"],
        answer: 1,
        explain: "Classic ResNet-style skip: sum of input and transformation.",
      },
      {
        q: "In the series’ Talmud metaphor, residuals suggest each layer:",
        choices: [
          "Deletes the previous representation",
          "Adds commentary on top of a preserved core",
          "Only trains the tokenizer",
          "Removes causality",
        ],
        answer: 1,
        explain: "Additive refinements accumulate around a preserved stream.",
      },
      {
        q: "How many residual adds does a standard transformer block usually apply?",
        choices: ["None", "One total for the whole model only", "Two (around attention and around FFN)", "One per vocabulary token"],
        answer: 2,
        explain: "Attention sublayer and FFN sublayer each sit in a residual branch.",
      },
    ],
  },

  dropout: {
    objectives: [
      "Explain dropout at train vs eval time",
      "Know where dropout appears in GPT-style blocks",
      "Recall that large-data training may prefer less dropout",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Randomly drop units",
        body: `During training, **dropout** zeroes a random subset of activations (or attention weights) and scales the rest. The network cannot rely on a single brittle pathway.

At **evaluation / inference**, dropout is disabled (or uses expectation scaling) so outputs are deterministic.`,
      },
      {
        title: "Where it sits",
        body: `Common places: on attention weights, on residual branch outputs, sometimes on embeddings. Exact placement is a hyperparameter of the implementation.`,
      },
      {
        title: "Series empirical note",
        body: `In Giles’s GPT-2-small interventions, **removing dropout** often *improved* test loss at that data scale — heavy regularization can hurt when you already have lots of data and a modest model. Always measure.`,
      },
    ],
    takeaways: [
      "Train-time random zeroing → regularization",
      "Off at inference",
      "Not always helpful; tune for your regime",
    ],
    quiz: [
      {
        q: "At inference time, dropout is usually:",
        choices: ["Increased to 0.9", "Turned off", "Applied only to the optimizer", "Replaced by LayerNorm"],
        answer: 1,
        explain: "Eval uses the full network without stochastic dropping.",
      },
      {
        q: "Dropout’s main training purpose is:",
        choices: [
          "Speed up matmuls by skipping zeros only",
          "Encourage distributed, robust features (regularization)",
          "Increase vocabulary size",
          "Enforce causal masks",
        ],
        answer: 1,
        explain: "It reduces co-adaptation / overfitting.",
      },
      {
        q: "For large-corpus small-model runs, the interventions series found removing dropout:",
        choices: [
          "Always destroyed the model",
          "Could improve test loss in that setting",
          "Is illegal in PyTorch",
          "Only affects BPE",
        ],
        answer: 1,
        explain: "Empirically dropout was not free lunch; sometimes worse.",
      },
    ],
  },

  "transformer-block": {
    objectives: [
      "Order the operations inside a GPT-style block",
      "Describe stacking N blocks + final norm/head",
      "Map block pieces to prior lessons",
    ],
    estMinutes: 7,
    sections: [
      {
        title: "One block recipe (pre-norm GPT style)",
        body: `\`\`\`
# Attention branch
r = x
x = LayerNorm(x)
x = CausalMultiHeadAttention(x)
x = Dropout(x)
x = r + x

# FFN branch
r = x
x = LayerNorm(x)
x = FeedForward(x)   # expand → GELU → project
x = Dropout(x)
x = r + x
\`\`\`

Repeat **N** times (N=12 for GPT-2 small).`,
      },
      {
        title: "Full model skeleton",
        body: `1. Token + position embeddings (+ dropout)  
2. N × transformer block  
3. Final LayerNorm  
4. Linear output head → logits  

That’s the entire GPT-2-small architecture at a block level. Everything else is training and data.`,
      },
    ],
    takeaways: [
      "Block = norm-attn-residual + norm-ffn-residual",
      "Depth = repeating the same block",
      "Final norm + vocab projection finish the model",
    ],
    quiz: [
      {
        q: "In pre-norm GPT-style blocks, LayerNorm is applied:",
        choices: [
          "Only after the final logits",
          "Before attention/FFN sublayers (typical)",
          "Only inside the tokenizer",
          "Instead of residual connections",
        ],
        answer: 1,
        explain: "Pre-norm places Norm before the sublayer; residual adds after.",
      },
      {
        q: "GPT-2 small’s depth is typically:",
        choices: ["1 block", "12 blocks", "96 blocks", "50,257 blocks"],
        answer: 1,
        explain: "GPT-2 124M uses 12 layers; 96 is GPT-3 scale.",
      },
      {
        q: "After the last block, before logits, models often apply:",
        choices: ["BPE decode", "A final LayerNorm then a linear vocab head", "k-means", "ReLU on token IDs"],
        answer: 1,
        explain: "Final norm + output projection is standard.",
      },
    ],
  },

  logits: {
    objectives: [
      "Define logits as unnormalized vocab scores",
      "Describe the output head as a linear map",
      "Explain weight tying with input embeddings",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "From hidden states to vocabulary",
        body: `Each position’s final hidden vector (size d_model) is multiplied by an output matrix \`[d_model × vocab]\` (or vocab × d depending on layout) to produce **logits** — one score per vocabulary token.

No softmax inside the module is required for training if the loss includes log-softmax (as PyTorch cross_entropy does).`,
      },
      {
        title: "Why a single linear layer is enough",
        body: `If the last-layer hidden state already points near the embedding of a good next token, a linear map into vocab space is essentially a big set of dot products against token directions. Softmax turns that into a distribution.

**Weight tying**: reuse the embedding matrix (transposed) as the output head — fewer parameters, couples input/output geometry. Modern models sometimes untie for quality.`,
      },
      {
        title: "Generation",
        body: `At decode time: take logits at the last position → temperature softmax or argmax / nucleus sampling → append token → forward again (with cache). Training doesn’t sample; it scores the true next IDs.`,
      },
    ],
    takeaways: [
      "Logits = raw scores over vocab",
      "Output head is linear (often bias-free)",
      "Optional weight tying with TokenEmb",
    ],
    quiz: [
      {
        q: "Logits are:",
        choices: [
          "Normalized probabilities that always sum to 1",
          "Unnormalized scores, typically one per vocabulary entry",
          "The attention weights matrix",
          "Position indices",
        ],
        answer: 1,
        explain: "Softmax converts logits → probabilities.",
      },
      {
        q: "Weight tying means:",
        choices: [
          "Sharing embedding weights with the output projection",
          "Tying dropout to 0.5 forever",
          "Forcing all heads equal",
          "Using the same learning rate as batch size",
        ],
        answer: 0,
        explain: "Input embedding matrix is reused (transposed) as the LM head.",
      },
      {
        q: "For next-token generation we usually read logits from:",
        choices: [
          "The first position only always",
          "The last position of the current context",
          "A random position",
          "The BPE merge list",
        ],
        answer: 1,
        explain: "The final position’s distribution predicts what comes next.",
      },
    ],
  },

  "cross-entropy": {
    objectives: [
      "Write L = −log p_correct",
      "Explain averaging over batch × positions",
      "Know that CE accepts logits + class indices in PyTorch",
    ],
    estMinutes: 9,
    sections: [
      {
        title: "Per-position loss",
        body: `If the model assigns probability *p* to the true next token:

\`\`\`
L = −log(p)
\`\`\`

- *p* → 1 ⇒ L → 0 (perfect)  
- *p* → 0 ⇒ L → +∞ (confidently wrong is punished hard)

You only need the correct class’s probability; softmax already couples all logits.`,
      },
      {
        title: "Batch aggregation",
        body: `For batch size *b* and sequence length *n*, you have *b·n* predictions. Mean CE over them is the scalar loss for the step.

That’s why shifted targets exist: every position is a labeled example.`,
      },
      {
        title: "Implementation note",
        body: `\`torch.nn.functional.cross_entropy\` takes **raw logits** and integer targets; it applies log-softmax internally (numerically stable). Flatten batch and time dims before calling if needed.

Cross-entropy is tightly linked to **likelihood**: minimizing CE maximizes the probability of the training tokens under the model.`,
      },
    ],
    takeaways: [
      "CE = −log probability of the correct token",
      "Average over all positions and batch items",
      "Use logits + class ids with framework CE helpers",
    ],
    quiz: [
      {
        q: "If p_correct = 1, cross-entropy loss is:",
        choices: ["1", "0", "−1", "infinity"],
        answer: 1,
        explain: "−log(1) = 0.",
      },
      {
        q: "If the model puts probability 0.01 on the correct token, L = −log(0.01) is about:",
        choices: ["0.01", "1", "4.6", "100"],
        answer: 2,
        explain: "−ln(0.01) ≈ 4.605 nats.",
      },
      {
        q: "PyTorch cross_entropy typically wants:",
        choices: [
          "Already-softmaxed probabilities only",
          "Raw logits and integer class indices",
          "Attention maps",
          "BPE merge ranks",
        ],
        answer: 1,
        explain: "It combines log-softmax + NLL for stability.",
      },
    ],
  },

  perplexity: {
    objectives: [
      "Define perplexity as exp(mean CE)",
      "Interpret PPL as an effective branching factor",
      "Know limits of PPL as a quality metric",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Definition",
        body: `\`\`\`
perplexity = exp(average_cross_entropy)
\`\`\`

If CE is in nats (natural log), use exp; if in bits (log2), use 2^{·}.`,
      },
      {
        title: "Intuition",
        body: `PPL ≈ weighted “how many tokens was the model choosing among?”  
PPL = 100 → as confused as uniform over 100 options (roughly).

Lower is better **on the same tokenizer and data distribution**.`,
      },
      {
        title: "Limits",
        body: `Great for tracking LM training. Weaker for “is this a good assistant?” after instruction tuning — the series found loss improvements don’t always match human/LLM-judge preference.`,
      },
    ],
    takeaways: [
      "PPL = e^{CE}",
      "Interpretable scale for LM uncertainty",
      "Not a complete product metric after SFT",
    ],
    quiz: [
      {
        q: "Perplexity is computed as:",
        choices: ["CE²", "exp(mean CE)", "1 − accuracy", "d_model / n_heads"],
        answer: 1,
        explain: "PPL = exp(average cross-entropy).",
      },
      {
        q: "Comparing PPL across models with different tokenizers is:",
        choices: [
          "Always fair",
          "Misleading — token boundaries change the bits/nats per “token”",
          "Required by GPT-2",
          "Only done with dropout on",
        ],
        answer: 1,
        explain: "Different segmentations change the unit of prediction.",
      },
      {
        q: "If mean CE → 0, perplexity →",
        choices: ["Infinity", "1", "0", "vocab size"],
        answer: 1,
        explain: "exp(0) = 1, perfect prediction.",
      },
    ],
  },

  "gradient-descent": {
    objectives: [
      "Write the parameter update rule",
      "Describe backprop at a high level",
      "Name AdamW as a common transformer optimizer",
    ],
    estMinutes: 7,
    sections: [
      {
        title: "Descend the loss",
        body: `\`\`\`
θ ← θ − η · ∂L/∂θ
\`\`\`

*η* is the learning rate. Gradients say how to change each weight to increase L; we subtract to decrease L.`,
      },
      {
        title: "Backpropagation",
        body: `Frameworks apply the chain rule from the scalar loss backward through logits, blocks, embeddings. That’s why architecture choices (residuals, norms, init) matter: they keep gradients informative across depth.

**Vanishing** gradients → early layers don’t learn. **Exploding** → NaNs and spikes. Clipping, norms, residuals mitigate.`,
      },
      {
        title: "AdamW",
        body: `Adam tracks moments of gradients for adaptive per-parameter steps. **AdamW** decouples weight decay from that logic — standard for transformers.`,
      },
    ],
    takeaways: [
      "Update opposite the gradient",
      "Backprop = chain rule through the net",
      "AdamW + good LR schedule is the usual stack",
    ],
    quiz: [
      {
        q: "Gradient descent updates weights by:",
        choices: [
          "Adding η ∇L",
          "Subtracting η ∇L",
          "Multiplying by softmax",
          "Replacing them with token IDs",
        ],
        answer: 1,
        explain: "Move against the gradient to reduce loss.",
      },
      {
        q: "Backpropagation computes:",
        choices: [
          "BPE merges",
          "Gradients of the loss w.r.t. parameters via the chain rule",
          "The causal mask only",
          "Exact BLEU scores",
        ],
        answer: 1,
        explain: "Reverse-mode differentiation through the compute graph.",
      },
      {
        q: "AdamW is popular for LLMs because it:",
        choices: [
          "Removes the need for data",
          "Combines adaptive steps with decoupled weight decay",
          "Replaces attention",
          "Is a tokenizer",
        ],
        answer: 1,
        explain: "Adaptive optimizer + clean weight decay for transformers.",
      },
    ],
  },

  "learning-rate": {
    objectives: [
      "Describe what LR controls",
      "Explain warmup and decay schedules",
      "Recognize LR as a high-impact hyperparameter",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Step size",
        body: `Learning rate scales every update. Too high → loss spikes, divergence. Too low → glacial progress or stuck in bad regions.`,
      },
      {
        title: "Schedules",
        body: `**Warmup**: start small, ramp up so early noisy gradients don’t shatter random weights.  
**Decay / cosine**: reduce LR later so the model settles.

Constant LR is rarely optimal for transformers.`,
      },
      {
        title: "Practice",
        body: `The interventions series spent real effort sweeping LR for from-scratch GPT-2-small runs. Treat LR as first-class, not a default you ignore.`,
      },
    ],
    takeaways: [
      "LR = update magnitude",
      "Warmup + decay is standard",
      "Sweep it; it’s sensitive",
    ],
    quiz: [
      {
        q: "Learning rate warmup means:",
        choices: [
          "Starting from a high LR and immediately zeroing it",
          "Gradually increasing LR from a small value at the start of training",
          "Heating the GPU only",
          "Dropping half the layers",
        ],
        answer: 1,
        explain: "Warmup ramps LR up to avoid early instability.",
      },
      {
        q: "A too-high learning rate often causes:",
        choices: [
          "Perfect validation forever",
          "Unstable training / loss spikes",
          "Smaller vocabularies",
          "Automatic causal masks",
        ],
        answer: 1,
        explain: "Huge steps overshoot and destabilize.",
      },
      {
        q: "Cosine decay typically:",
        choices: [
          "Increases LR forever",
          "Smoothly decreases LR over training",
          "Disables Adam",
          "Removes residual connections",
        ],
        answer: 1,
        explain: "Cosine schedules anneal the learning rate downward.",
      },
    ],
  },

  "weight-decay": {
    objectives: [
      "Explain weight decay as a pull toward smaller weights",
      "Note AdamW’s decoupling",
      "Treat decay coefficient as tunable",
    ],
    estMinutes: 5,
    sections: [
      {
        title: "Regularize the weights",
        body: `**Weight decay** shrinks parameters each step (related to L2 penalties). It discourages huge weights and can improve generalization.`,
      },
      {
        title: "AdamW vs “L2 in the loss”",
        body: `Naively adding L2 to the loss interacts oddly with Adam’s adaptive scaling. **AdamW** applies decay more directly to weights — preferred in modern LLM training recipes.`,
      },
      {
        title: "Tuning",
        body: `Too much decay → underfit. Too little → overfit / unstable extremes. Sweep together with LR for your data scale.`,
      },
    ],
    takeaways: [
      "Decay = shrink weights (regularization)",
      "Use AdamW-style decoupling",
      "Tune; no universal perfect value",
    ],
    quiz: [
      {
        q: "Weight decay primarily:",
        choices: [
          "Increases all weights every step",
          "Encourages smaller weight magnitudes",
          "Shuffles the batch",
          "Changes BPE merges online",
        ],
        answer: 1,
        explain: "It’s a complexity penalty toward smaller parameters.",
      },
      {
        q: "AdamW’s improvement regarding decay is roughly:",
        choices: [
          "Removing all regularization forever",
          "Decoupling weight decay from adaptive gradient moments",
          "Using decay only on biases",
          "Applying decay to token IDs",
        ],
        answer: 1,
        explain: "Decoupled decay is the point of AdamW.",
      },
      {
        q: "Weight decay is best treated as:",
        choices: [
          "A fixed universal constant for all models",
          "A hyperparameter to tune with your training setup",
          "Equal to dropout always",
          "The same as gradient clipping",
        ],
        answer: 1,
        explain: "Optimal decay depends on model, data, and other hparams.",
      },
    ],
  },

  "grad-clip": {
    objectives: [
      "Describe global norm clipping",
      "Explain how it reduces loss spikes",
      "Know it’s cheap insurance during LLM training",
    ],
    estMinutes: 5,
    sections: [
      {
        title: "Cap the step",
        body: `If the gradient vector’s norm exceeds \`max_norm\`, rescale it:

\`\`\`
g ← g · min(1, max_norm / ‖g‖)
\`\`\`

Direction preserved; magnitude capped.`,
      },
      {
        title: "Why LLMs like it",
        body: `Rare batches produce huge gradients → explosive updates and **loss spikes**. Clipping softens those events without changing the usual small-gradient steps much.

The interventions series saw fewer spikes and better final loss with clipping enabled.`,
      },
    ],
    takeaways: [
      "Clip global grad norm to a max",
      "Helps with rare explosions",
      "Common default in LM training code",
    ],
    quiz: [
      {
        q: "Gradient clipping by global norm:",
        choices: [
          "Always zeros all gradients",
          "Rescales gradients when ‖g‖ exceeds a threshold",
          "Removes the FFN",
          "Increases LR automatically",
        ],
        answer: 1,
        explain: "If norm is too large, scale g down to max_norm.",
      },
      {
        q: "Clipping is especially useful against:",
        choices: [
          "Slow tokenizers",
          "Occasional exploding gradients / loss spikes",
          "Having too much disk space",
          "Softmax being defined",
        ],
        answer: 1,
        explain: "It tames rare huge updates.",
      },
      {
        q: "After clipping, the direction of the gradient vector is:",
        choices: [
          "Randomized",
          "Basically preserved (only scale changes when clipping triggers)",
          "Always flipped",
          "Projected onto the vocabulary simplex only",
        ],
        answer: 1,
        explain: "Norm clipping is a positive scalar rescale.",
      },
    ],
  },

  "batches-tensors": {
    objectives: [
      "Read shapes [batch, seq, d_model]",
      "Explain why batching helps GPUs and gradients",
      "Introduce gradient accumulation as virtual batching",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Tensors of sequences",
        body: `One sequence of embeddings: \`[seq, d]\`.  
A batch: \`[batch, seq, d]\`.  

Linear layers and attention use batched matmuls so the same weights process many sequences at once.`,
      },
      {
        title: "Tradeoffs",
        body: `- Larger batch → better utilization, less noisy gradients  
- Larger batch → more VRAM  

When VRAM is tight, **gradient accumulation** runs micro-batches, sums grads, then steps — simulating a large batch.`,
      },
    ],
    takeaways: [
      "Batch dim stacks independent sequences",
      "Bigger batches: smoother grads, more memory",
      "Accumulation ≈ large batch on small GPUs",
    ],
    quiz: [
      {
        q: "In [batch, seq, d_model], seq is:",
        choices: [
          "The vocabulary size",
          "The number of tokens in each sequence",
          "The number of GPUs only",
          "The learning rate",
        ],
        answer: 1,
        explain: "Sequence length dimension.",
      },
      {
        q: "Smaller batches tend to produce gradients that are:",
        choices: [
          "Exactly zero always",
          "Noisier estimates of the full-data gradient",
          "Illegal in PyTorch",
          "Independent of the loss",
        ],
        answer: 1,
        explain: "Fewer samples → higher variance updates.",
      },
      {
        q: "Gradient accumulation is used to:",
        choices: [
          "Delete residuals",
          "Mimic larger effective batch sizes without fitting the full batch in memory",
          "Speed up BPE",
          "Avoid softmax",
        ],
        answer: 1,
        explain: "Sum grads over micro-batches before optimizer.step().",
      },
    ],
  },

  "base-training": {
    objectives: [
      "Define pretraining / base model training",
      "Contrast base models with instruction-tuned assistants",
      "Recall that full from-scratch runs are feasible at GPT-2-small scale",
    ],
    estMinutes: 7,
    sections: [
      {
        title: "Pretraining",
        body: `**Base model training** = minimize next-token CE on huge unlabeled text. No “User/Assistant” format required. Result: a model that continues text, completes code, etc., in the distribution of its data.`,
      },
      {
        title: "Series milestones",
        body: `- Chapter-scale toy training on small text  
- Full **GPT-2-small-class** train on a consumer RTX 3090 (~days)  
- Multi-GPU **DDP** in the cloud  
- Compare against OpenAI GPT-2 weights  

You can learn the whole loop without a supercomputer — patience and careful engineering still required.`,
      },
      {
        title: "What you get",
        body: `A base model is a strong prior on language. It is **not** yet a helpful chatbot until you fine-tune or carefully prompt (transcript hack). Pretraining quality still sets the ceiling for later SFT.`,
      },
    ],
    takeaways: [
      "Base train = unlabeled next-token LM",
      "GPT-2-small from scratch is a serious but accessible project",
      "SFT builds on this foundation",
    ],
    quiz: [
      {
        q: "Base (pretrained) models are primarily trained with:",
        choices: [
          "Human preference RL only",
          "Next-token prediction on large text corpora",
          "Manual if/else rules",
          "ImageNet labels only",
        ],
        answer: 1,
        explain: "Causal language modeling on raw text.",
      },
      {
        q: "After pretraining alone, a model is typically:",
        choices: [
          "Guaranteed safe and aligned",
          "A general text continuator, not necessarily an instruction follower",
          "Unable to produce any text",
          "Only able to classify spam",
        ],
        answer: 1,
        explain: "Instruction behavior usually needs SFT / preference tuning.",
      },
      {
        q: "The series showed GPT-2-small-scale pretraining:",
        choices: [
          "Requires 10,000 GPUs minimum",
          "Can be done on a single high-end consumer GPU given time",
          "Cannot use open datasets",
          "Skips the loss function",
        ],
        answer: 1,
        explain: "RTX 3090 multi-day runs were part of the journey.",
      },
    ],
  },

  "classification-ft": {
    objectives: [
      "Describe attaching a classification head",
      "Contrast with generative LM heads",
      "See why FT is cheaper than pretraining",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Reuse the backbone",
        body: `Take a pretrained transformer. Instead of (or in addition to) vocab logits, pool a representation (often the **last token** hidden state in causal models) and apply a small linear layer to *K* class logits.

Train on labeled pairs (text → class) with CE. Most of the network already understands language; you adapt it.`,
      },
      {
        title: "Why it works",
        body: `Pretraining built features useful for many tasks. Classification FT is a light touch compared to 100B-token pretraining — hours or minutes depending on size.`,
      },
    ],
    takeaways: [
      "Swap/add a K-way head on frozen or tuned backbone",
      "Labeled data, CE over classes",
      "Cheap relative to pretraining",
    ],
    quiz: [
      {
        q: "Classification fine-tuning typically predicts:",
        choices: [
          "The entire vocabulary distribution only",
          "A small set of class labels",
          "BPE merges",
          "Learning rates",
        ],
        answer: 1,
        explain: "Task head outputs class logits.",
      },
      {
        q: "Compared to pretraining, classification FT usually needs:",
        choices: [
          "More unlabeled tokens than the whole internet",
          "Far less compute and a labeled dataset",
          "A new tokenizer invented from scratch always",
          "No loss function",
        ],
        answer: 1,
        explain: "You’re adapting existing weights to labels.",
      },
      {
        q: "In causal LMs, a common features for classification is:",
        choices: [
          "The hidden state at the last token",
          "A random embedding row",
          "The dropout mask",
          "The square of the LR",
        ],
        answer: 0,
        explain: "Last position aggregates left context under causal attention.",
      },
    ],
  },

  "instruction-ft": {
    objectives: [
      "Describe instruction–response SFT",
      "Explain loss on response tokens",
      "Note evaluation beyond CE loss",
    ],
    estMinutes: 8,
    sections: [
      {
        title: "Supervised fine-tuning (SFT)",
        body: `Format examples as instructions (and optional inputs) plus target **responses**. Still next-token CE, but the important tokens are the assistant’s answer — often mask loss on the prompt side.

Distribution shifts from “web text continuum” toward “helpful answer after a question.”`,
      },
      {
        title: "Evaluation",
        body: `Automatic metrics + human review + **LLM-as-a-judge**. The series found that better pretrain loss does **not** perfectly predict instruction quality — measure what you care about.`,
      },
      {
        title: "Beyond SFT",
        body: `Production assistants often add preference optimization (RLHF, DPO, …). The book/series focus on SFT is the essential first step from base → useful.`,
      },
    ],
    takeaways: [
      "SFT = LM loss on instruction datasets",
      "Teaches format and following",
      "Judge usefulness directly, not only PPL",
    ],
    quiz: [
      {
        q: "Instruction fine-tuning datasets typically look like:",
        choices: [
          "Raw HTML only with no targets",
          "Instruction (+ input) paired with a target response",
          "Only class labels 0/1",
          "Random noise tensors",
        ],
        answer: 1,
        explain: "SFT uses supervised instruction–response pairs.",
      },
      {
        q: "During SFT, loss is most important on:",
        choices: [
          "Padding tokens only",
          "The response tokens the model should learn to generate",
          "The optimizer hyperparameters",
          "Unused embedding rows only",
        ],
        answer: 1,
        explain: "Often mask prompt tokens; train on answers.",
      },
      {
        q: "Lower pretraining loss always means better instruction following:",
        choices: [
          "True always",
          "False — correlation is imperfect; task eval matters",
          "True only for batch size 1",
          "True only with dropout 0.9",
        ],
        answer: 1,
        explain: "Series results: usefulness ≠ loss ranking perfectly.",
      },
    ],
  },

  "transcript-hack": {
    objectives: [
      "Explain prompting a base model as a dialogue transcript",
      "Know limits vs true instruction tuning",
      "See chat as partly a formatting phenomenon",
    ],
    estMinutes: 5,
    sections: [
      {
        title: "Fake a dialogue",
        body: `Base models continue text. If you feed:

\`\`\`
User: What is 2+2?
Assistant:
\`\`\`

the continuation often stays in an “Assistant” voice. You’re steering the distribution with **format**, not changing weights.`,
      },
      {
        title: "Limits",
        body: `Works surprisingly well for demos; unreliable for complex instructions, safety, and consistency. SFT still wins for real assistants. The hack is pedagogically gold: it shows generation = continuation.`,
      },
    ],
    takeaways: [
      "Prompt shape can elicit chatty behavior from base LMs",
      "No weight update required",
      "Not a substitute for SFT at quality",
    ],
    quiz: [
      {
        q: "The transcript hack primarily relies on:",
        choices: [
          "Gradient ascent on the tokenizer",
          "Formatting the prompt like a dialogue so continuation looks like an answer",
          "Removing the causal mask",
          "Doubling d_model at runtime",
        ],
        answer: 1,
        explain: "It’s prompt formatting / distribution steering.",
      },
      {
        q: "Compared to instruction SFT, the transcript hack:",
        choices: [
          "Always produces safer models",
          "Is weaker and less reliable, but needs no fine-tuning",
          "Changes all weights permanently",
          "Deletes the need for embeddings",
        ],
        answer: 1,
        explain: "Zero-shot formatting ≠ trained instruction following.",
      },
      {
        q: "This trick works because base LMs are trained to:",
        choices: [
          "Only output class labels",
          "Continue text in the style of their context",
          "Ignore the prompt",
          "Optimize BLEU only",
        ],
        answer: 1,
        explain: "Next-token models extend patterns present in the prefix.",
      },
    ],
  },

  ddp: {
    objectives: [
      "Explain data parallel training across GPUs",
      "Define effective batch size with world size",
      "Know gradients are synchronized (all-reduce)",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "One model replica per GPU",
        body: `**DistributedDataParallel**: each GPU holds a copy of the model, gets a shard of the batch, runs forward/backward, then **all-reduce** gradients so every replica applies the same update.`,
      },
      {
        title: "Scaling batch and speed",
        body: `Effective batch ≈ per_gpu_batch × num_gpus × accumulation_steps.

More GPUs → faster wall-clock epochs if the network keeps up. The series used multi-GPU cloud boxes after single-3090 runs.`,
      },
    ],
    takeaways: [
      "DDP = data parallel + grad sync",
      "Effective batch scales with world size",
      "Same model, more throughput",
    ],
    quiz: [
      {
        q: "In DDP, what is primarily split across GPUs?",
        choices: [
          "The vocabulary rows randomly each step",
          "Different shards of the training batch (data parallel)",
          "Different layers permanently on different GPUs only (always)",
          "The tokenizer rules",
        ],
        answer: 1,
        explain: "Classic DDP shards data; each GPU has a full model replica.",
      },
      {
        q: "After backward, DDP must:",
        choices: [
          "Delete half the gradients",
          "Synchronize/average gradients across processes",
          "Re-tokenize the corpus",
          "Disable residual connections",
        ],
        answer: 1,
        explain: "All-reduce keeps replicas consistent.",
      },
      {
        q: "If each of 8 GPUs uses batch 4, effective batch (no accum) is:",
        choices: ["4", "8", "32", "2"],
        answer: 2,
        explain: "4 × 8 = 32.",
      },
    ],
  },

  amp: {
    objectives: [
      "Define automatic mixed precision",
      "State the speed/memory vs accuracy tradeoff",
      "Know to measure final loss when enabling AMP",
    ],
    estMinutes: 5,
    sections: [
      {
        title: "Lower precision math",
        body: `**AMP** runs many matmuls in float16 or bfloat16 (faster, less memory) while keeping sensitive parts (and often master weights) in float32.`,
      },
      {
        title: "Quality check",
        body: `The series compared full float32 vs AMP-style training. Often the quality gap is small relative to the speedup — but it’s an empirical question for your stack. Don’t assume; measure test loss.`,
      },
    ],
    takeaways: [
      "AMP = fp16/bf16 where safe + fp32 where needed",
      "Big speed/VRAM wins on modern GPUs",
      "Verify quality on your run",
    ],
    quiz: [
      {
        q: "Mixed precision training aims to:",
        choices: [
          "Use only integers for all weights forever",
          "Use lower-precision arithmetic for speed/memory while preserving stability",
          "Remove floating point entirely from CPUs",
          "Replace CE with MSE always",
        ],
        answer: 1,
        explain: "fp16/bf16 matmuls + careful fp32 bookkeeping.",
      },
      {
        q: "bfloat16 is often preferred over fp16 because:",
        choices: [
          "It has more mantissa bits than fp32",
          "It has a wider exponent range (more fp32-like dynamic range)",
          "It is identical to int8",
          "It disables gradients",
        ],
        answer: 1,
        explain: "bf16 trades precision for range; good for deep nets.",
      },
      {
        q: "Before shipping an AMP config, you should:",
        choices: [
          "Never look at metrics",
          "Compare quality metrics (e.g. loss) against a baseline",
          "Set dropout to 1.0",
          "Remove the validation set",
        ],
        answer: 1,
        explain: "Measure whether precision choices hurt the model.",
      },
    ],
  },

  "grad-accum": {
    objectives: [
      "Describe micro-batching before optimizer.step",
      "Compute effective batch size",
      "Know when to use accumulation",
    ],
    estMinutes: 5,
    sections: [
      {
        title: "Simulate large batches",
        body: `1. Forward/backward micro-batch 1 (don’t step)  
2. Repeat for k micro-batches, **accumulating** gradients  
3. optimizer.step(); zero_grad  

Effective batch ≈ micro_batch × k × num_gpus.`,
      },
      {
        title: "Why",
        body: `Desired batch doesn’t fit in VRAM. Accumulation trades compute time for memory. Critical for local “best config” runs in the interventions series.`,
      },
    ],
    takeaways: [
      "Accumulate grads over micro-batches",
      "Step once per effective batch",
      "Memory saver, not a free lunch in wall time",
    ],
    quiz: [
      {
        q: "During gradient accumulation, optimizer.step() should run:",
        choices: [
          "After every micro-batch always",
          "After the configured number of micro-batches",
          "Never",
          "Only on GPU 0’s tokenizer",
        ],
        answer: 1,
        explain: "Sum k micro-batch grads, then one step.",
      },
      {
        q: "micro_batch=2, accum=8, gpus=1 → effective batch:",
        choices: ["2", "8", "16", "10"],
        answer: 2,
        explain: "2×8=16.",
      },
      {
        q: "Gradient accumulation primarily helps when:",
        choices: [
          "You have infinite VRAM and free electricity",
          "A large batch does not fit in memory",
          "You want to avoid defining a loss",
          "You disable all matmuls",
        ],
        answer: 1,
        explain: "It’s a memory/batch-size tool.",
      },
    ],
  },

  interventions: {
    objectives: [
      "Adopt an ablation mindset for training",
      "List major knobs from the interventions series",
      "Separate signal from run-to-run noise",
    ],
    estMinutes: 7,
    sections: [
      {
        title: "Scientific training",
        body: `Once the pipeline works, improve it **one change at a time** against a baseline: clipping, dropout on/off, LR, weight decay, QKV bias, AMP vs fp32, etc. Stack winners carefully.`,
      },
      {
        title: "Noise is real",
        body: `Repeated runs with different seeds show variance. A tiny loss improvement might be noise. The series trained multiple models to estimate that spread before declaring winners.`,
      },
      {
        title: "Meta-lesson",
        body: `Better CE ≠ always better instruction usefulness. Track the metric that matches your goal. Document configs. Share models (e.g. on Hugging Face) when you can.`,
      },
    ],
    takeaways: [
      "Ablate; don’t change five knobs at once",
      "Estimate noise with repeats",
      "Optimize for the metric you actually care about",
    ],
    quiz: [
      {
        q: "A good intervention experiment:",
        choices: [
          "Changes many hyperparameters at once with no baseline",
          "Compares one change against a fixed baseline",
          "Never records the config",
          "Uses a different tokenizer every step randomly",
        ],
        answer: 1,
        explain: "Control variables; ablate one factor.",
      },
      {
        q: "Why run multiple training seeds?",
        choices: [
          "To estimate run-to-run noise vs real gains",
          "Because one seed is illegal",
          "To avoid using a loss",
          "To force dropout off",
        ],
        answer: 0,
        explain: "Variance estimation prevents false wins.",
      },
      {
        q: "Which was a finding-style theme of the interventions series?",
        choices: [
          "Hyperparameters never matter",
          "Several training choices meaningfully affect loss; measure each",
          "Only BPE changes quality",
          "GPUs are optional for matrix mult",
        ],
        answer: 1,
        explain: "Clipping, dropout, LR, etc. were empirically tested.",
      },
    ],
  },

  "jax-rebuild": {
    objectives: [
      "Value reimplementation as a test of understanding",
      "Describe incremental build (bigram → GPT)",
      "See loss curves as feedback while adding components",
    ],
    estMinutes: 6,
    sections: [
      {
        title: "Capstone mindset",
        body: `After the book and PyTorch path, Giles reimplemented GPT-2-small training in **JAX** from notes — no peeking. First a training loop, then components until the full model trains.`,
      },
      {
        title: "Incremental components",
        body: `Start from a weak baseline (e.g. bigram-style). Add embeddings, attention, depth, etc. **Watch loss fall** when each piece lands. If loss doesn’t improve, your understanding (or code) is wrong — an honest teacher.`,
      },
      {
        title: "Why reimplement?",
        body: `Tutorials can be copied without understanding. A clean-room rebuild proves you own the stack — the real end of “LLM from scratch.”`,
      },
    ],
    takeaways: [
      "Rebuild from notes to verify mastery",
      "Add pieces; use loss as a unit test",
      "Framework change (JAX) forces true understanding",
    ],
    quiz: [
      {
        q: "The JAX capstone emphasizes:",
        choices: [
          "Only reading papers without coding",
          "Reimplementing the model/training stack to prove understanding",
          "Avoiding any loss function",
          "Using closed data only",
        ],
        answer: 1,
        explain: "Clean-room implementation is the mastery check.",
      },
      {
        q: "Building from bigrams up helps because:",
        choices: [
          "You can see each component’s effect on loss",
          "Bigrams remove the need for GPUs forever",
          "Attention becomes unnecessary",
          "Softmax is skipped",
        ],
        answer: 0,
        explain: "Incremental ablations via architecture growth.",
      },
      {
        q: "If adding a component does not improve loss when it should:",
        choices: [
          "Ignore it and ship",
          "Debug understanding/implementation — the curve is feedback",
          "Delete the dataset permanently",
          "Increase vocab to 1",
        ],
        answer: 1,
        explain: "Loss is a harsh but useful critic.",
      },
    ],
  },

  "attention-bias": {
    objectives: [
      "Know Q/K/V linear layers can include bias terms",
      "Recall modern default often bias=False",
      "Treat bias as an empirical knob",
    ],
    estMinutes: 4,
    sections: [
      {
        title: "Bias on projections",
        body: `\`nn.Linear(d, d, bias=True)\` learns an additive bias after the matmul. For Q, K, V projections, older code sometimes left bias on; many modern LLMs set **bias=False** for those layers.`,
      },
      {
        title: "Does it help?",
        body: `The interventions series checked adding attention bias on a GPT-2-small setup — it did **not** meaningfully help. Defaults exist for reasons, but measuring beats folklore.`,
      },
    ],
    takeaways: [
      "QKV bias is optional",
      "Often disabled in modern stacks",
      "Verify on your training run",
    ],
    quiz: [
      {
        q: "Attention Q/K/V bias terms are:",
        choices: [
          "Mandatory for softmax to work",
          "Optional additive parameters on the projection linears",
          "The causal mask itself",
          "The same as weight decay",
        ],
        answer: 1,
        explain: "They’re just Linear biases on QKV maps.",
      },
      {
        q: "Modern LLM practice often sets QKV bias to:",
        choices: ["True always", "False", "Random each step", "Equal to d_model"],
        answer: 1,
        explain: "bias=False is a common modern default for attention projections.",
      },
      {
        q: "In the series’ intervention test, adding attention bias:",
        choices: [
          "Dramatically fixed all loss spikes forever",
          "Did not show a clear meaningful win for their setup",
          "Removed the need for data",
          "Is required by BPE",
        ],
        answer: 1,
        explain: "Empirical result: little help in that experiment.",
      },
    ],
  },
};
