# 🎓 ALMA Colearn

> **Learn *with* an LLM, not just *from* it**

An intelligent learning platform where AI acts as your coach, not an answer machine. Instead of giving you solutions, it asks questions, proposes strategies, and helps you think through problems—designed for students who want to actually learn, not just copy-paste answers.

---

## 📖 Table of Contents

- [🎯 What Makes This Different](#-what-makes-this-different)
- [🚀 Quick Start](#-quick-start)
- [🎮 The Four Learning Modes](#-the-four-learning-modes)
- [🏗️ System Architecture](#️-system-architecture)
- [✅ Testing Guide](#-testing-guide)
- [⚠️ Current Limitations](#️-current-limitations)
- [🔮 Future Vision](#-future-vision)

---

## 🎯 What Makes This Different

### Traditional AI Chat vs. ALMA Colearn

| ChatGPT / Traditional AI | ALMA Colearn |
|--------------------------|--------------|
| You ask → It answers | You ask → It guides |
| Gives direct solutions | Never gives direct answers (in most modes) |
| One-shot interaction | Back-and-forth conversation |
| You copy, maybe learn | You think, definitely learn |
| Passive consumption | Active participation |

### The Core Philosophy

Most students using AI for learning aren't actually learning—they're getting answers. LLMs excel at giving answers, but that's not always what students need.

**ALMA Colearn uses the same powerful LLM, but controls it through carefully crafted prompts to behave like a coach.** It asks questions. It proposes options. It challenges you. It makes you justify your thinking.

**The result?** You actually learn—not because the LLM is smarter, but because *you* are doing the thinking.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** v18 or newer
- **npm** or **pnpm**
- **Groq API key** (free at [console.groq.com](https://console.groq.com))

### Installation

```bash
# Clone the repository
git clone [repository-link]
cd code-generation

# Install dependencies
npm install

# Create environment file
echo "GROQ_API_KEY=your_groq_api_key_here" > .env.local

# Run development server
npm run dev
```

Then open **http://localhost:3000** in your browser.

### Live Demo

A deployed version is available at: **[https://alma-colearn-application.vercel.app/]**  
*(Kindly contact me if you find an issue while visiting the link)*

---

## 🎮 The Four Learning Modes

Each mode transforms how the LLM interacts with you, creating distinct learning experiences.

### 1. 🧑‍🏫 Tutor Mode – Socratic Questioning

**What happens:**  
The LLM never gives you the answer—it only asks guiding questions to help you discover it yourself.

**Example Flow:**
```
You: "My code has a bug but I don't know why"

LLM: "What do you expect to happen at line 12?"
You: "It should add the numbers"

LLM: "What actually happens when you run it?"
You: "It concatenates them as strings"

LLM: "What data type are your inputs? How could you verify that?"
You: "Oh! I need to convert them to integers first"
```

**Stuck?** Request a hint—the LLM gives a nudge, not the solution.

**Why this works:** You do the thinking. The LLM just guides.

---

### 2. 🗺️ Ask Mode – Strategic Plan Chooser

**What happens:**  
Instead of answering directly, the LLM proposes 3 different approaches. You choose one, then the LLM executes it step-by-step.

**Example Flow:**
```
You: "How do I sort a list in Python?"

LLM: "I see three approaches:
  1. Use built-in .sort() (modifies in-place)
  2. Implement bubble sort from scratch (educational)
  3. Use sorted() to create a new list (functional style)
  
Which approach interests you?"

You: "Option 2"

LLM: "Great! Let's build bubble sort step by step:
  Step 1: Compare adjacent elements..."
```

**Why this works:** You learn there are multiple valid solutions, and you choose your learning path.

---

### 3. 💬 Discussion Mode – Structured Dialogue

**What happens:**  
The LLM follows a 4-step structure for deeper conversations:

1. **Your Take** – Paraphrases what you said (checks understanding)
2. **Reflect** – Asks one question about your assumptions
3. **Build** – Adds one new idea or connection
4. **Push Gently** – Offers a different angle to consider

**Example Flow:**
```
You: "AI will replace all programmers"

LLM: 
[Your Take] "So you're concerned that AI automation will make programming jobs obsolete."

[Reflect] "What specific programming tasks do you think AI struggles with today?"

[Build] "Current AI excels at pattern-matching but struggles with system-level design decisions that require understanding business context."

[Push Gently] "What if AI becomes a tool that makes programmers more productive rather than replacing them—like calculators did for mathematicians?"
```

**Why this works:** You see the LLM actively trying to understand you. It builds trust and creates meaningful dialogue.

---

### 4. 📝 Quiz Mode – Justification Required

**What happens:**  
You answer quiz questions, but to get full points, you must explain *why* you chose that answer.

**Grading System:**
- ✅ **Full points** – Correct answer + solid reasoning
- ⚡ **Partial points** – Correct answer, weak justification
- ❌ **No points** – Wrong answer (LLM explains the correct logic)

**Example Flow:**
```
Question: "What's the time complexity of binary search?"
Your Answer: "O(log n)"
Your Justification: "Because we eliminate half the search space each time"

LLM Feedback: "✅ Excellent! You correctly identified both the answer and the halving principle. Full points!"

vs.

Your Answer: "O(log n)"  
Your Justification: "I remember it from class"

LLM Feedback: "⚡ Correct answer, but can you explain WHY it's logarithmic? What's happening at each step? Partial credit."
```

**Why this works:** Prevents lucky guessing. You must demonstrate understanding.

---

## 🎯 Simple User Journey

```
1. Choose a topic 
   ↓ Pick from Math, Physics, Programming, or create custom
   
2. Select learning mode
   ↓ Each mode changes how the LLM behaves
   
3. Start conversation
   ↓ LLM responds according to chosen mode
   
4. Earn points
   ↓ Correct answers + good justifications = rewards
   
5. Track progress
   ↓ Streaks and levels keep you motivated
```

---

## 🏗️ System Architecture

### Tech Stack

| Component | Technology |
|-----------|-----------|
| **Frontend** | Next.js, React, TailwindCSS |
| **LLM Provider** | Groq API (LLM: LLama3 70B) |
| **State Management** | React hooks + localStorage |
| **Deployment** | Vercel |

### How the LLM is Controlled

The magic is in the **prompts Engineering**. Each mode has its own template that strictly defines **LLM** behavior:

**Tutor Mode:**
```
You are a Socratic tutor. Never give the answer. 
Only ask questions. If the student is stuck, offer 
progressive hints—never solutions.
```

**Ask Mode:**
```
Generate exactly 3 distinct approaches. Format as JSON. 
After user chooses, execute step by step with clear explanations.
```

**Discussion Mode:**
```
Follow this structure: 
1) Paraphrase user's point
2) Reflect with one question
3) Build with one new idea
4) Push gently with one alternative perspective
```

**Quiz Mode:**
```
Generate quiz with justification required. 
Grade justifications as good/partial/bad with detailed feedback.
```

### Data Flow

```
┌─────────────┐
│ User Action │ → Pick mode + topic
└──────┬──────┘
       ↓
┌──────────────┐
│ UI Updates   │ → Mode-specific interface
└──────┬───────┘
       ↓
┌──────────────┐
│ User Message │ → Types question/response
└──────┬───────┘
       ↓
┌──────────────────────┐
│ API Route            │ → /api/chat or /api/generate-quiz
│ • Builds prompt      │
│ • Adds history       │
│ • Sets temperature   │
└──────┬───────────────┘
       ↓
┌──────────────┐
│ Groq LLM     │ → Generates response
└──────┬───────┘
       ↓
┌──────────────┐
│ Stream Back  │ → Real-time response display
└──────┬───────┘
       ↓
┌──────────────┐
│ Update State │ → Save points, progress, history
└──────────────┘
```

### Temperature Controls

Different modes use different temperature settings:

- **Quiz Mode:** `0.3` (consistent, factual)
- **Tutor Mode:** `0.5` (focused, structured)
- **Ask Mode:** `0.6` (creative but reliable)
- **Discussion Mode:** `0.7` (exploratory, diverse)

---

## ✅ Testing Guide

### Recommended Testing Path

#### 1️⃣ **Start with Tutor Mode**
- Pick **"Programming"**
- Ask: *"How do I write a loop?"*
- **Observe:** LLM refuses to give code, asks diagnostic questions instead

#### 2️⃣ **Try Ask Mode**
- Ask the same question
- **Observe:** LLM presents 3 distinct approaches
- Choose one and watch step-by-step execution

#### 3️⃣ **Test Discussion Mode**
- Pick topic: *"Is AI dangerous?"*
- **Observe:** 4-step structure (Paraphrase → Reflect → Build → Push)
- Notice how it creates genuine dialogue

#### 4️⃣ **Do a Quiz**
- Pick **"Physics"**
- Answer a question twice:
  - First: Answer without justification
  - Second: Answer with detailed reasoning
- **Observe:** Point difference

#### 5️⃣ **Custom Topic**
- Enter your own topic (e.g., "Climate Change", "Music Theory")
- **Observe:** How LLM adapts across modes

### What to Look For

✅ **Tutor Mode** – Does it stubbornly refuse to give answers?  
✅ **Ask Mode** – Are the 3 plans genuinely different?  
✅ **Discussion Mode** – Does it feel like a real conversation?  
✅ **Quiz Mode** – Does grading reward good reasoning?  
✅ **Points System** – Are points awarded fairly?  

---


## 📊 Quick Reference

### Mode Selection Guide

| Your Goal | Recommended Mode |
|-----------|-----------------|
| Debug a problem | **Tutor Mode** |
| Explore multiple solutions | **Ask Mode** |
| Discuss concepts deeply | **Discussion Mode** |
| Test your knowledge | **Quiz Mode** |

### Point System

| Action | Points Earned |
|--------|--------------|
| Correct quiz answer + good justification | 100 points |
| Correct quiz answer + weak justification | 50 points |
| Wrong answer (with explanation) | 0 points + feedback |
| Completing tutor session | 75 points |
| Thoughtful discussion turn | 25 points |

---


