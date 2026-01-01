# 🔋 EV Battery Copilot - Full Stack AI System

A comprehensive AI-powered electric vehicle battery management system built with modern full-stack technologies.

## 🚀 Features

- **AI/ML Integration**: LSTM models for battery health prediction
- **RAG System**: Retrieval Augmented Generation for knowledge management
- **Agentic AI**: Intelligent routing and task management
- **Real-time Monitoring**: Live telemetry data visualization
- **Modern UI**: React-based responsive dashboard
- **Database**: SQLite with comprehensive data models
- **API**: FastAPI backend with RESTful endpoints

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │   FastAPI Backend│    │   SQLite Database│
│                 │    │                 │    │                 │
│ • Dashboard     │◄──►│ • LSTM Service  │◄──►│ • Telemetry     │
│ • Monitoring    │    │ • RAG Service   │    │ • Knowledge     │
│ • Predictions   │    │ • Agent Service │    │ • Predictions   │
│ • Chat Interface│    │ • Database API  │    │ • Chat History  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern UI framework
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **Recharts** - Data visualization
- **Axios** - HTTP client
- **Zustand** - State management
- **Lucide React** - Icon library

### Backend
- **FastAPI** - Modern Python web framework
- **SQLite** - Lightweight database
- **Pydantic** - Data validation
- **Uvicorn** - ASGI server

### AI/ML
- **LSTM Models** - Battery health prediction
- **RAG Pipeline** - Knowledge retrieval
- **Agent Orchestration** - Task routing

## 📁 Project Structure

```
ev-battery-copilot/
├── frontend/                 # React frontend application
│   ├── public/              # Static files
│   ├── src/                 # Source code
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── contexts/       # React contexts
│   │   └── App.js          # Main app component
│   ├── package.json        # Frontend dependencies
│   └── tailwind.config.js  # Tailwind configuration
├── backend/                 # Python backend
│   ├── database.py         # Database management
│   └── requirements.txt    # Python dependencies
├── api/                    # FastAPI application
│   ├── main.py            # Main API entry point
│   ├── routes/            # API route definitions
│   └── schemas/           # Pydantic models
├── app/                    # Core application logic
│   ├── services/          # Business logic services
│   └── main.py           # Application entry point
└── README.md              # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- Python 3.8+
- Git

### 1. Clone and Setup
```bash
git clone <repository-url>
cd ev-battery-copilot
```

### 2. Backend Setup
```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
cd api
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### 4. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

## 🔧 Development

### Frontend Development
```bash
cd frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run test         # Run tests
```

### Backend Development
```bash
# Activate virtual environment
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # macOS/Linux

# Run with auto-reload
uvicorn api.main:app --reload --port 8000

# Run tests
python -m pytest
```

### Database Management
```python
from backend.database import db

# Add telemetry data
telemetry_id = db.add_telemetry({
    'vehicle_id': 'EV123',
    'timestamp': 1234567890,
    'voltage_v': 400.5,
    'current_a': 120.0,
    'temperature_c': 32.5,
    'state_of_charge': 0.75
})

# Get statistics
stats = db.get_statistics()
print(f"Total telemetry records: {stats['telemetry_count']}")
```

## 📊 API Endpoints

### Battery Management
- `POST /battery/predict` - Get battery health predictions
- `POST /battery/ingest` - Ingest knowledge documents
- `POST /battery/qa` - Question and answer system
- `POST /battery/agent` - AI agent interaction

### Data Management
- `GET /telemetry` - Get telemetry data
- `POST /telemetry` - Add telemetry data
- `GET /knowledge` - Search knowledge base
- `GET /predictions` - Get prediction history

## 🎯 Key Features

### 1. Intelligent Dashboard
- Real-time battery status monitoring
- Quick action buttons for common tasks
- System health indicators
- Recent activity feed

### 2. Battery Monitoring
- Live telemetry visualization
- Historical data analysis
- Temperature and voltage tracking
- State of charge monitoring

### 3. AI Predictions
- LSTM-based health predictions
- Range estimation
- Degradation analysis
- Confidence scoring

### 4. Knowledge Management
- Document ingestion system
- Semantic search capabilities
- Category and tag organization
- Version control

### 5. AI Chat Interface
- Natural language interaction
- Context-aware responses
- Task classification
- Multi-modal support

## 🔒 Security Features

- Input validation with Pydantic
- SQL injection protection
- CORS configuration
- Rate limiting (configurable)
- Environment variable management

## 📈 Performance

- **Frontend**: Optimized React components with lazy loading
- **Backend**: Async FastAPI with connection pooling
- **Database**: Indexed queries and efficient schemas
- **Caching**: In-memory caching for frequently accessed data

## 🧪 Testing

### Frontend Tests
```bash
cd frontend
npm test                 # Run all tests
npm run test:coverage   # Run with coverage
```

### Backend Tests
```bash
# Activate virtual environment
.venv\Scripts\activate

# Run tests
python -m pytest tests/
python -m pytest --cov=app tests/
```

## 🚀 Deployment

### Production Build
```bash
# Frontend
cd frontend
npm run build

# Backend
pip install -r requirements.txt
gunicorn api.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up --build
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Issues**: Create a GitHub issue
- **Documentation**: Check the `/docs` folder
- **API Reference**: Visit `/docs` when running the backend

## 🔮 Roadmap

- [ ] Real-time WebSocket connections
- [ ] Advanced ML model training pipeline
- [ ] Multi-vehicle support
- [ ] Mobile application
- [ ] Cloud deployment options
- [ ] Advanced analytics dashboard
- [ ] Integration with external APIs
- [ ] Machine learning model versioning

---

**Built with ❤️ for the EV revolution**
