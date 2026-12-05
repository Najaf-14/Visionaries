# 🌊 Visionaries — Flood Relief Intelligence

### Turning scattered emergency reports into organized relief operations using AI.

**Visionaries** is an AI-powered flood relief intelligence system developed for a hackathon. It is designed to help emergency response teams understand rapidly changing situations, manage limited resources, detect conflicting information, and organize a structured five-day relief response.

Instead of manually going through dozens of messages, reports, and updates, Visionaries uses Generative AI to extract important information and transform it into structured operational insights.

---

## 🚨 The Problem

During flood emergencies, information comes from many different sources:

- Rescue teams
- Government departments
- Local volunteers
- Medical teams
- Shelter management teams
- Community members

These updates are often scattered across WhatsApp messages, emails, documents, and field reports.

This creates several challenges:

- Important information gets lost in large numbers of messages.
- Different reports may contain conflicting figures.
- Resource availability changes quickly.
- Emergency teams struggle to identify the latest reliable information.
- Planning shelter, food, transportation, and medical assistance manually takes time.

In an emergency, delayed or incorrect information can affect relief operations.

## 💡 Our Solution

Visionaries brings emergency information into one intelligent platform.

It uses Gemini AI to understand incoming reports, extract structured facts, and identify possible conflicts between updates.

The backend then processes this information to support a five-day relief plan, while the dashboard provides a centralized view of operational resources and requirements.

**Our goal is to reduce manual information handling and help relief teams make more informed decisions.**

---

## ✨ Key Features

### 🤖 AI-Powered Message Understanding

- Processes emergency messages written in English and Roman Urdu.
- Accepts manual reports and uploaded TXT, PDF, and DOCX files.
- Uses Gemini AI to extract relevant information.
- Converts unstructured reports into structured facts.

### ⚠️ Conflict Detection & Resolution

- Compares information from different reports.
- Identifies changes in affected families and available resources.
- Preserves original sources and supporting evidence.
- Helps operators review conflicting information instead of blindly trusting the latest report.

### 🏕️ Shelter Management

- Tracks reported shelter locations.
- Organizes accommodation requirements and capacity information.
- Helps identify potential shelter shortages.

### 🍱 Food & Supplies Management

- Tracks available food packages and reported requirements.
- Helps identify supply shortages.
- Organizes resource information for relief distribution.

### 🚑 Transport Management

- Tracks available and unavailable rescue vehicles.
- Organizes transportation requirements.
- Supports evacuation planning.

### 🏥 Medical Management

- Organizes information about injured people.
- Tracks reported medical requirements and available medical resources.
- Helps prioritize urgent medical assistance.

### 💰 Budget Management

- Organizes reported budget information.
- Helps monitor financial requirements and available funds when confirmed data exists.

### 👥 Volunteer Management

- Tracks reported volunteer availability.
- Supports volunteer assignment and shift planning.

### 📅 Five-Day Relief Planning

- Organizes relief activities into a five-day plan.
- Covers shelter, food, transport, medical assistance, budget, and volunteer operations.
- Uses available information while keeping unknown values unconfirmed.

### 🔍 AI Execution Trace

- Records AI model executions.
- Displays processing status and token usage.
- Helps developers and operators inspect AI activity and failures.

---

## 🧠 How AI Works in Visionaries

Visionaries uses Generative AI for understanding information, while the backend handles storage, calculations, conflict processing, and validation.

**The workflow:**

```text
Incoming Emergency Messages
           |
           v
      Gemini AI
           |
           v
   Structured Fact Extraction
           |
           v
     Fact Management
           |
           v
    Conflict Detection
           |
           v
    Relief Planning Engine
           |
           v
    Constraint Validation
           |
           v
    Operational Dashboard
```

### Why This Approach?

We do not rely on AI to perform every operation.

- **Gemini AI:** Understands unstructured reports and extracts relevant facts.
- **Backend logic:** Stores information, compares reports, performs calculations, and checks constraints.
- **Frontend:** Presents operational information in an organized dashboard.

This separation helps keep the system more structured and makes operational decisions easier to inspect.

---

## 🛠️ Technology Stack

| Technology      | Usage                                    |
| --------------- | ---------------------------------------- |
| React.js + Vite | Frontend application                     |
| Tailwind CSS    | UI styling                               |
| Framer Motion   | Interface animations                     |
| Lucide React    | Icons                                    |
| Recharts        | Data visualization                       |
| Node.js         | Backend runtime                          |
| Express.js      | REST API development                     |
| Gemini AI       | Generative AI and information extraction |
| JavaScript      | Planning and validation logic            |
| JSON            | Data persistence                         |

---

## 🏗️ Project Architecture

```text
Visionaries/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       └── utils/
│
├── backend/
│   ├── agents/
│   ├── controllers/
│   ├── data/
│   ├── messages/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── server.js
│
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- A Gemini API key

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Visionaries
```

### 2. Run the Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the backend:

```bash
npm run dev
```

### 3. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. Open the Application

```text
http://localhost:5173
```

Backend API:

```text
http://localhost:5000
```

---

## 💾 Data Storage

The current implementation uses JSON-based storage.

| File                   | Purpose              |
| ---------------------- | -------------------- |
| `facts.json`           | Extracted facts      |
| `conflicts.json`       | Conflict records     |
| `currentPlan.json`     | Relief plan          |
| `executionTraces.json` | AI execution history |

---

## 🌍 Expected Impact

Visionaries is designed to support emergency response teams by:

- Reducing the time spent manually reviewing reports.
- Making important emergency information easier to access.
- Highlighting inconsistencies between field updates.
- Improving visibility into available resources and reported needs.
- Supporting more organized relief planning.
- Making AI processing and operational information easier to inspect.

Visionaries is a decision-support system. Its outputs require human review and confirmation before real-world relief operations.

---

## 🔮 Future Scope

- Integration with a dedicated database.
- Live location mapping of affected areas and shelters.
- Real-time emergency notifications.
- More advanced source reliability and conflict resolution.
- Optimized resource allocation.
- Integration with official disaster management and rescue systems.

---

## 🏆 Hackathon Project

**Project Name:** Visionaries – Flood Relief Intelligence

**Category:** Generative AI / AI Agents / Disaster Management

**Core Idea:** Transform unstructured emergency reports into structured information and actionable relief planning insights.

**Built with:** React, Node.js, Express, Gemini AI, and JavaScript.

---

### Built for a simple but important purpose:

**When information is scattered and every minute matters, better coordination can make a difference.** 🌊
