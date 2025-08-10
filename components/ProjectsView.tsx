

import React, { useState } from 'react';
import Card from './ui/Card.tsx';
import Badge from './ui/Badge.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { MOCK_PROJECTS } from '../constants.tsx';
import { type Project } from '../types.ts';

const DetailItem: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
    <div className="py-2">
        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm text-slate-900 dark:text-slate-200">{children || '-'}</dd>
    </div>
);

const ProjectsView: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const openDetailModal = (project: Project) => {
      setSelectedProject(project);
      setIsModalOpen(true);
  };

  const closeModal = () => {
      setSelectedProject(null);
      setIsModalOpen(false);
  };

  return (
    <>
      <Card>
          <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">案件管理</h2>
              <Button onClick={() => alert('新規案件作成機能は準備中です。')}>新規案件作成</Button>
          </div>
          <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                  <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                      <tr>
                          <th scope="col" className="px-6 py-3">プロジェクト名</th>
                          <th scope="col" className="px-6 py-3">クライアント</th>
                          <th scope="col" className="px-6 py-3">担当者</th>
                          <th scope="col" className="px-6 py-3">納期</th>
                          <th scope="col" className="px-6 py-3">ステータス</th>
                          <th scope="col" className="px-6 py-3 text-right">操作</th>
                      </tr>
                  </thead>
                  <tbody>
                      {MOCK_PROJECTS.length > 0 ? (
                        MOCK_PROJECTS.map((project) => (
                            <tr key={project.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                <th scope="row" className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                    {project.name}
                                </th>
                                <td className="px-6 py-4">{project.client}</td>
                                <td className="px-6 py-4">{project.manager}</td>
                                <td className="px-6 py-4">{project.dueDate}</td>
                                <td className="px-6 py-4">
                                    <Badge status={project.status} />
                                </td>
                                <td className="px-6 py-4 text-right">
                                  <Button variant="secondary" size="sm" onClick={() => openDetailModal(project)}>詳細</Button>
                                </td>
                            </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="text-center py-10 text-slate-500 dark:text-slate-400">
                            表示する案件がありません。
                          </td>
                        </tr>
                      )}
                  </tbody>
              </table>
          </div>
      </Card>
      <Modal 
        isOpen={isModalOpen} 
        onClose={closeModal} 
        title="案件詳細"
        footer={<Button variant="secondary" onClick={closeModal}>閉じる</Button>}
      >
        {selectedProject && (
          <dl>
            <DetailItem label="プロジェクト名">{selectedProject.name}</DetailItem>
            <DetailItem label="クライアント">{selectedProject.client}</DetailItem>
            <DetailItem label="担当者">{selectedProject.manager}</DetailItem>
            <DetailItem label="納期">{selectedProject.dueDate}</DetailItem>
            <DetailItem label="ステータス"><Badge status={selectedProject.status} /></DetailItem>
          </dl>
        )}
      </Modal>
    </>
  );
};

export default ProjectsView;