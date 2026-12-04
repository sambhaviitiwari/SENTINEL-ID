# SENTINEL-ID
### AI-Powered Multimodal Digital Identity & Synthetic Media Security System

**SENTINEL-ID** is a security-focused digital evidence analysis platform designed to support document inspection, identity-related analysis, synthetic-media analysis workflows, and structured investigation management.

Built using React, FastAPI, and Python, the platform combines a web-based investigation dashboard with a modular backend analysis pipeline. It provides a centralized environment for submitting digital evidence, reviewing available analysis findings, managing investigation cases, and generating structured PDF reports.

---

## Live Application

| Component | Link |
|---|---|
| Live Frontend | https://sentinel-id-one.vercel.app |
| Backend API | https://sentinel-id.onrender.com |
| API Documentation | https://sentinel-id.onrender.com/docs |
| GitHub Repository | https://github.com/sambhaviitiwari/SENTINEL-ID |

The frontend and backend are deployed separately, with the React application communicating with the FastAPI service through its configured API endpoint.

---

## Overview

Digital evidence can be difficult to inspect consistently when files, investigation records, and analysis results are scattered across different tools. SENTINEL-ID provides a centralized environment for organizing evidence and reviewing the results of supported automated checks.

The platform is structured around four core areas:

- **Evidence Management** — Upload and associate digital evidence with investigation cases.
- **Document Intelligence** — Collect document metadata and perform supported document-level checks.
- **Identity Analysis** — Provide a modular foundation for identity-related evidence analysis.
- **Synthetic Media Security** — Organize synthetic-media analysis within the broader investigation workflow.

Analysis findings and risk indicators are presented through a command-center interface designed to make investigation records easier to navigate and review.

---

## Key Capabilities

### 1. Digital Evidence Management

- Evidence upload and file handling through the backend API.
- Investigation case registration and retrieval.
- Case-specific evidence and analysis records.
- Structured findings for individual investigations.
- PDF investigation report generation.
- Unique investigation case identifiers.

### 2. Document Intelligence

- File type and image metadata inspection.
- Image dimensions and readability checks where applicable.
- SHA-256 cryptographic file fingerprint generation.
- Structured reporting of available evidence metadata.
- A modular framework for additional document-forensics checks.

### 3. Multimodal Analysis Architecture

- Separate modules for document, face, identity, and synthetic-media workflows.
- A unified pipeline for processing evidence and collecting findings.
- Risk-level and risk-score fields for presenting analysis outcomes.
- An inconclusive result category for cases where available checks do not justify a stronger conclusion.
- Experimental Vision Transformer (ViT) classifier integration for local synthetic-media analysis.

### 4. Investigation Command Center

- Dark, security-oriented dashboard design.
- Centralized case overview and case registry.
- Evidence upload interface.
- Investigation timeline and system status panels.
- Case-level access to recorded analysis results.
- PDF report access from investigation records.

### 5. Backend and Data Management

- FastAPI-based REST API.
- SQLAlchemy ORM and SQLite database integration.
- Case records within the configured database environment.
- CORS configuration for local development and separately hosted frontend applications.
- Interactive API documentation through Swagger UI.

---

## System Architecture

SENTINEL-ID follows a modular client-server architecture.

```mermaid
flowchart TD
    A[Investigator] --> B[React Web Interface]
    B --> C[FastAPI REST API]
    C --> D[Evidence Processing Pipeline]

    D --> E[Document Analysis]
    D --> F[Face Analysis]
    D --> G[Identity Analysis]
    D --> H[Synthetic Media Analysis]

    E --> I[Risk Assessment and Findings]
    F --> I
    G --> I
    H --> I

    C --> J[SQLAlchemy Data Layer]
    J --> K[(SQLite Database)]

    I --> L[Case Results and PDF Reports]
    L --> B
```

### Architecture Components

| Component | Responsibility |
|---|---|
| React frontend | Investigation interface and evidence workflows |
| FastAPI backend | HTTP endpoints and application logic |
| Analysis pipeline | Coordinates supported evidence checks |
| Document analysis | Document and file-level inspection |
| Face analysis | Face detection and classifier workflow |
| Identity analysis | Identity-analysis module foundation |
| Synthetic-media analysis | Synthetic-media analysis workflow |
| SQLAlchemy | Database interaction and ORM |
| SQLite | Investigation and case storage |
| Report generation | PDF investigation reports |

The modular architecture separates the user interface, API, analysis logic, and persistence layer to support maintainability and future extension.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| UI and icons | CSS, Lucide React |
| Backend | Python, FastAPI, Uvicorn |
| Data validation | Pydantic |
| Database | SQLite, SQLAlchemy |
| Image processing | Pillow, OpenCV |
| Machine learning | PyTorch, Transformers |
| Model architecture | Vision Transformer (ViT) |
| Document handling | pypdf |
| Report generation | ReportLab |
| Version control | Git, GitHub |
| Frontend hosting | Vercel |
| Backend hosting | Render |

---

## Project Structure

```text
SENTINEL-ID/
│
├── backend/
│   ├── api/
│   │   └── routes.py
│   │
│   ├── core/
│   │   └── pipeline.py
│   │
│   ├── db/
│   │   ├── database.py
│   │   └── models.py
│   │
│   ├── modules/
│   │   ├── document_analysis/
│   │   ├── face_analysis/
│   │   ├── identity_analysis/
│   │   └── synthetic_media/
│   │
│   ├── schemas/
│   └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   │
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── .github/
│   └── CODEOWNERS
│
├── requirements.txt
├── render.yaml
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

Install the following before running the application:

- Python 3.13.x with compatible dependencies.
- Node.js and npm.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/sambhaviitiwari/SENTINEL-ID.git
cd SENTINEL-ID
```

### 2. Set Up the Backend

Create a Python virtual environment.

**Windows Command Prompt:**

```cmd
python -m venv .venv
.venv\Scripts\activate
```

Install the backend dependencies:

```cmd
python -m pip install --upgrade pip
pip install -r requirements.txt
```

The synthetic-media classifier additionally requires compatible PyTorch and Transformers installations and the corresponding model files. These are not included in the base requirements file or GitHub repository.

Start the backend from the repository root:

```cmd
python -m uvicorn backend.main:app --reload --port 8001
```

Backend endpoints:

- API root: http://127.0.0.1:8001/
- Health check: http://127.0.0.1:8001/health
- Interactive API documentation: http://127.0.0.1:8001/docs

### 3. Set Up the Frontend

Open a second terminal in the repository root:

```cmd
cd frontend
npm install
```

Create a local environment file:

```cmd
copy .env.example .env.local
```

Configure the local backend URL:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8001
```

Start the frontend:

```cmd
npm run dev
```

Open the local URL displayed by Vite, normally:

http://localhost:5173

Keep both the backend and frontend terminals running while using the local application.

### 4. Build the Frontend

Run this command from the `frontend` directory:

```cmd
npm run build
```

Vite generates the optimized production assets in:

```text
frontend/dist/
```

---

## AI Model Requirements and Limitations

The synthetic-media analysis module includes an experimental Vision Transformer (ViT) image-classification workflow.

The local classifier uses model files stored in:

```text
data/models/virtus/
```

The model requires:

- Compatible PyTorch and Transformers installations.
- The model configuration and image processor files.
- The trained model weights.
- A compatible face-detection component for the configured analysis pipeline.

The model weights and local model assets are not included in this GitHub repository.

### Hosted AI Availability

The current public deployment runs its backend on the Render Free plan.

The hosted service supports the deployed investigation and evidence-management functionality, but the experimental ViT classifier is **not deployed as an operational hosted inference service**.

The classifier can be explored in a suitably configured local development environment. Hosted synthetic-media classification should be considered unavailable in the current release.

Analysis results may therefore be marked inconclusive when the required AI components are unavailable or when the available checks are insufficient.

The classifier is experimental. Its predictions and confidence scores should not be treated as independently validated forensic conclusions.

---

## API Reference

The backend exposes REST endpoints for system checks, evidence analysis, and investigation records.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Application information |
| GET | `/health` | Backend health check |
| POST | `/api/v1/analyze` | Submit evidence for analysis |
| GET | `/api/v1/cases` | Retrieve registered cases |
| GET | `/api/v1/cases/{case_id}` | Retrieve a case by its identifier |
| GET | `/api/v1/cases/{case_id}/report` | Generate a PDF investigation report |

The analysis endpoint accepts evidence through the configured multipart file-upload workflow.

Response details depend on the analysis performed and the evidence supplied.

Use the interactive Swagger UI to inspect the actual request schemas, response formats, and available operations:

https://sentinel-id.onrender.com/docs

---

## Configuration and Deployment

### Frontend API Configuration

The frontend reads its backend URL from the `VITE_API_BASE_URL` environment variable.

For local development:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8001
```

For the hosted frontend, configure the variable with the deployed backend URL:

```dotenv
VITE_API_BASE_URL=https://sentinel-id.onrender.com
```

Do not place API secrets, database credentials, or private keys in frontend environment variables. Variables prefixed with `VITE_` are exposed to the browser bundle.

### Backend CORS Configuration

The backend allows local Vite development origins and supports an additional frontend origin through the `FRONTEND_ORIGIN` environment variable.

For the current deployment, the frontend origin is:

```text
https://sentinel-id-one.vercel.app
```

### Hosting Architecture

| Service | Platform | Purpose |
|---|---|---|
| Frontend | Vercel | React web application |
| Backend | Render | FastAPI REST API |
| Database | SQLite | Configured application data storage |

The current Render Free service may spin down after periods of inactivity. Its local filesystem does not provide guaranteed persistent storage across service restarts or redeployments.

The current deployment is intended for demonstration and portfolio purposes rather than production forensic operations.

A successful API deployment does not guarantee that every local AI component is available in the hosted environment.

---

## Current Release and Verified Functionality

The current portfolio release has been tested for the following hosted application workflows:

- Frontend-to-backend connectivity.
- Evidence upload and file validation.
- Investigation case creation.
- Case history retrieval.
- Case-specific investigation details.
- Evidence metadata inspection.
- SHA-256 file fingerprint generation.
- PDF investigation report generation.
- Display of inconclusive results when available analysis is insufficient.

The hosted application provides an investigation and evidence-management workflow. It does not claim to independently establish identity, document authenticity, or whether an image has been manipulated.

### Current Release Scope

**Included in the current release:**

- Web-based investigation dashboard.
- FastAPI backend integration.
- Evidence upload and handling.
- Document and metadata inspection.
- Cryptographic evidence fingerprinting.
- Investigation case management.
- PDF report generation.
- Modular analysis architecture.

**Not included as operational hosted capabilities:**

- Hosted ViT synthetic-media inference.
- Verified identity authentication.
- Definitive document-fraud detection.
- Production-grade forensic certification.
- Guaranteed persistent evidence storage.
- Production authentication and role-based access control.

---

## Security and Responsible Use

SENTINEL-ID is intended to support digital evidence review and investigation workflows.

Automated findings should be interpreted as analytical indicators rather than definitive proof of identity, authenticity, fraud, or manipulation.

- **File integrity:** A SHA-256 hash provides a fingerprint for comparing file contents. It does not establish that a document is genuine or that its contents are truthful.
- **Risk assessment:** A risk score is an indicator generated by the configured analysis workflow, not a calibrated probability of fraud unless independently validated.
- **Inconclusive findings:** Insufficient or ambiguous evidence should not be interpreted as proof of authenticity or manipulation.
- **Privacy:** Use synthetic or non-sensitive sample files for demonstrations. Do not submit real identity documents or confidential investigation material to a public deployment without appropriate access controls and data-protection safeguards.
- **Deployment security:** Production use requires appropriate authentication, authorization, upload validation, rate limiting, secure storage, logging controls, and retention policies.
- **Model validation:** Automated detection capabilities should be evaluated against representative datasets, documented metrics, and known limitations before being used for consequential decisions.

The platform should be treated as an investigation-support tool, not as a replacement for expert forensic examination or independent verification.

---

## Engineering Principles

SENTINEL-ID is organized around the following design principles:

- **Modularity:** Keep the interface, API, analysis modules, and persistence layer logically separated.
- **Traceability:** Associate analysis findings with identifiable investigation records.
- **Integrity awareness:** Use cryptographic fingerprints to help identify file-content changes.
- **Explainability:** Present findings and uncertainty rather than relying exclusively on a single score.
- **Extensibility:** Provide a structure for integrating additional forensic checks and analysis techniques.
- **Responsible automation:** Keep automated outputs subject to interpretation and independent verification.

---

## Future Extensions

The architecture can be extended with capabilities such as:

- Stronger document-tampering and metadata-consistency analysis.
- Validated facial comparison and synthetic-media detection models.
- Calibrated risk scoring and explainable findings.
- PostgreSQL-backed persistence and managed object storage.
- Role-based access control and authenticated investigations.
- Automated testing, monitoring, and deployment pipelines.
- Benchmark datasets and documented evaluation metrics.

These are potential future enhancements and are not represented as completed features of the current release.

---

## Contributing

Contributions that improve the architecture, reliability, documentation, usability, testing, or analytical methods are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make a focused change.
4. Test the affected functionality.
5. Submit a pull request describing the change and its validation.

Please do not include private identity documents, sensitive investigation records, API credentials, or other confidential material in issues, pull requests, test fixtures, or commits.

---

## License

No license is currently specified in this repository. Check the repository's license file before reusing, modifying, or distributing this project.

---

## Author

**Sambhavi Tiwari**

- GitHub: https://github.com/sambhaviitiwari
- LinkedIn: https://www.linkedin.com/in/sambhavitiwari/

---

*SENTINEL-ID — A modular approach to digital identity security and evidence analysis.*

**Current Release: Portfolio Demonstration**