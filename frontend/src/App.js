import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import BatteryMonitor from './pages/BatteryMonitor';
import Predictions from './pages/Predictions';
import KnowledgeBase from './pages/KnowledgeBase';
import Chat from './pages/Chat';
import NasaDataset from './pages/NasaDataset';
import { TelemetryProvider } from './contexts/TelemetryContext';
import TripPlanner from './pages/TripPlanner';
import VehicleForm from "./components/VehicleForm";


function App() {
  return (
    <TelemetryProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <main className="pt-20">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/monitor" element={<BatteryMonitor />} />
              <Route path="/predictions" element={<Predictions />} />
              <Route path="/knowledge" element={<KnowledgeBase />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/nasa-dataset" element={<NasaDataset />} />
              <Route path="/trip-planner" element={<TripPlanner />} />
              <Route path="/add-vehicle" element={<VehicleForm />} />
            </Routes>
          </main>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </Router>
    </TelemetryProvider>
  );
}

export default App;




