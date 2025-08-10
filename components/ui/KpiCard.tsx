import React from 'react';
import Card from './Card.tsx';
import Skeleton from './Skeleton.tsx';

const KpiCard: React.FC<{ title: string; value: string | number; description: string; isLoading: boolean; children?: React.ReactNode }> = ({ title, value, description, isLoading, children }) => (
    <Card className="p-6">
        <h3 className="text-base font-medium text-slate-500 dark:text-slate-400">{title}</h3>
        {isLoading ? <Skeleton className="h-10 w-32 mt-2" /> : <p className="text-4xl font-bold text-slate-800 dark:text-slate-100 mt-2">{value}</p>}
        <p className="text-xs text-slate-500 mt-2">{description}</p>
        {children}
    </Card>
);

export default KpiCard;