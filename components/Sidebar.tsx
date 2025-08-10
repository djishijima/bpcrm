import React, { useState, useEffect, useCallback } from 'react';
import { type TopLevelNavItem, type NavItemType, type NavLink, type NavItem, type NavCategory } from '../types.ts';
import { ArrowRightOnRectangleIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from '../constants.tsx';

interface SidebarProps {
  activeView: NavItemType;
  setActiveView: (view: NavItemType) => void;
  onLogout: () => void;
  userEmail?: string;
  userRole?: string;
  navItems: TopLevelNavItem[];
  isCollapsed: boolean;
  onToggle: () => void;
}

const findAncestors = (items: NavItem[], activeId: NavItemType): string[] => {
    for (const item of items) {
        if (item.id === activeId) {
            return []; // Found at this level, no ancestors within this list
        }
        if (item.type === 'category') {
            const path = findAncestors(item.children, activeId);
            if (path.length > 0 || item.children.some(child => child.id === activeId)) {
                return [item.id, ...path];
            }
        }
    }
    return [];
};


const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView, onLogout, userEmail, userRole, navItems, isCollapsed, onToggle }) => {
    const [openCategories, setOpenCategories] = useState<Set<string>>(() => {
        if (isCollapsed) return new Set();
        return new Set(findAncestors(navItems, activeView));
    });

    useEffect(() => {
        if (isCollapsed) {
            setOpenCategories(new Set());
        } else {
            setOpenCategories(new Set(findAncestors(navItems, activeView)));
        }
    }, [isCollapsed, activeView, navItems]);


    const toggleCategory = (categoryId: string) => {
        if (isCollapsed) return;
        setOpenCategories(prev => {
            const next = new Set(prev);
            if (next.has(categoryId)) {
                next.delete(categoryId);
            } else {
                next.add(categoryId);
            }
            return next;
        });
    };

    const NavItemRenderer: React.FC<{ item: NavItem; level: number }> = useCallback(({ item, level }) => {
        const isActive = activeView === item.id;
        const indentClass = `pl-${3 + level * 4}`;

        if (item.type === 'link') {
            const baseClasses = `flex items-center py-2 rounded-md text-sm font-medium transition-colors w-full ${isCollapsed ? 'justify-center px-2' : indentClass}`;
            const activeClasses = 'bg-sky-600/20 text-sky-300';
            const inactiveClasses = 'text-slate-300 hover:bg-slate-700 hover:text-white';
            const finalClassName = `${baseClasses} ${isActive ? activeClasses : inactiveClasses}`;

            const content = (
                <>
                    {item.icon && <span className={`h-5 w-5 flex-shrink-0 opacity-80 ${isCollapsed ? '' : 'mr-3'}`}>{item.icon}</span>}
                    {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
                </>
            );

            if (item.href) {
                return (
                    <a href={item.href} target="_blank" rel="noopener noreferrer" className={finalClassName} title={isCollapsed ? item.label : undefined}>
                        {content}
                    </a>
                );
            }

            return (
                <a href="#" onClick={(e) => { e.preventDefault(); setActiveView(item.id as NavItemType); }} className={finalClassName} title={isCollapsed ? item.label : undefined}>
                    {content}
                </a>
            );
        }

        if (item.type === 'category') {
            const isOpen = openCategories.has(item.id);
            return (
                <div>
                    <button
                        onClick={() => toggleCategory(item.id)}
                        className={`w-full flex items-center justify-between py-2 rounded-md text-sm font-medium transition-colors text-slate-300 hover:bg-slate-700 hover:text-white ${isCollapsed ? 'justify-center px-2' : indentClass}`}
                        title={isCollapsed ? item.label : undefined}
                    >
                        <div className="flex items-center truncate">
                            {item.icon && <span className={`h-5 w-5 flex-shrink-0 opacity-80 ${isCollapsed ? '' : 'mr-3'}`}>{item.icon}</span>}
                            {!isCollapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                        </div>
                        {!isCollapsed && <ChevronDownIcon className={`w-4 h-4 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} />}
                    </button>
                    {!isCollapsed && isOpen && (
                        <div className="py-1 space-y-1">
                            {item.children.map(child => <NavItemRenderer key={child.id} item={child} level={level + 1} />)}
                        </div>
                    )}
                </div>
            );
        }
        return null;
    }, [activeView, isCollapsed, openCategories, setActiveView, toggleCategory]);

  return (
    <div className={`bg-slate-800 text-slate-200 flex flex-col h-full border-r border-slate-700 transition-all duration-300 ease-in-out ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className={`h-16 flex items-center justify-center px-4 text-xl font-bold border-b border-slate-700 transition-all duration-300 ${isCollapsed ? 'px-2' : 'px-4'}`}>
        <span className="text-white whitespace-nowrap">{isCollapsed ? '文' : '文唱堂印刷'}</span>
      </div>
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto overflow-x-hidden">
        {navItems.map((item) => (
            <NavItemRenderer key={item.id} item={item} level={0} />
        ))}
      </nav>
      <div className={`border-t border-slate-700 transition-all duration-300 ${isCollapsed ? 'p-2' : 'px-4 py-4'}`}>
        <div 
          className={`flex items-center p-2 rounded-lg cursor-pointer transition-colors ${isCollapsed ? 'justify-center' : '-mx-2'} ${activeView === 'profile' ? 'bg-slate-700' : 'hover:bg-slate-700/50'}`}
          onClick={() => setActiveView('profile')}
          title={isCollapsed ? userEmail : undefined}
        >
            <div className="w-10 h-10 rounded-full bg-sky-500 flex items-center justify-center font-bold text-white flex-shrink-0">
              {userEmail ? userEmail.charAt(0).toUpperCase() : 'U'}
            </div>
            {!isCollapsed && (
              <div className="ml-3 overflow-hidden">
                  <p className="text-sm font-medium text-white truncate" title={userEmail}>{userEmail || 'User'}</p>
                  <p className="text-xs text-slate-400">{userRole}</p>
              </div>
            )}
        </div>
         <button
            onClick={onLogout}
            className={`w-full flex items-center mt-4 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 text-slate-300 hover:bg-slate-700 hover:text-white ${isCollapsed ? 'justify-center' : ''}`}
            title={isCollapsed ? 'ログアウト' : undefined}
          >
            <ArrowRightOnRectangleIcon className={`w-5 h-5 ${isCollapsed ? '' : 'mr-2'}`} />
            {!isCollapsed && 'ログアウト'}
        </button>
        <div className={`mt-4 pt-2 border-t border-slate-700`}>
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:bg-slate-700 hover:text-white"
                aria-label={isCollapsed ? 'サイドバーを展開' : 'サイドバーを折りたたむ'}
            >
                {isCollapsed ? <ChevronRightIcon className="w-5 h-5" /> : <ChevronLeftIcon className="w-5 h-5" />}
            </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;