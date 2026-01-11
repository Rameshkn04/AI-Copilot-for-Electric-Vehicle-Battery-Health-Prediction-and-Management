import React from 'react';
import { Link } from 'react-router-dom';
import { useTelemetry } from '../contexts/TelemetryContext';
import { 
  Battery, 
  TrendingUp, 
  Activity, 
  BookOpen, 
  MessageCircle, 
  Zap,
  Thermometer,
  Gauge,
  Clock,
  AlertTriangle,
  Database
} from 'lucide-react';

const Dashboard = () => {
  const { telemetry, predictions, loading, api } = useTelemetry();

  const handleGenerateData = async () => {
    try {
      await api.generateSampleData();
    } catch (error) {
      console.error('Failed to generate data:', error);
    }
  };

  const getBatteryStatus = () => {
    if (!telemetry.length) return { status: 'No Data', color: 'text-gray-500', bg: 'bg-gray-100' };
    
    const avgSoc = telemetry.reduce((sum, t) => sum + t.state_of_charge, 0) / telemetry.length;
    const avgTemp = telemetry.reduce((sum, t) => sum + t.temperature_c, 0) / telemetry.length;
    
    if (avgSoc < 0.2) return { status: 'Critical', color: 'text-red-600', bg: 'bg-red-100' };
    if (avgSoc < 0.4) return { status: 'Low', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    if (avgTemp > 45) return { status: 'Hot', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { status: 'Normal', color: 'text-green-600', bg: 'bg-green-100' };
  };

  const batteryStatus = getBatteryStatus();

  const quickActions = [
    {
      title: 'Generate Sample Data',
      description: 'Create sample telemetry data for testing',
      icon: Zap,
      action: handleGenerateData,
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      title: 'View Predictions',
      description: 'Check battery health predictions',
      icon: TrendingUp,
      link: '/predictions',
      color: 'bg-green-500 hover:bg-green-600'
    },
    {
      title: 'Monitor Battery',
      description: 'Real-time battery monitoring',
      icon: Activity,
      link: '/monitor',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    {
      title: 'NASA Dataset',
      description: 'Explore NASA battery dataset',
      icon: Database,
      link: '/nasa-dataset',
      color: 'bg-orange-500 hover:bg-orange-600'
    },
    {
      title: 'Chat with AI',
      description: 'Ask questions about battery health',
      icon: MessageCircle,
      link: '/chat',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">Welcome to your EV Battery Copilot dashboard</p>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-primary-100">
              <Battery className="h-6 w-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Battery Status</p>
              <p className={`text-lg font-semibold ${batteryStatus.color}`}>
                {batteryStatus.status}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100">
              <Gauge className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg SoC</p>
              <p className="text-lg font-semibold text-gray-900">
                {telemetry.length ? `${(telemetry.reduce((sum, t) => sum + t.state_of_charge, 0) / telemetry.length * 100).toFixed(1)}%` : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-orange-100">
              <Thermometer className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Temperature</p>
              <p className="text-lg font-semibold text-gray-900">
                {telemetry.length ? `${(telemetry.reduce((sum, t) => sum + t.temperature_c, 0) / telemetry.length).toFixed(1)}°C` : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100">
              <Clock className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Data Points</p>
              <p className="text-lg font-semibold text-gray-900">
                {telemetry.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, index) => (
            <div key={index} className="card hover:shadow-xl transition-all duration-300">
              <div className="text-center">
                <div className={`inline-flex p-3 rounded-full text-white mb-3 ${action.color}`}>
                  <action.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{action.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{action.description}</p>
                {action.link ? (
                  <Link to={action.link} className="btn-primary w-full">
                    Go to {action.title}
                  </Link>
                ) : (
                  <button
                    onClick={action.action}
                    disabled={loading}
                    className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : action.title}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Dataset */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Featured Dataset</h2>
        <div className="card p-6 hover:shadow-md transition-shadow duration-300">
          <div className="flex flex-col md:flex-row items-start md:items-center">
            <div className="p-4 rounded-lg bg-orange-100 mb-4 md:mb-0 md:mr-6">
              <Database className="h-8 w-8 text-orange-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-semibold text-gray-900 mb-2">NASA Battery Dataset</h3>
              <p className="text-gray-600 mb-4">
                Explore the NASA Prognostics Center of Excellence (PCoE) battery dataset. This dataset contains
                lithium-ion battery aging data that can be used for battery health monitoring and prediction.
              </p>
              <Link 
                to="/nasa-dataset" 
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
              >
                Explore Dataset
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Telemetry */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Telemetry</h3>
          {telemetry.length > 0 ? (
            <div className="space-y-3">
              {telemetry.slice(-5).map((record, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {new Date(record.timestamp * 1000).toLocaleTimeString()}
                      </p>
                      <p className="text-xs text-gray-500">SoC: {(record.state_of_charge * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{record.voltage_v}V</p>
                    <p className="text-xs text-gray-500">{record.temperature_c}°C</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No telemetry data available</p>
              <button onClick={handleGenerateData} className="btn-primary mt-3">
                Generate Sample Data
              </button>
            </div>
          )}
        </div>

        {/* System Status */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">API Status</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Online
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">LSTM Model</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Ready
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">RAG System</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">AI Agent</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Running
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;




