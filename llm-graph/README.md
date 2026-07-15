# LLM from Scratch — Concept Graph + Learn Mode

Interactive web app to **learn how large language models work** with full lessons, quizzes, and a concept graph — based on [Giles Thomas’s *Writing an LLM from scratch*](https://www.gilesthomas.com/llm-from-scratch) series.

## Features

- **35 lessons** along a guided learning path (foundations → attention → blocks → loss → training → fine-tuning → scaling)
- **105 quiz questions** (3 per lesson) with explanations; pass at ≥ 2/3 correct
- **Progress saved** in `localStorage` (this browser only)
- **Force-directed concept graph** with links between ideas
- **Architecture overview** and browsable index
- Links back to original series posts (CC BY 4.0)

## Run

```bash
cd llm-graph
python3 -m http.server 8080
# open http://localhost:8080
```

## How to learn

1. Click **Learn** or **Start learning** in the sidebar  
2. Read objectives, sections, and takeaways  
3. Take the quiz at the bottom of each lesson  
4. Green checks mark passed lessons on the path, sidebar, and graph  
5. Use **Prev / Next** or the path list to navigate  

Deep links:

```
http://localhost:8080/?learn=qkv
http://localhost:8080/?concept=causal-attention&mode=learn
```

## Project layout

```
llm-graph/
  index.html
  css/styles.css
  js/app.js
  data/graph.js      # concept graph nodes & edges
  data/lessons.js    # full lesson text + quizzes
  README.md
```

## Credits

Educational synthesis of the series and Sebastian Raschka’s *Build a Large Language Model (from Scratch)*. Original posts © Giles Thomas, [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/).
