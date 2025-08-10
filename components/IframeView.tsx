import React from 'react';
import Card from './ui/Card.tsx';

interface IframeViewProps {
  src: string;
  title: string;
}

const IframeView: React.FC<IframeViewProps> = ({ src, title }) => {
  return (
    <Card className="h-full w-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-hidden">
        <iframe
          src={src}
          title={title}
          className="w-full h-full border-0"
        />
      </div>
    </Card>
  );
};

export default IframeView;
