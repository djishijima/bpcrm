import React from 'react';
import Card from './ui/Card.tsx';

const ChatworkView: React.FC = () => {
  return (
    <Card className="h-full w-full flex flex-col">
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold">Chatwork</h2>
      </div>
      <div className="flex-1 overflow-hidden">
        <iframe
          src="https://www.chatwork.com/ja"
          title="Chatwork"
          className="w-full h-full border-0"
        />
      </div>
    </Card>
  );
};

export default ChatworkView;