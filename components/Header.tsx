import React from 'react';
import { type Theme } from '../types.ts';

interface HeaderProps {
  title: string;
  theme: Theme;
  toggleTheme: () => void;
}

const SunIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.95-4.223-1.591 1.591M5.25 12H3m4.223-4.95L6.036 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
    </svg>
);

const MoonIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25c0 5.385 4.365 9.75 9.75 9.75 2.138 0 4.123-.69 5.752-1.848Z" />
    </svg>
);

const Header: React.FC<HeaderProps> = ({ title, theme, toggleTheme }) => {
  return (
    <header className="flex h-16 items-center justify-between bg-white dark:bg-slate-800 px-6 lg:px-8 border-b border-slate-200 dark:border-slate-700 flex-shrink-0">
      <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{title}</h1>
      <div className="flex items-center">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 dark:focus:ring-offset-slate-800 transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? (
            <MoonIcon className="h-6 w-6 text-slate-600 dark:text-slate-300" />
          ) : (
            <SunIcon className="h-6 w-6 text-slate-600 dark:text-slate-300" />
          )}
        </button>
      </div>
    </header>
  );
};

export default Header;