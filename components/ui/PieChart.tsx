import React from 'react';

export interface PieChartDataPoint {
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: PieChartDataPoint[];
  title?: string;
  className?: string;
}

const PieChart: React.FC<PieChartProps> = ({ data, title, className = '' }) => {
  if (!data || data.length === 0) {
    return <div className="text-center p-4 text-slate-500">データがありません。</div>;
  }
  
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) {
    return <div className="text-center p-4 text-slate-500">データがありません。</div>;
  }

  let cumulativePercent = 0;
  const segments = data.map(item => {
    const percent = item.value / total;
    const dashArray = 2 * Math.PI * 45;
    const dashOffset = dashArray * (1 - cumulativePercent);
    const strokeDasharray = `${percent * dashArray} ${dashArray * (1 - percent)}`;
    cumulativePercent += percent;
    return { ...item, dashOffset, strokeDasharray };
  });

  return (
    <div className={`w-full p-4 flex flex-col items-center ${className}`}>
      {title && <h4 className="font-semibold mb-4 text-slate-700 dark:text-slate-300">{title}</h4>}
      <div className="flex flex-col md:flex-row items-center gap-8">
        <svg viewBox="0 0 100 100" className="w-40 h-40 transform -rotate-90">
          <circle r="45" cx="50" cy="50" fill="transparent" stroke="#e2e8f0" strokeWidth="10" className="dark:stroke-slate-700" />
          {segments.map((segment, index) => (
            <circle
              key={index}
              r="45"
              cx="50"
              cy="50"
              fill="transparent"
              stroke={segment.color}
              strokeWidth="10"
              strokeDasharray={segment.strokeDasharray}
              strokeDashoffset={segment.dashOffset}
              className="transition-all duration-500"
            />
          ))}
        </svg>
        <div className="text-sm space-y-2">
          {data.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
              <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{((item.value / total) * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PieChart;