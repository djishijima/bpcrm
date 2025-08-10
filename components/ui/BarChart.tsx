import React from 'react';

export interface BarChartDataPoint {
  label: string;
  value: number;
  value2?: number; // For stacked bar
}

interface BarChartProps {
  data: BarChartDataPoint[];
  title?: string;
  className?: string;
}

const BarChart: React.FC<BarChartProps> = ({ data, title, className = '' }) => {
  if (!data || data.length === 0) {
    return <div className="text-center p-4 text-slate-500">データがありません。</div>;
  }
  
  const maxValue = Math.max(...data.map(d => d.value + (d.value2 || 0)), 1);
  const yAxisLabels = Array.from({ length: 5 }, (_, i) => Math.round(maxValue * (1 - i / 4))).filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div className={`w-full h-80 p-4 relative ${className}`}>
      {title && <h4 className="text-center font-semibold mb-4 text-slate-700 dark:text-slate-300">{title}</h4>}
      <div className="h-full flex items-end gap-2 pr-4 pl-12 relative pt-8">
        {data.map((item, index) => (
          <div key={index} className="flex-1 group relative h-full flex flex-col justify-end">
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-max bg-slate-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              {item.label}<br/>
              値1: {item.value.toLocaleString()}
              {item.value2 !== undefined && <br/>}
              {item.value2 !== undefined && `値2: ${item.value2.toLocaleString()}`}
            </div>
            {item.value2 !== undefined && (
              <div
                className="w-full bg-red-400 hover:bg-red-500 transition-colors"
                style={{ height: `${(item.value2 / maxValue) * 100}%` }}
              />
            )}
            <div
              className="w-full bg-sky-500 hover:bg-sky-400 transition-colors"
              style={{ height: `${(item.value / maxValue) * 100}%` }}
            />
            <div className="text-center text-xs text-slate-500 mt-1 truncate absolute -bottom-5 w-full">{item.label}</div>
          </div>
        ))}
        <div className="absolute top-0 left-0 bottom-6 h-full flex flex-col justify-between text-xs text-slate-500 -z-0">
          {yAxisLabels.map((label) => (
            <div key={label} className="flex items-center gap-2 h-0">
              <span className="w-10 text-right">{label.toLocaleString()}</span>
              <div className="flex-1 border-b border-dashed border-slate-200 dark:border-slate-700"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BarChart;