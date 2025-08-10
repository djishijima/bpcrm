import React from 'react';
import Card from './ui/Card.tsx';

const SubjectsView: React.FC = () => {
  return (
    <Card>
      <div className="p-8 text-center">
        <h2 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Subjects View</h2>
        <p className="mt-4 text-slate-500 dark:text-slate-400">このページは現在準備中です。</p>
        <div className="mt-8">
          <svg className="mx-auto h-24 w-24 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 12" />
          </svg>
        </div>
      </div>
    </Card>
  );
};

export default SubjectsView;