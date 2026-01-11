import React, { useState, useMemo } from 'react';
import { useTelemetry } from '../contexts/TelemetryContext';
import TimeSeriesChart from '../components/TimeSeriesChart';
import { 
  TrendingUp, 
  Activity, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Target,
  BarChart3
} from 'lucide-react';

const Predictions = () => {
  const { telemetry, predictions, loading, api } = useTelemetry();
  const [predictionTimeframe, setPredictionTimeframe] = useState('24h');

  const handleGeneratePredictions = async () => {
    try {
      await api.getPredictions(telemetry);
    } catch (error) {
      console.error('Failed to generate predictions:', error);
    }
  };

  const getPredictionStatus = () => {
    const p = predictions?.predictions || predictions || null;
    if (!p) return { status: 'No Predictions', color: 'text-gray-500', bg: 'bg-gray-100' };
    const confidence = p.confidence || 0.8;
    if (confidence > 0.9) return { status: 'High Confidence', color: 'text-green-600', bg: 'bg-green-100' };
    if (confidence > 0.7) return { status: 'Medium Confidence', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { status: 'Low Confidence', color: 'text-red-600', bg: 'bg-red-100' };
  };

  const predictionStatus = getPredictionStatus();

  const timeframes = [
    { key: '1h', label: '1 Hour', icon: Clock },
    { key: '24h', label: '24 Hours', icon: Clock },
    { key: '7d', label: '7 Days', icon: Clock },
    { key: '30d', label: '30 Days', icon: Clock }
  ];

  // Mock trends for SOH and RUL visualization when backend returns single point
  const p = predictions?.predictions || predictions || {};
  const trendData = useMemo(() => {
    if (!telemetry.length) return [];
    const baseTs = telemetry[0].timestamp;
    const points = [1, 2, 3, 4, 5, 6, 7];
    return points.map((i) => ({
      t: baseTs + i * 3600,
      soh: (p.soh_current ?? 0.95) - i * 0.002,
      rul: (p.remaining_cycles ?? 800) - i * 5,
      soc: (p.soc_current ?? 0.75) - i * 0.01,
    }));
  }, [telemetry, p]);

  const currentPredictions = p.soc_next ? p : {
    soc_next: 0.65,
    soh_next: 0.97,
    remaining_cycles: 750,
    remaining_useful_life_days: 375,
    range_km: 240,
    confidence: 0.88
  };

  const getHealthScore = () => {
    if (!telemetry.length) return 0;
    const avgSoc = telemetry.reduce((sum, t) => sum + t.state_of_charge, 0) / telemetry.length;
    const avgTemp = telemetry.reduce((sum, t) => sum + t.temperature_c, 0) / telemetry.length;
    let score = 100;
    if (avgSoc < 0.2) score -= 30;
    else if (avgSoc < 0.4) score -= 15;
    if (avgTemp > 45) score -= 20;
    else if (avgTemp > 40) score -= 10;
    return Math.max(0, score);
  };

  const healthScore = getHealthScore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Battery Predictions</h1>
        <p className="text-gray-600">AI-powered battery health forecasting and insights</p>
      </div>

      {/* Action Bar */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-3">
            {timeframes.map((timeframe) => (
              <button
                key={timeframe.key}
                onClick={() => setPredictionTimeframe(timeframe.key)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg border-2 transition-all duration-200 ${
                  predictionTimeframe === timeframe.key
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <timeframe.icon className="h-4 w-4" />
                <span>{timeframe.label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={handleGeneratePredictions}
            disabled={loading || !telemetry.length}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Generating...' : 'Generate Predictions'}
          </button>
        </div>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className={`p-3 rounded-full ${predictionStatus.bg}`}>
              <TrendingUp className={`h-6 w-6 ${predictionStatus.color}`} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Prediction Status</p>
              <p className={`text-lg font-semibold ${predictionStatus.color}`}>
                {predictionStatus.status}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100">
              <Target className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Health Score</p>
              <p className="text-lg font-semibold text-gray-900">
                {healthScore}/100
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Confidence</p>
              <p className="text-lg font-semibold text-gray-900">
                {(currentPredictions.confidence * 100).toFixed(0)}%
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100">
              <BarChart3 className="h-6 w-6 text-purple-600" />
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

      {/* Predictions Display */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Current Predictions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {timeframes.find(t => t.key === predictionTimeframe)?.label} Predictions
          </h3>
          <div className="space-y-6">
            <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg">
              <div className="text-4xl font-bold text-blue-600 mb-2">
                {(currentPredictions.soc_next * 100).toFixed(1)}%
              </div>
              <p className="text-gray-600">Predicted State of Charge</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600 mb-1">
                  {(currentPredictions.soh_next * 100).toFixed(1)}%
                </div>
                <p className="text-sm text-gray-600">State of Health</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600 mb-1">
                  {currentPredictions.range_km ?? Math.round((currentPredictions.remaining_useful_life_days ?? 100) * 0.8)}km
                </div>
                <p className="text-sm text-gray-600">Range</p>
              </div>
            </div>
          </div>
        </div>

        {/* Trend Visualization */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">SOH & RUL Trends</h3>
          {trendData.length > 0 ? (
            <TimeSeriesChart
              data={trendData.map(d => ({ timestamp: d.t, soh_pct: d.soh * 100, rul: d.rul }))}
              lines={[
                { dataKey: 'soh_pct', color: '#10b981', name: 'SOH (%)', yAxisId: 'left' },
                { dataKey: 'rul', color: '#ef4444', name: 'RUL (cycles)', yAxisId: 'right' },
              ]}
              yLeftLabel="%"
              yRightLabel="cycles"
              height={300}
            />
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">Not enough data to display trends</p>
            </div>
          )}
        </div>
      </div>

      {/* Historical Predictions */}
      {predictions && (
        <div className="mt-8">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Latest Prediction</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SoC</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SoH</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">RUL (cycles)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Confidence</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date().toLocaleString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{((p.soc_next ?? currentPredictions.soc_next) * 100).toFixed(1)}%</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{((p.soh_next ?? currentPredictions.soh_next) * 100).toFixed(1)}%</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{p.remaining_cycles ?? currentPredictions.remaining_cycles}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{((p.confidence ?? currentPredictions.confidence) * 100).toFixed(0)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Predictions;




