import React from 'react';
import { ProjectStatus, APPLICATION_STATUS_MAP } from '../../types.ts';

interface BadgeProps {
  status: string; // Accepts any string, including mapped status names
}

const Badge: React.FC<BadgeProps> = ({ status }) => {
  const statusColors: { [key: string]: string } = {
    // Project Statuses
    [ProjectStatus.Planning]: 'bg-slate-200 text-slate-800 dark:bg-slate-600 dark:text-slate-100',
    [ProjectStatus.InProgress]: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
    [ProjectStatus.Proofing]: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
    [ProjectStatus.Printing]: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
    [ProjectStatus.Completed]: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
    [ProjectStatus.OnHold]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
    
    // Approval, Application, and Request Statuses from APPLICATION_STATUS_MAP
    [APPLICATION_STATUS_MAP.draft]: 'bg-slate-200 text-slate-800 dark:bg-slate-600 dark:text-slate-100', // 下書き
    [APPLICATION_STATUS_MAP.submitted]: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300', // 提出済
    [APPLICATION_STATUS_MAP.pending_approval]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300', // 承認待ち
    [APPLICATION_STATUS_MAP.approved]: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300', // 承認済
    [APPLICATION_STATUS_MAP.rejected]: 'bg-red-200 text-red-800 dark:bg-red-900/60 dark:text-red-300', // 却下済
    [APPLICATION_STATUS_MAP.canceled]: 'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-100', // 取り消し済

    // Lead Statuses
    '新規': 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
    '連絡中': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
    '提案中': 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
    '交渉中': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
    '受注': 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
    '失注': 'bg-red-200 text-red-800 dark:bg-red-900/60 dark:text-red-300',
    
    // Generic Active/Inactive
    '有効': 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
    '無効': 'bg-slate-200 text-slate-800 dark:bg-slate-600 dark:text-slate-100',
  };

  const colorClass = statusColors[status] || 'bg-slate-200 text-slate-800 dark:bg-slate-600 dark:text-slate-100';

  return (
    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${colorClass}`}>
      {status}
    </span>
  );
};

export default Badge;