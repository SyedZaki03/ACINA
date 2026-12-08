# ACINA — AI Contract Intelligence and Negotiation Assistant

ACINA is a web-based contract intelligence project that combines a React interface, a Node.js API, MongoDB, and a Python BERT model worker. It is designed to help users inspect contract documents, understand predicted contract categories, and explore AI-generated explanations.

> **Project status:** Academic / portfolio project. Model inference requires local model artifacts and the required API configuration; see the setup notes below.

## Core capabilities

- **Account management:** User registration, login, and profile endpoints.
- **PDF contract analysis:** Upload a PDF, extract its text, and classify the document with a BERT sequence-classification model.
- **Prediction details:** Return the predicted contract category, confidence, and top predictions.
- **AI explanations:** Generate an explanation of the classification using the Groq API.
- **Analysis history:** Store and retrieve a user's previous contract analyses.
- **Web interface:** React-based frontend built with Vite.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios, Framer Motion |
| Backend | Node.js, Express, MongoDB, Mongoose, JWT |
| Machine learning | Python, PyTorch, Hugging Face Transformers, BERT |
| AI explanations | Groq API |
| Document processing | PDF parsing |

## Repository structure

```text
ACINA/
├── frontend/          # React + Vite application
└── Backend/           # Express API and Python model worker
    ├── bert_model/    # Local model files (not included in Git)
    ├── model_worker.py
    ├── model_client.js
    ├── server.js
    └── package.json
```

## Prerequisites

- Node.js and npm
- Python 3
- MongoDB (local instance or MongoDB Atlas)
- A Groq API key for AI-generated explanations
- The trained BERT model files expected by the Python worker

The model worker loads its tokenizer and classification model from `Backend/bert_model`, and reads the label mapping from `Backend/label_encoder.pkl`. The model directory is ignored by Git, so make sure the required model files are available locally before starting the backend.

## Local setup

### 1. Clone the repository

```bash
git clone https://github.com/SyedZaki03/ACINA.git
cd ACINA
```

### 2. Configure the backend

```bash
cd Backend
npm install
```

Create a `.env` file inside `Backend/`:

```env
PORT=8000
MONGODB_URI=mongodb://localhost:27017/acina
GROQ_API_KEY=your_groq_api_key
```

Use your own MongoDB connection string and Groq API key. Do not commit real credentials.

Install the Python packages used by the worker:

```bash
python -m pip install torch transformers scikit-learn
```

Make sure the trained model artifacts are present in `Backend/bert_model/` and that `Backend/label_encoder.pkl` is available.

Start the API:

```bash
npm start
```

The backend defaults to port `8000`.

### 3. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will print the local development URL in the terminal.

## Important notes

- Contract classification depends on the trained model artifacts being present and compatible with the installed Python packages.
- AI-generated explanations require a valid `GROQ_API_KEY`.
- The application processes PDF text; scanned PDFs may require OCR support, which is not documented as part of the current implementation.
- This project is intended for demonstration and learning. AI-generated output is not legal advice and should not replace review by a qualified legal professional.

## Future improvements

- Add a reproducible Python requirements file and model download/setup instructions.
- Provide sample environment files without secrets.
- Add automated tests and API documentation.
- Add screenshots and a short product walkthrough.

---

Built as a software engineering project by [Syed Zaki Ul Hassan](https://github.com/SyedZaki03).
