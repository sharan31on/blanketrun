# ❄️ BlanketRun — Winter Relief Coordination Platform

## 🌐 Live Demo

**Live Website:** http://blanketrun-winter-relief-2026-sharan31.s3-website-ap-southeast-2.amazonaws.com/

**GitHub Repository:** https://github.com/sharan31on/blanketrun

The frontend is hosted on Amazon S3 Static Website Hosting.
The backend uses Amazon API Gateway, AWS Lambda, and Amazon DynamoDB.


**Warmth is more than a blanket.**

BlanketRun is a community-powered winter relief coordination platform designed to connect donors, volunteers, and communities that need winter essentials.

Built for **WeMakeDevs Winter Hacks — Bharat Builds Tour 2026**.

---

## 🌍 The Problem

Winter relief efforts can become difficult to coordinate when donations, volunteers, and supply requests are managed separately.

This can make it harder to understand:
- What supplies are available.
- Where donations are located.
- Which donations need collection.
- What stage a relief contribution has reached.
- Which communities need essential supplies.

## 💡 Our Solution

BlanketRun brings winter relief coordination into one platform.

It provides donation registration, volunteer mission tracking, shelter supply requests, and contribution visibility through a centralized dashboard.

The platform is designed to improve coordination and make the relief process easier to understand.

---

## ✨ Features

### 1. Command Center
- Centralized winter relief dashboard.
- Relief activity overview.
- Access to the platform's main modules.

### 2. Donation Management
- Register winter relief donations.
- Record donor, item, quantity, and location.
- Generate unique donation IDs.
- Track donation status.

### 3. Volunteer Missions
- Display donation missions.
- Support volunteer mission claims.
- Assign volunteers to donations.
- Track mission progress.
- Separate active and completed missions.

### 4. Supply Flow
Track the progress of a donation through four stages:

| Status | Meaning |
|---|---|
| AVAILABLE | Ready for collection |
| COLLECTED | Collection recorded |
| IN_TRANSIT | Marked as in transit |
| VERIFIED | Demo handover marked complete |

**Transparency:** VERIFIED represents a recorded demo status. It does not independently confirm a physical handover.

### 5. Shelter Requests
- Register shelter supply requests.
- Record requested items and quantities.
- Set urgency levels.
- Track request status.

### 6. Impact Passport
- View contribution summaries.
- Track donated units.
- View verified demo contributions.
- Display volunteer participation information.

### 7. Warmth Radar and Relief Intelligence
Dashboard modules for exploring relief-related information and coordination.

### 8. Emergency Simulator
A demonstration module for exploring emergency relief scenarios.

### 9. Help & Support
A dedicated community support and platform guidance section.

---

## 🏗️ AWS Architecture

The deployed application uses the following architecture:

```text
          BlanketRun Frontend
        HTML / CSS / JavaScript
                  |
                  | HTTPS
                  v
           Amazon API Gateway
                  |
                  | AWS Proxy Integration
                  v
             AWS Lambda
              Python 3.12
                  |
                  | boto3
                  v
            Amazon DynamoDB
           BlanketRunData
```

### AWS Services

| Service | Purpose |
|---|---|
| Amazon API Gateway | Exposes the REST API |
| AWS Lambda | Runs the Python backend |
| Amazon DynamoDB | Stores donations and requests |
| AWS IAM | Controls service permissions |
| Amazon CloudWatch | Provides Lambda logs |

**Deployment region:** `ap-southeast-2` (Asia Pacific - Sydney)

**API stage:** `prod`

---

## 🛠️ Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Python 3.12
- AWS Lambda
- boto3
- REST API

### Database
- Amazon DynamoDB
- Local JSON storage for local backend development

### Testing
- pytest
- Python compilation checks
- JavaScript syntax checks

---

## 🚀 Getting Started

### Prerequisites

- Python 3.12 or compatible version
- Git
- A modern web browser
- AWS access only if deploying or using your own AWS infrastructure

### 1. Clone the repository

```bash
git clone https://github.com/sharan31on/blanketrun.git
cd blanketrun
```

### 2. Create a virtual environment

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install boto3 pytest
```

### 4. Run the frontend

```bash
cd frontend
python3 -m http.server 8081
```

Open:

http://localhost:8081

**Important:** The committed frontend configuration points to the deployed AWS API Gateway endpoint. Opening the frontend locally therefore uses the configured AWS backend.

---

## 🧪 Local Backend Development

The project also includes a local Python API server.

Open another terminal from the project directory.

```bash
cd ~/blanketrun
source venv/bin/activate
unset DYNAMODB_TABLE
python backend/local_server.py
```

The local API runs at:

http://127.0.0.1:8000

Check its health:

```bash
curl http://127.0.0.1:8000/health
```

When `DYNAMODB_TABLE` is not configured, the backend uses local JSON storage at:

`backend/local_data.json`

The local API is a separate development option. The frontend must be configured to use `http://127.0.0.1:8000` instead of the deployed API URL if you want to connect the frontend to it.

---

## 🔌 API Endpoints

Base URL:

```text
https://yik32lo6a8.execute-api.ap-southeast-2.amazonaws.com/prod
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API health |
| GET | `/donations` | Retrieve donations |
| POST | `/donations` | Register a donation |
| PATCH | `/donations/{id}` | Update donation progress |
| GET | `/requests` | Retrieve shelter requests |
| POST | `/requests` | Create a shelter request |
| PATCH | `/requests/{id}` | Update a shelter request |
| GET | `/impact` | Retrieve impact summary |

### Example health check

```bash
curl -i https://yik32lo6a8.execute-api.ap-southeast-2.amazonaws.com/prod/health
```

### Example donation retrieval

```bash
curl -i https://yik32lo6a8.execute-api.ap-southeast-2.amazonaws.com/prod/donations
```

---

## 🧪 Run Tests

From the project root:

```bash
source venv/bin/activate
python -m pytest backend/tests/ -v
```

The test suite covers:
- API health.
- Donation creation.
- Input validation.
- Volunteer claim and delivery progress.
- Shelter request creation.
- Impact summary.
- Missing donation handling.

---

## 🔐 Security and Transparency

BlanketRun is a hackathon demonstration project.

Important deployment considerations:

- The current API Gateway endpoints do not require user authentication.
- CORS currently allows all origins.
- Production deployment should introduce authentication and authorization.
- IAM permissions should follow least-privilege principles.
- Real-world donation verification requires independent operational confirmation.
- Do not submit real personal or sensitive information through the public demo.

---

## 🗺️ Future Improvements

Potential future development areas include:

- Authentication and role-based access.
- Verified volunteer identities.
- Stronger donation handover verification.
- Live weather intelligence and location-based alerts.
- Interactive relief location maps.
- Improved operational reporting.
- Production-ready security controls.

These are future improvements, not claims that all capabilities are currently implemented.

---

## 📸 Screenshots

Screenshots of the following modules can be added here:

- Command Center
- Warmth Radar
- ClimateWatch
- Relief Intelligence
- Emergency Simulator
- Supply Flow
- Volunteer Missions
- Impact Passport

---

## 🎯 Hackathon

**Event:** WeMakeDevs Winter Hacks — Bharat Builds Tour 2026

**Project:** BlanketRun — Winter Relief Coordination Platform

**Repository:** https://github.com/sharan31on/blanketrun

**Developer:** [@sharan31on](https://github.com/sharan31on)

---

## ❤️ Vision

We believe technology can help communities coordinate relief more effectively.

BlanketRun aims to make winter relief contributions easier to organize, track, and understand.

**Warmth is more than a blanket.**
