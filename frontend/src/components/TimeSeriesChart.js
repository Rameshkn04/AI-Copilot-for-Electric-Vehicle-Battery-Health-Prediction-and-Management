import React, { useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';

/**
 * Improved TimeSeriesChart
 * Fixes axis alignment, scaling, and label overlap
 */
const TimeSeriesChart = ({
  data = [],
  xKey = 'timestamp',
  lines = [],
  yLeftLabel,
  yRightLabel,
  formatX,
  height = 280,
  showLegend = true,
  grid = true,
  referenceLines = [],
}) => {
  useEffect(() => {
    console.log('🟢 TimeSeriesChart updated:', {
      points: data?.length,
      first: data?.[0],
      lines,
    });
  }, [data, lines]);

  const formatXAxis = (value) => {
    if (formatX) return formatX(value);
    if (typeof value === 'number') return `${value}`;
    return String(value);
  };

  const validData = Array.isArray(data) && data.length > 0;
  const hasRightAxis = lines.some((l) => l.yAxisId === 'right');

  // fallback dummy data
  if (!validData) {
    const dummyData = [
      { time_s: 0, value: 10 },
      { time_s: 1, value: 15 },
      { time_s: 2, value: 13 },
      { time_s: 3, value: 17 },
      { time_s: 4, value: 20 },
    ];
    return (
      <div className="w-full h-full">
        <div className="p-2 mb-2 bg-yellow-100 rounded text-yellow-800 text-sm">
          No valid data available. Showing test chart.
        </div>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
              data={data}
              margin={{ top: 20, right: 60, left: 60, bottom: 40 }}
            >

            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="time_s" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <ResponsiveContainer width="100%" height={height}>
  <LineChart
    data={data}
    margin={{ top: 30, right: 80, left: 80, bottom: 50 }}
  >
    {grid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />}

    {/* X-Axis */}
    <XAxis
      dataKey={xKey}
      tickFormatter={formatXAxis}
      stroke="#6b7280"
      label={{
        value: 'Time (s)',
        position: 'insideBottom',
        offset: -10,
        fill: '#6b7280',
      }}
      interval="preserveEnd"
    />

    {/* Left Y-Axis */}
    <YAxis
      yAxisId="left"
      stroke="#6b7280"
      label={{
        value: yLeftLabel || 'Value',
        angle: -90,
        position: 'insideLeft',
        offset: 15,
        fill: '#6b7280',
      }}
      domain={['auto', 'auto']}
    />

    {/* Right Y-Axis */}
    {hasRightAxis && (
      <YAxis
        yAxisId="right"
        orientation="right"
        stroke="#6b7280"
        label={{
          value: yRightLabel || 'Current (A)',
          angle: 90,
          position: 'insideRight',
          offset: 15,
          fill: '#6b7280',
        }}
        domain={['auto', 'auto']}
      />
    )}

          <Tooltip
            labelFormatter={(label) => formatXAxis(label)}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
            }}
          />

          {showLegend && <Legend verticalAlign="top" height={50} wrapperStyle={{ paddingBottom: 10 }} />}

          {/* Reference lines */}
          {referenceLines.map((ref, idx) => (
            <ReferenceLine
              key={idx}
              y={ref.y}
              x={ref.x}
              yAxisId={ref.yAxisId || 'left'}
              stroke={ref.color || '#9ca3af'}
              label={ref.label}
              strokeDasharray="3 3"
            />
          ))}

          {/* Plot each line */}
          {lines.map((line, idx) => (
            <Line
              key={`${line.dataKey}-${idx}`}
              type="monotone"
              dataKey={line.dataKey}
              yAxisId={line.yAxisId || 'left'}
              stroke={line.color || '#3b82f6'}
              dot={false}
              strokeWidth={2}
              name={line.name || line.dataKey}
              isAnimationActive={false}
              connectNulls={true}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TimeSeriesChart;
