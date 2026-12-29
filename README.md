<p>
<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/hero-narrow-dark.svg">
  <source media="(max-width: 640px)" srcset="assets/hero-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-wide-dark.svg">
  <img src="assets/hero-wide-light.svg" width="100%" alt="Yogesh Gehlot, AI/ML engineer and backend developer in Jodhpur, India. AI that ships. Backends that don't blink. An animated search asks what I build, what my day job is, what I write about and what I do after hours, and finds the three nearest answers to each.">
</picture>
</p>

I'm a software engineer in Jodhpur, India. At work I build Laravel backends at Lucid Outsourcing Solutions. On my own time I build AI applications, and what interests me most is everything around the model: retrieval, auth, schemas and migrations.

[**Portfolio**](https://yogsgehlot.vercel.app) &nbsp;·&nbsp; [**LinkedIn**](https://linkedin.com/in/yogsgehlot) &nbsp;·&nbsp; [**Medium**](https://yogsgehlot.medium.com) &nbsp;·&nbsp; [**X**](https://x.com/yogsgehlot)

## Selected work

### A design workflow that can reject its own design

<p>
<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/workflow-narrow-dark.svg">
  <source media="(max-width: 640px)" srcset="assets/workflow-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/workflow-wide-dark.svg">
  <img src="assets/workflow-wide-light.svg" width="100%" alt="Map of the 18 workflow steps. Requirements, clarification, option comparison, pattern search and architecture lead into security, performance, cost and final reviews. A rejected design goes to a fix step and back through the reviews. An approved one continues to database, API, plan, code, roadmap, report, cost and diagram.">
</picture>
</p>

**AI Software Architecture Generator** turns a product brief into a system architecture, a database design and an API contract. Three reviewers check the draft for security, performance and cost. Then a final review approves it, or sends it to be fixed and reviewed again. After three rounds of fixes it has to move on, so it can't loop forever.

LangGraph, FastAPI, Pydantic, FAISS, Next.js<br>
[The code that decides](https://github.com/yogsgehlot/AI-Software-Architect/blob/b42c34a4ecbaa194a79e8ed4e7fd66b570edebaa/backend/src/workflows/architect_graph.py#L134-L143) &nbsp;·&nbsp; [All 18 steps](https://github.com/yogsgehlot/AI-Software-Architect/blob/b42c34a4ecbaa194a79e8ed4e7fd66b570edebaa/backend/src/workflows/architect_graph.py#L174-L216) &nbsp;·&nbsp; [Repository](https://github.com/yogsgehlot/AI-Software-Architect)

### A music chatbot that can't make up a song

Ask **MusicMind** for "calm Hindi songs for a rainy evening". The language model only reads the request and explains the picks. The songs come from a catalogue of 56,654 tracks, with iTunes search as the backup. It started in 2022 as my university project on ChatterBot, and I rebuilt it in 2026.

LangGraph, FastAPI, scikit-learn, SQLite, Docker<br>
[The workflow](https://github.com/yogsgehlot/Chatbot-Song-Recommender-System/blob/40034a2922421616223c472e93d8a4d5ae9c107d/backend/app/ai/workflow.py#L333-L367) &nbsp;·&nbsp; [Tests](https://github.com/yogsgehlot/Chatbot-Song-Recommender-System/tree/master/backend/tests) &nbsp;·&nbsp; [Repository](https://github.com/yogsgehlot/Chatbot-Song-Recommender-System)

### A document assistant that understands "what about the second one?"

**IntelliResearch AI** answers questions about your PDFs, Word files and images. It rewrites a follow-up into a full question before searching, reranks what it finds with a cross-encoder, and returns its sources with the answer.

FastAPI, FAISS, BM25, PaddleOCR, Ollama, PostgreSQL<br>
[How it works](https://yogsgehlot.vercel.app/#projects)

## Results, reported as they came out

<p>
<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/results-narrow-dark.svg">
  <source media="(max-width: 640px)" srcset="assets/results-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/results-wide-dark.svg">
  <img src="assets/results-wide-light.svg" width="100%" alt="Three charts. Churn: the chosen model has 73.1% accuracy and catches 77.8% of leaving customers, the other has 80.4% accuracy and catches 57.2%. Loan default: XGBoost and logistic regression both score 0.727 ROC-AUC, random forest 0.717. Fraud: one in 579 card transactions is fraudulent.">
</picture>
</p>

- **[Customer churn](https://github.com/yogsgehlot/customer-churn-prediction-mlops):** I chose the less accurate model. Missing a customer who is about to leave costs more than calling one who would have stayed.
- **[Loan default](https://github.com/yogsgehlot/loan-default-risk-prediction-system):** XGBoost only matched logistic regression, so the extra complexity didn't raise the score.
- **[Card fraud](https://github.com/yogsgehlot/AI-Powered-Fraud-Detection-System):** 492 frauds among 284,315 normal transactions. Accuracy tells you almost nothing here.

All three use public datasets.

## Writing

**AI Unfolded** is my Medium series on machine learning, from the basics to large language models. Intuition first, then the maths, then Python you can run.

<!-- writing:start -->
- [Large Language Models Explained: How LLMs Actually Work](https://yogsgehlot.medium.com/large-language-models-explained-how-llms-actually-work-30fd80d405d1) · 29 Dec 2026
- [Generative AI Explained: How Machines Actually Create Text, Images, Video, and Music](https://yogsgehlot.medium.com/generative-ai-explained-how-machines-actually-create-text-images-video-and-music-b10146d864e3) · 24 Dec 2026
- [How Do Computers Understand Human Language? From Tokenization to BERT](https://yogsgehlot.medium.com/how-do-computers-understand-human-language-from-tokenization-to-bert-3b24e7bab1e1) · 18 Dec 2026
- [CNNs, RNNs, and Transformers Explained: Beyond Basic Neural Networks](https://yogsgehlot.medium.com/cnns-rnns-and-transformers-explained-beyond-basic-neural-networks-ab83904a62d2) · 15 Dec 2026
- [From Machine Learning to Neural Networks: How Does Deep Learning Actually Work?](https://yogsgehlot.medium.com/from-machine-learning-to-neural-networks-how-does-deep-learning-actually-work-9fd8eecf8ab5) · 11 Dec 2026
<!-- writing:end -->

[All articles](https://yogsgehlot.medium.com)

## What I work with

<table>
  <tr><th align="left">At work</th><td>Laravel, PHP, MySQL, REST APIs, JWT and session auth, role-based access control</td></tr>
  <tr><th align="left">In my projects</th><td>Python, FastAPI, LangGraph, FAISS, scikit-learn, XGBoost, PostgreSQL, Docker, Next.js, TypeScript</td></tr>
  <tr><th align="left">Learning now</th><td>Quantum computing, Model Context Protocol, GraphRAG</td></tr>
</table>

## After hours

I make beats as [YogsBeatz](https://www.youtube.com/@yogsbeatz): trap, lo-fi and remakes of classic Hindi songs. I also build with Arduino and ESP32, and a love of mathematics has pulled me into quantum computing.

Got a hard problem? [Let's talk](https://yogsgehlot.vercel.app/#contact).

<sub>The figures on this page are drawn by [a script in this repo](scripts/figures.mjs), and [another one](scripts/writing.mjs) keeps the article list fresh.</sub>
