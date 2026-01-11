import React, { useState, useRef, useEffect } from 'react';
import { useTelemetry } from '../contexts/TelemetryContext';
import { 
  MessageCircle, 
  Send, 
  Bot, 
  User, 
  Sparkles,
  Battery,
  Activity,
  TrendingUp,
  BookOpen,
  AlertCircle
} from 'lucide-react';

const Chat = () => {
  const { telemetry, loading, api } = useTelemetry();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [safetyAlerts, setSafetyAlerts] = useState([]);
  const [useBackend, setUseBackend] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize with welcome message
  useEffect(() => {
    setMessages([
      {
        id: 1,
        type: 'agent',
        content: "Hello! I'm your EV Battery AI Assistant. I can help you with battery monitoring, predictions, maintenance tips, and answer any questions about your electric vehicle battery. How can I assist you today?",
        timestamp: new Date(),
        suggestions: [
          "How's my battery health?",
          "What's the optimal charging pattern?",
          "Explain battery maintenance",
          "Show me recent predictions"
        ]
      }
    ]);
  }, []);
  
  // Function to generate autonomous decisions based on alerts
  const generateAutonomousDecision = (alert) => {
    switch(alert.parameter) {
      case 'temperature':
        return {
          message: `I've detected a critical temperature of ${alert.message.split(': ')[1]}. To prevent battery damage, I'm initiating emergency cooling protocols and reducing power consumption.`,
          action: 'Initiating emergency cooling and reducing power consumption'
        };
      case 'state_of_charge':
        return {
          message: `Battery level critically low at ${alert.message.split(': ')[1]}. I'm automatically entering power conservation mode and identifying the nearest charging stations.`,
          action: 'Entering power conservation mode and locating charging stations'
        };
      default:
        return {
          message: `Critical alert detected: ${alert.message}. Taking preventive measures to protect battery integrity.`,
          action: 'Initiating protective measures'
        };
    }
  };
  
  // Monitor battery safety when telemetry changes
  useEffect(() => {
    if (telemetry && telemetry.length > 0) {
      // Check for safety issues
      const checkBatterySafety = async () => {
        try {
          // Get the latest telemetry data
          const latestTelemetry = telemetry[telemetry.length - 1];
          
          // Check for critical conditions
          const alerts = [];
          
          // Check temperature
          if (latestTelemetry.temperature_c > 50) {
            alerts.push({
              type: 'critical',
              parameter: 'temperature',
              message: `Critical temperature detected: ${latestTelemetry.temperature_c.toFixed(1)}°C`,
              timestamp: new Date()
            });
          } else if (latestTelemetry.temperature_c > 40) {
            alerts.push({
              type: 'warning',
              parameter: 'temperature',
              message: `High temperature detected: ${latestTelemetry.temperature_c.toFixed(1)}°C`,
              timestamp: new Date()
            });
          }
          
          // Check state of charge
          if (latestTelemetry.state_of_charge < 0.05) {
            alerts.push({
              type: 'critical',
              parameter: 'state_of_charge',
              message: `Critical battery level: ${(latestTelemetry.state_of_charge * 100).toFixed(1)}%`,
              timestamp: new Date()
            });
          } else if (latestTelemetry.state_of_charge < 0.15) {
            alerts.push({
              type: 'warning',
              parameter: 'state_of_charge',
              message: `Low battery level: ${(latestTelemetry.state_of_charge * 100).toFixed(1)}%`,
              timestamp: new Date()
            });
          }
          
          // Update safety alerts
          if (alerts.length > 0) {
            setSafetyAlerts(prev => [...prev, ...alerts]);
            
            // Autonomous decision making for critical alerts
            alerts.forEach(alert => {
              if (alert.type === 'critical') {
                // Generate autonomous decision message
                const decision = generateAutonomousDecision(alert);
                
                // Add the autonomous decision to messages
                 setMessages(prev => [...prev, {
                   id: Date.now(),
                   type: 'agent',
                   content: decision.message,
                   timestamp: new Date(),
                   action: {
                     type: 'autonomous',
                     severity: 'critical',
                     details: decision.action
                   }
                 }]);
              }
            });
          }
        } catch (error) {
          console.error('Error monitoring battery safety:', error);
        }
      };
      
      checkBatterySafety();
    }
  }, [telemetry]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      // Prepare context data for the AI agent
      const context = {
        telemetry: telemetry || [],
        predictions: {}, // Add predictions data if available
      };

      let agentResponse;
      if (useBackend) {
        // Use TelemetryContext API to hit backend (respects env/proxy)
        agentResponse = await api.chatWithAgent(inputMessage, context);
      } else {
        // Fallback to local simulation
        const sim = await simulateAIResponse(inputMessage);
        agentResponse = { response: sim.content, suggestions: sim.suggestions };
      }
      
      // Check if there's an action to take
      if (agentResponse.action) {
        console.log('Agent action:', agentResponse.action);
        // Handle autonomous actions here if needed
        // For example, show alerts for critical battery conditions
        if (agentResponse.action.severity === 'high') {
          // Display a notification or alert
        }
      }
      
      const agentMessage = {
        id: Date.now() + 1,
        type: 'agent',
        content: agentResponse.response,
        timestamp: new Date(),
        suggestions: agentResponse.suggestions || [],
        action: agentResponse.action
      };

      setMessages(prev => [...prev, agentMessage]);
    } catch (error) {
      console.error('Failed to get AI response:', error);
      
      // Switch to local fallback mode after a failure
      setUseBackend(false);
      const fallbackResponse = await simulateAIResponse(inputMessage);
      const fallbackMessage = {
        id: Date.now() + 1,
        type: 'agent',
        content: fallbackResponse.content + "\n\n(Note: Using fallback mode due to API issues)",
        timestamp: new Date(),
        suggestions: fallbackResponse.suggestions || []
      };
      setMessages(prev => [...prev, fallbackMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const simulateAIResponse = async (userInput) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    const input = userInput.toLowerCase();
    
    // Battery health queries
    if (input.includes('health') || input.includes('how') && input.includes('battery')) {
      if (!telemetry.length) {
        return {
          content: "I don't have any current battery data to analyze. Please generate some sample telemetry data first from the Dashboard, or connect your vehicle to get real-time information.",
          suggestions: ["Generate sample data", "Connect vehicle", "Check dashboard"]
        };
      }

      const avgSoc = telemetry.reduce((sum, t) => sum + t.state_of_charge, 0) / telemetry.length;
      const avgTemp = telemetry.reduce((sum, t) => sum + t.temperature_c, 0) / telemetry.length;
      
      let healthStatus = "excellent";
      let recommendations = [];
      
      if (avgSoc < 0.2) {
        healthStatus = "critical";
        recommendations.push("Charge immediately", "Check for issues");
      } else if (avgSoc < 0.4) {
        healthStatus = "low";
        recommendations.push("Charge soon", "Monitor closely");
      } else if (avgTemp > 45) {
        healthStatus = "concerning";
        recommendations.push("Check temperature", "Ensure ventilation");
      }

      return {
        content: `Based on your current battery data, your battery health is ${healthStatus}. Average State of Charge: ${(avgSoc * 100).toFixed(1)}%, Average Temperature: ${avgTemp.toFixed(1)}°C. ${recommendations.length > 0 ? 'Recommendations: ' + recommendations.join(', ') : ''}`,
        suggestions: ["Show detailed analysis", "Generate predictions", "Maintenance tips"]
      };
    }

    // Charging queries
    if (input.includes('charge') || input.includes('charging')) {
      return {
        content: "For optimal battery life, charge your EV between 20% and 80% state of charge. Avoid frequent deep discharges and extreme temperatures. Use slow charging when possible, and avoid charging to 100% unless necessary for long trips.",
        suggestions: ["Charging schedule", "Battery optimization", "Range planning"]
      };
    }

    // Maintenance queries
    if (input.includes('maintenance') || input.includes('care')) {
      return {
        content: "Regular battery maintenance includes: 1) Keep battery between 20-80% charge, 2) Avoid extreme temperatures, 3) Check connections monthly, 4) Monitor for unusual behavior, 5) Schedule professional inspection every 6 months.",
        suggestions: ["Maintenance schedule", "DIY tips", "Professional services"]
      };
    }

    // Prediction queries
    if (input.includes('predict') || input.includes('forecast')) {
      return {
        content: "I can help you generate battery health predictions! Visit the Predictions page to see forecasts for different timeframes (1 hour to 30 days). The predictions use AI models trained on battery degradation patterns and your specific usage data.",
        suggestions: ["Generate predictions", "View predictions", "Explain models"]
      };
    }

    // General battery questions
    if (input.includes('battery') && (input.includes('what') || input.includes('explain'))) {
      return {
        content: "Electric vehicle batteries are complex systems that store and deliver energy. They consist of multiple cells that convert chemical energy to electrical energy. Key factors affecting battery life include charging patterns, temperature management, and usage habits.",
        suggestions: ["Battery chemistry", "Performance factors", "Lifespan tips"]
      };
    }

    // Default response
    return {
      content: "I understand you're asking about '" + userInput + "'. While I'm designed to help with EV battery management, I'm still learning and may not have all the answers. For specific technical questions, I recommend checking the Knowledge Base or consulting with a professional.",
      suggestions: ["Check knowledge base", "Browse dashboard", "Contact support"]
    };
  };

  const handleSuggestionClick = (suggestion) => {
    setInputMessage(suggestion);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full mb-4">
          <Bot className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Battery Assistant</h1>
        <p className="text-gray-600">Ask me anything about your EV battery management</p>
        <div className="mt-3 text-xs text-gray-500">
          Mode: <span className={`font-medium ${useBackend ? 'text-green-600' : 'text-amber-600'}`}>{useBackend ? 'Backend API' : 'Local Fallback'}</span>
          <button onClick={() => setUseBackend(!useBackend)} className="ml-2 underline">toggle</button>
        </div>
      </div>

      {/* Safety Alerts */}
      {safetyAlerts.length > 0 && (
        <div className="mb-6">
          {safetyAlerts.map((alert, index) => (
            <div 
              key={`alert-${index}`}
              className={`mb-2 p-4 rounded-lg flex items-start ${alert.type === 'critical' ? 'bg-red-100 text-red-800 border-l-4 border-red-500' : 'bg-yellow-100 text-yellow-800 border-l-4 border-yellow-500'}`}
            >
              <Activity className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{alert.type === 'critical' ? 'CRITICAL ALERT' : 'WARNING'}</p>
                <p>{alert.message}</p>
                <p className="text-xs mt-1 opacity-75">{alert.timestamp.toLocaleTimeString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Safety Monitoring Panel */}
      {telemetry && telemetry.length > 0 && (
        <div className="mb-6 bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200">
            <div className="flex items-center">
              <Activity className="h-5 w-5 text-blue-600 mr-2" />
              <h3 className="font-semibold text-gray-800">Battery Safety Monitor</h3>
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* State of Charge */}
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <Battery className="h-8 w-8 text-blue-500 mr-3" />
              <div>
                <p className="text-xs text-gray-500">State of Charge</p>
                <p className="text-lg font-semibold">
                  {telemetry[telemetry.length - 1]?.state_of_charge
                    ? `${(telemetry[telemetry.length - 1].state_of_charge * 100).toFixed(1)}%`
                    : 'N/A'}
                </p>
              </div>
            </div>
            
            {/* Temperature */}
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <TrendingUp className="h-8 w-8 text-orange-500 mr-3" />
              <div>
                <p className="text-xs text-gray-500">Temperature</p>
                <p className="text-lg font-semibold">
                  {telemetry[telemetry.length - 1]?.temperature_c
                    ? `${telemetry[telemetry.length - 1].temperature_c.toFixed(1)}°C`
                    : 'N/A'}
                </p>
              </div>
            </div>
            
            {/* Health Status */}
            <div className="flex items-center p-3 bg-gray-50 rounded-lg">
              <BookOpen className="h-8 w-8 text-green-500 mr-3" />
              <div>
                <p className="text-xs text-gray-500">Health Status</p>
                <p className="text-lg font-semibold">
                  {telemetry[telemetry.length - 1]?.state_of_health
                    ? `${(telemetry[telemetry.length - 1].state_of_health * 100).toFixed(1)}%`
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Messages */}
        <div className="h-96 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex max-w-xs lg:max-w-md ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  message.type === 'user' 
                    ? 'bg-primary-500 text-white' 
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {message.type === 'user' ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
                
                <div className={`mx-3 ${message.type === 'user' ? 'text-right' : 'text-left'}`}>
                  <div className={`inline-block px-4 py-2 rounded-lg ${
                    message.type === 'user'
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}>
                    <p className="text-sm">{message.content}</p>
                    
                    {/* Display action/decision if available */}
                    {message.action && (
                      <div className={`mt-3 p-3 rounded-lg ${message.action.severity === 'high' || message.action.severity === 'critical' ? 'bg-red-100 text-red-800' : message.action.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>
                        <div className="flex items-center mb-1">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          <span className="font-semibold">Autonomous Action</span>
                        </div>
                        <p className="text-sm">{message.action.details || message.action.action}</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Suggestions */}
                  {message.type === 'agent' && message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 justify-start">
                      {message.suggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="px-3 py-1 bg-white border border-gray-200 rounded-full text-xs text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                  
                  <p className="text-xs text-gray-400 mt-2">
                    {message.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
          
          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex max-w-xs lg:max-w-md">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="mx-3">
                  <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex space-x-3">
            <div className="flex-1">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me about battery health, charging, maintenance, or anything else..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                rows={2}
                disabled={isTyping}
              />
            </div>
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isTyping}
              className="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => handleSuggestionClick("How's my battery health?")}
            className="p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all text-center"
          >
            <Battery className="h-6 w-6 text-primary-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Battery Health</span>
          </button>
          
          <button
            onClick={() => handleSuggestionClick("What's the optimal charging pattern?")}
            className="p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all text-center"
          >
            <Activity className="h-6 w-6 text-green-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Charging Tips</span>
          </button>
          
          <button
            onClick={() => handleSuggestionClick("Explain battery maintenance")}
            className="p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all text-center"
          >
            <TrendingUp className="h-6 w-6 text-blue-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Maintenance</span>
          </button>
          
          <button
            onClick={() => handleSuggestionClick("Show me recent predictions")}
            className="p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all text-center"
          >
            <BookOpen className="h-6 w-6 text-purple-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-gray-900">Predictions</span>
          </button>
        </div>
      </div>

      {/* Tips */}
      <div className="mt-8 p-4 bg-gradient-to-r from-primary-50 to-blue-50 rounded-lg">
        <div className="flex items-center space-x-2 mb-2">
          <Sparkles className="h-5 w-5 text-primary-600" />
          <h4 className="font-medium text-primary-800">Pro Tips</h4>
        </div>
        <ul className="text-sm text-primary-700 space-y-1">
          <li>• Ask specific questions for better answers</li>
          <li>• Use the quick action buttons for common queries</li>
          <li>• Check the dashboard for real-time battery data</li>
          <li>• Visit the knowledge base for detailed information</li>
        </ul>
      </div>
    </div>
  );
};

export default Chat;




