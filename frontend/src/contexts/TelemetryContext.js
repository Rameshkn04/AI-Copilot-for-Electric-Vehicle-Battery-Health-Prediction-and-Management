import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const TelemetryContext = createContext();

const initialState = {
  telemetry: [],
  predictions: null,
  knowledgeBase: [],
  loading: false,
  error: null,
};

function telemetryReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_TELEMETRY':
      return { ...state, telemetry: action.payload, error: null };
    case 'SET_PREDICTIONS':
      return { ...state, predictions: action.payload, error: null };
    case 'ADD_KNOWLEDGE':
      return { ...state, knowledgeBase: [...state.knowledgeBase, action.payload] };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
}

export function TelemetryProvider({ children }) {
  const [state, dispatch] = useReducer(telemetryReducer, initialState);

  // API functions
  const api = {
    // Generate sample telemetry data
    generateSampleData: async () => {
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const baseTime = Date.now();
        const telemetry = [];
        
        for (let i = 0; i < 10; i++) {
          const timestamp = (baseTime + i * 5 * 60 * 1000) / 1000;
          const voltage = 400 + (Math.random() - 0.5) * 4;
          const current = 120 + (Math.random() - 0.5) * 10;
          const temperature = 32 + (Math.random() - 0.5) * 2;
          const soc = Math.max(0.1, 0.8 - i * 0.02 + (Math.random() - 0.5) * 0.02);
          
          telemetry.push({
            vehicle_id: "EV123",
            timestamp: timestamp,
            voltage_v: Math.round(voltage * 100) / 100,
            current_a: Math.round(current * 100) / 100,
            temperature_c: Math.round(temperature * 100) / 100,
            state_of_charge: Math.round(soc * 1000) / 1000,
            state_of_health: 0.98
          });
        }
        
        dispatch({ type: 'SET_TELEMETRY', payload: telemetry });
        toast.success('Sample telemetry data generated successfully!');
        return telemetry;
      } catch (error) {
        dispatch({ type: 'SET_ERROR', payload: error.message });
        toast.error('Failed to generate sample data');
        throw error;
      }
    },

    // Get battery predictions
    getPredictions: async (telemetryData) => {
      if (!telemetryData || telemetryData.length === 0) {
        throw new Error('No telemetry data available');
      }
      
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const response = await axios.post(`${API_BASE_URL}/battery/predict`, {
          telemetry: telemetryData
        });
        
        dispatch({ type: 'SET_PREDICTIONS', payload: response.data });
        toast.success('Predictions generated successfully!');
        return response.data;
      } catch (error) {
        dispatch({ type: 'SET_ERROR', payload: error.message });
        toast.error('Failed to get predictions');
        throw error;
      }
    },

    // Chat with agent
    chatWithAgent: async (userInput, context = {}) => {
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const payload = {
          user_input: userInput,
          context: state.telemetry.length > 0 ? { telemetry: state.telemetry, ...context } : context
        };
        
        const response = await axios.post(`${API_BASE_URL}/battery/agent`, payload);
        toast.success('Agent response received!');
        return response.data;
      } catch (error) {
        dispatch({ type: 'SET_ERROR', payload: error.message });
        toast.error('Failed to communicate with agent');
        throw error;
      }
    },

    // Ingest knowledge document
    ingestDocument: async (title, content) => {
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const response = await axios.post(`${API_BASE_URL}/battery/ingest`, {
          title,
          content
        });
        
        const newDoc = { title, content, id: Date.now() };
        dispatch({ type: 'ADD_KNOWLEDGE', payload: newDoc });
        toast.success('Document ingested successfully!');
        return response.data;
      } catch (error) {
        dispatch({ type: 'SET_ERROR', payload: error.message });
        toast.error('Failed to ingest document');
        throw error;
      }
    },

    // Get Q&A response
    getQA: async (question) => {
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const response = await axios.post(`${API_BASE_URL}/battery/qa`, {
          question
        });
        
        toast.success('Q&A response received!');
        return response.data;
      } catch (error) {
        dispatch({ type: 'SET_ERROR', payload: error.message });
        toast.error('Failed to get Q&A response');
        throw error;
      }
    }
  };

  const value = {
    ...state,
    api,
    clearError: () => dispatch({ type: 'CLEAR_ERROR' }),
  };

  return (
    <TelemetryContext.Provider value={value}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  const context = useContext(TelemetryContext);
  if (!context) {
    throw new Error('useTelemetry must be used within a TelemetryProvider');
  }
  return context;
}




