# ACINA — AI Contract Intelligence and Negotiation Assistant

**ACINA** is an academic and portfolio project exploring how AI can support contract workflows. The repository combines a React web interface, a Node.js/Express API, MongoDB persistence, a Python BERT classification worker, and an LLM-powered contract assistant.

The application includes interface areas for contract generation, risk analysis, a contract library, templates, and negotiation assistance. The current backend's documented machine-learning pipeline classifies uploaded PDF contract text with a locally supplied BERT model; Groq is used for AI-generated conversational explanations.

> **Project status:** Active development / academic portfolio project. This is a demonstration system, not a production legal service. Model inference depends on local model artifacts, and AI-generated content must be reviewed by a qualified professional.

## Project highlights

- **React dashboard:** Routes for the dashboard, contract generation, risk analysis, contract library, templates, settings, and negotiation interface.
- **Account authentication:** Registration and login endpoints using password hashing and JWT-based authentication.
- **PDF ingestion:** Accepts PDF uploads for text extraction, with a 10 MB upload limit in the current Express server.
- **BERT classification:** A Python worker loads a locally provided Hugging Face BERT sequence-classification model and returns predicted labels and confidence scores.
- **AI assistant:** Uses the Groq API for contract-related chat and explanations.
- **MongoDB persistence:** Stores user and contract-analysis data.
- **Frontend routing:** React Router organizes public pages and dashboard tools.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios, Framer Motion |
| API | Node.js, Express 4 |
| Database | MongoDB, Mongoose |
| Authentication | bcryptjs, JSON Web Tokens |
| ML worker | Python, PyTorch, Hugging Face Transformers, scikit-learn |
| LLM integration | Groq SDK |
| Document processing | PDF parsing |

## Repository structure

```text
ACINA/
├── Backend/
│   ├── bert_model/       # Local model configuration/weights (model files may be untracked)
│   ├── model_worker.py  # Python BERT inference worker
│   ├── model_client.js  # Node-to-Python worker communication
│   ├── server.js        # Express API and application routes
│   ├── auth.js          # Password hashing and JWT authentication
│   ├── database.js      # MongoDB connection
│   ├── chatbot.js       # Groq-powered assistant
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/       # Public pages and dashboard modules
│   │   └── ...
│   └── package.json
├── .gitignore
└── README.md
```

## Requirements

- Node.js and npm.
- Python 3.
- MongoDB local instance or MongoDB Atlas.
- A Groq API key for the LLM assistant.
- The trained BERT model files required by the Python worker.

The Python worker expects model files in `Backend/bert_model/` and the label mapping at `Backend/label_encoder.pkl`. Large model weight files are excluded from Git, so cloning this repository alone may not provide everything needed to run inference. Obtain the compatible trained model artifacts separately and place them in the expected locations.

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/SyedZaki03/ACINA.git
cd ACINA
```

### 2. Install backend dependencies

```bash
cd Backend
npm install
```

Create `Backend/.env`:

```env
PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017/acina
GROQ_API_KEY=replace_with_your_groq_api_key
SECRET_KEY=replace_with_a_long_random_secret
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

Use your own database connection string and generate a strong, private JWT secret. Never commit this file or real credentials.

### 3. Install Python worker dependencies

Create and activate a virtual environment from the `Backend` directory:

```bash
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source venv/bin/activate
```

Install the Python packages used by the worker:

```bash
python -m pip install --upgrade pip
python -m pip install torch transformers scikit-learn
```

Install a PyTorch build compatible with your operating system and hardware. Place the compatible BERT model files in `Backend/bert_model/` and ensure `Backend/label_encoder.pkl` exists.

### 4. Start the backend

From the `Backend` directory:

```bash
npm start
```

The Express server uses port `8000` by default unless `PORT` is set.

### 5. Install and start the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Use the local URL printed by Vite in the terminal.

## Configuration reference

| Variable | Purpose |
| --- | --- |
| `PORT` | Express API port (default: `8000`) |
| `MONGODB_URI` | MongoDB connection string |
| `GROQ_API_KEY` | API key for Groq-powered chat |
| `SECRET_KEY` | Secret used to sign and verify JWTs |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT access-token lifetime in minutes |

## Important implementation notes

- Contract classification requires the compatible local BERT model artifacts and label encoder.
- The model worker truncates/tokenizes input to a maximum sequence length of 512 tokens; very long contracts may therefore not be analyzed in full by the current classifier.
- AI chat requires a valid Groq API key and an available network connection.
- PDF text extraction does not by itself guarantee OCR for scanned/image-only documents.
- Model output and LLM responses can be incomplete or incorrect. Always verify important findings against the original agreement.
- The current project is for learning and demonstration. It is not legal advice and must not be used as a substitute for review by a qualified lawyer in the relevant jurisdiction.

## Security and responsible use

- Keep API keys, database credentials, and JWT secrets in local environment variables.
- Restrict CORS to trusted frontend origins before any deployment; the current development server configuration is permissive.
- Use HTTPS and appropriate rate limiting, validation, logging, and access controls before exposing the service publicly.
- Do not upload confidential contracts unless you have permission and understand where document text is processed.
- Review AI-generated analysis and negotiation suggestions before relying on them.

## Roadmap

- Add a pinned, reproducible Python dependency file for the model worker.
- Document a secure and reproducible model-artifact setup process.
- Add automated backend, frontend, and model-worker tests.
- Add screenshots and a short product walkthrough.
- Strengthen deployment configuration, CORS policy, rate limiting, and operational monitoring.

---

Developed as a Software Engineering project by [Syed Zaki Ul Hassan](https://github.com/SyedZaki03).
