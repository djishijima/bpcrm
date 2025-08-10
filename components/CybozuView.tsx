import React from 'react';
import Card from './ui/Card.tsx';

const CybozuView: React.FC = () => {
  return (
    <Card className="h-full w-full flex flex-col">
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold">サイボウズ Office</h2>
      </div>
      <div className="flex-1 overflow-hidden">
        <iframe
          src="https://jp.cybozu.com/office/"
          title="Cybozu Office"
          className="w-full h-full border-0"
        />
      </div>
    </Card>
  );
};

export default CybozuView;