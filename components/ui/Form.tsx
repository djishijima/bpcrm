import React from 'react';

export const FormRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 sm:gap-4 sm:items-start">{children}</div>
);

export const FormLabel: React.FC<{ htmlFor: string; required?: boolean; children: React.ReactNode }> = ({ htmlFor, required, children }) => (
  <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700 dark:text-slate-300 sm:mt-px sm:pt-2">
    {children} {required && <span className="text-red-500">*</span>}
  </label>
);

export const FormControl: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mt-1 sm:mt-0 sm:col-span-2">{children}</div>
);

export const FormSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="space-y-4 pt-4 first:pt-0">
        <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-2">{title}</h4>
        <div className="space-y-4">{children}</div>
    </div>
);

const baseInputClasses = "block w-full px-3 py-2 bg-white dark:bg-slate-900 border rounded-md shadow-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none sm:text-sm transition-colors duration-200";
const normalClasses = "border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-200 focus:ring-sky-500 focus:border-sky-500";
const errorClasses = "border-red-500 dark:border-red-500 text-red-900 dark:text-red-300 placeholder-red-400 dark:placeholder-red-500 focus:ring-red-500 focus:border-red-500";

interface InputProps {
    hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & InputProps>(({ hasError, ...props }, ref) => (
    <input ref={ref} {...props} className={`${baseInputClasses} ${hasError ? errorClasses : normalClasses} ${props.className || ''}`.trim()} />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & InputProps>(({ hasError, ...props }, ref) => (
    <textarea ref={ref} {...props} className={`${baseInputClasses} ${hasError ? errorClasses : normalClasses} ${props.className || ''}`.trim()} />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & InputProps>(({ hasError, ...props }, ref) => (
    <select ref={ref} {...props} className={`${baseInputClasses} ${hasError ? errorClasses : normalClasses} ${props.className || ''}`.trim()} />
));
Select.displayName = 'Select';
