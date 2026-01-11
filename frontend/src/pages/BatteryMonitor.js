import React, { useState, useMemo } from 'react';
import { useTelemetry } from '../contexts/TelemetryContext';
import TimeSeriesChart from '../components/TimeSeriesChart';
import { 
  Battery, 
  Activity, 
  TrendingUp, 
  AlertTriangle,
  Zap,
  Thermometer,
  Gauge,
  RefreshCw
} from 'lucide-react';

const BatteryMonitor = () => {
  const { telemetry, loading, api } = useTelemetry();
  const [selectedMetric, setSelectedMetric] = useState('soc');

  const latest = telemetry[telemetry.length - 1];

  const getBatteryStatus = () => {
    if (!telemetry.length) return { status: 'No Data', color: 'text-gray-500', bg: 'bg-gray-100' };
    const soc = latest.state_of_charge;
    const temp = latest.temperature_c;
    if (soc < 0.2) return { status: 'Critical', color: 'text-red-600', bg: 'bg-red-100' };
    if (soc < 0.4) return { status: 'Low', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    if (temp > 45) return { status: 'Hot', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { status: 'Normal', color: 'text-green-600', bg: 'bg-green-100' };
  };

  const batteryStatus = getBatteryStatus();

  const metrics = [
    { key: 'soc', label: 'State of Charge', icon: Battery, color: 'text-blue-600' },
    { key: 'voltage', label: 'Voltage', icon: Zap, color: 'text-green-600' },
    { key: 'current', label: 'Current', icon: Activity, color: 'text-purple-600' },
    { key: 'temperature', label: 'Temperature', icon: Thermometer, color: 'text-orange-600' }
  ];

  const getMetricValue = (metric) => {
    if (!telemetry.length) return 'N/A';
    switch (metric) {
      case 'soc': return `${(latest.state_of_charge * 100).toFixed(1)}%`;
      case 'voltage': return `${latest.voltage_v.toFixed(1)}V`;
      case 'current': return `${latest.current_a.toFixed(1)}A`;
      case 'temperature': return `${latest.temperature_c.toFixed(1)}°C`;
      default: return 'N/A';
    }
  };

  const getMetricTrend = (metric) => {
    if (telemetry.length < 2) return 'stable';
    const prev = telemetry[telemetry.length - 2];
    let current, previous;
    switch (metric) {
      case 'soc': 
        current = latest.state_of_charge; previous = prev.state_of_charge; break;
      case 'voltage':
        current = latest.voltage_v; previous = prev.voltage_v; break;
      case 'current':
        current = latest.current_a; previous = prev.current_a; break;
      case 'temperature':
        current = latest.temperature_c; previous = prev.temperature_c; break;
      default: return 'stable';
    }
    const diff = current - previous;
    if (Math.abs(diff) < 0.01) return 'stable';
    return diff > 0 ? 'up' : 'down';
  };

  // Prepare chart data
  const chartData = useMemo(() => {
    return (telemetry || []).map(t => ({
      timestamp: t.timestamp,
      voltage_v: t.voltage_v,
      current_a: t.current_a,
      temperature_c: t.temperature_c,
      soc_pct: (t.state_of_charge ?? 0) * 100,
    }));
  }, [telemetry]);

  const formatX = (x) => new Date(x * 1000).toLocaleTimeString();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Battery Monitor</h1>
          <p className="text-gray-600">Real-time battery status and monitoring</p>
        </div>
        <button
          onClick={api.generateSampleData}
          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm bg-white hover:bg-gray-50"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Generate Sample
        </button>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className={`p-3 rounded-full ${batteryStatus.bg}`}>
              <Battery className={`h-6 w-6 ${batteryStatus.color}`} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Overall Status</p>
              <p className={`text-lg font-semibold ${batteryStatus.color}`}>
                {batteryStatus.status}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100">
              <Gauge className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Current SoC</p>
              <p className="text-lg font-semibold text-gray-900">
                {telemetry.length ? `${(latest.state_of_charge * 100).toFixed(1)}%` : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100">
              <Zap className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Voltage</p>
              <p className="text-lg font-semibold text-gray-900">
                {telemetry.length ? `${latest.voltage_v.toFixed(1)}V` : 'N/A'}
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
              <p className="text-sm font-medium text-gray-600">Temperature</p>
              <p className="text-lg font-semibold text-gray-900">
                {telemetry.length ? `${latest.temperature_c.toFixed(1)}°C` : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Selection */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Monitor Metrics</h2>
        <div className="flex flex-wrap gap-3">
          {metrics.map((metric) => (
            <button
              key={metric.key}
              onClick={() => setSelectedMetric(metric.key)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg border-2 transition-all duration-200 ${
                selectedMetric === metric.key
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 hover:border-gray-300 text-gray-600'
              }`}
            >
              <metric.icon className="h-4 w-4" />
              <span>{metric.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Voltage & Current</h3>
          {telemetry.length > 0 ? (
            <TimeSeriesChart
              data={chartData}
              lines={[
                { dataKey: 'voltage_v', color: '#10b981', name: 'Voltage (V)', yAxisId: 'left' },
                { dataKey: 'current_a', color: '#8b5cf6', name: 'Current (A)', yAxisId: 'right' },
              ]}
              yLeftLabel="V"
              yRightLabel="A"
              formatX={formatX}
              height={300}
              referenceLines={[{ y: 0, label: '0A', color: '#e5e7eb', yAxisId: 'right' }]}
            />
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No telemetry data available</p>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Temperature & SoC</h3>
          {telemetry.length > 0 ? (
            <TimeSeriesChart
              data={chartData}
              lines={[
                { dataKey: 'temperature_c', color: '#f59e0b', name: 'Temperature (°C)', yAxisId: 'left' },
                { dataKey: 'soc_pct', color: '#3b82f6', name: 'SoC (%)', yAxisId: 'right' },
              ]}
              yLeftLabel="°C"
              yRightLabel="%"
              formatX={formatX}
              height={300}
              referenceLines={[{ y: 40, label: 'Warning 40°C', color: '#f59e0b' }]}
            />
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No telemetry data available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BatteryMonitor;




