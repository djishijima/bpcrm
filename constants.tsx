import React from 'react';
import { type TopLevelNavItem, type NavItem, type NavItemType, ProjectStatus, type Project } from './types.ts';

// --- Icons ---
export const HomeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" /></svg>
);
export const DocumentCheckIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
);
export const UsersIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" /></svg>
);
export const BanknotesIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125-1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" /></svg>
);
export const UserGroupIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m-7.5-2.226A6.668 6.668 0 0 0 12 21.75a6.668 6.668 0 0 0-3.618-1.031m0 0a6.035 6.035 0 0 1-3.036-1.011A6.035 6.035 0 0 1 2.25 12c0-1.747.662-3.323 1.734-4.512m4.682 4.682A6.035 6.035 0 0 1 12 8.25c1.747 0 3.323.662 4.512 1.734m0 0a6.035 6.035 0 0 1 1.011 3.036m0 0a6.035 6.035 0 0 1-1.011 3.036m0 0A6.035 6.035 0 0 1 12 15.75a6.035 6.035 0 0 1-3.036-1.011m0 0A6.035 6.035 0 0 1 8.25 12c0-1.747.662-3.323 1.734-4.512M12 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
);
export const DocumentTextIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12-3-3m0 0 3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>
);
export const CreditCardIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.5 3.75h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" /></svg>
);
export const ArrowRightOnRectangleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
  </svg>
);
export const ChevronDownIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
  </svg>
);
export const ChevronLeftIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
  </svg>
);
export const ChevronRightIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
  </svg>
);
export const ChartBarIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" /></svg>
);
export const BuildingStorefrontIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5A.75.75 0 0 1 14.25 12h.01a.75.75 0 0 1 .75.75v7.5m-3.75 0v-7.5A.75.75 0 0 0 9.75 12h.01a.75.75 0 0 0 .75.75v7.5m-3.75 0v-7.5A.75.75 0 0 1 6.75 12h.01a.75.75 0 0 1 .75.75v7.5m-3.75 0v-7.5A.75.75 0 0 0 3 12h.01a.75.75 0 0 0 .75.75v7.5m6-15h.008v.008H9.75v-.008Zm3.75 0h.008v.008H13.5v-.008Zm3.75 0h.008v.008H17.25v-.008Zm2.25-4.5h-15a2.25 2.25 0 0 0-2.25 2.25v15a2.25 2.25 0 0 0 2.25 2.25h15a2.25 2.25 0 0 0 2.25-2.25V3.75A2.25 2.25 0 0 0 19.5 1.5Z" /></svg>
);
export const ShoppingCartIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c.51 0 .962-.344 1.087-.835l1.823-6.811a1.5 1.5 0 0 0-1.087-1.835H5.232c-.51 0-.962.344-1.087.835L3 7.5M7.5 14.25 6 16.5m1.5-2.25L5.25 9" /></svg>
);
export const WrenchScrewdriverIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M11.25 4.5l7.5 7.5-7.5 7.5m-6-15l7.5 7.5-7.5 7.5" /></svg>
);
export const ArchiveBoxIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" /></svg>
);
export const DocumentIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12-3-3m0 0 3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>
);
export const TruckIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v.958m12 0H3.375V9.75m14.25-3.375c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125H3.375c-.621 0-1.125-.504-1.125-1.125v-1.5c0-.621.504 1.125 1.125 1.125h13.5Z" /></svg>
);
export const UserCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
);
export const Cog6ToothIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.43.992a6.759 6.759 0 0 1 0 1.255c-.008.378.138.75.43.99l1.004.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.333.183-.582.495-.644.869l-.213 1.28c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.063-.374-.313-.686-.645-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.075-.124l-1.217.456a1.125 1.125 0 0 1-1.37-.49l-1.296-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.759 6.759 0 0 1 0-1.255c.008-.378-.138.75-.43-.99l-1.004-.828a1.125 1.125 0 0 1-.26-1.43l1.298-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
);
export const BeakerIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c.102-.134.21-.263.328-.385A2.25 2.25 0 0 1 12 2.25c.832 0 1.5.672 1.5 1.5v5.714m0 0a2.25 2.25 0 0 0 .659 1.591L19 14.5M15 14.5v-5.714c0-.828-.672-1.5-1.5-1.5s-1.5.672-1.5 1.5v5.714m0 0a2.25 2.25 0 0 0 .659 1.591L15 14.5M5 14.5a2.25 2.25 0 0 0-.659-1.591V3.104a2.25 2.25 0 0 1 1.828-2.223c.243-.034.488-.052.738-.052s.495.018.738.052A2.25 2.25 0 0 1 9.75 3.104v5.714a2.25 2.25 0 0 0 .659 1.591L14.25 18l-2.672 2.672a.75.75 0 0 1-1.06 0L9.818 19.318a.75.75 0 0 0-1.06 0L6.086 22.03a.75.75 0 0 1-1.06 0L2.25 19.25a.75.75 0 0 1 0-1.06L5 14.5Z" /></svg>
);
export const BookOpenIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" /></svg>
);
export const LinkIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" /></svg>
);
export const CalendarDaysIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0h18M12 12.75h.008v.008H12v-.008Z" /></svg>
);
export const UserPlusIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z" /></svg>
);
export const KeyIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" /></svg>
);
export const DocumentDuplicateIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" /></svg>
);
export const ArchiveBoxArrowDownIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
);
export const CircleStackIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375" /></svg>
);
export const NewspaperIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M12 7.5h-1.5m-1.5-3h-1.5a.75.75 0 0 0-.75.75V18a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 18V6.375c0-.621-.504-1.125-1.125-1.125H12zM3.375 7.5h1.5a.75.75 0 0 1 .75.75V18a2.25 2.25 0 0 1-2.25 2.25H3.375A2.25 2.25 0 0 1 1.125 18V6.375c0-.621.504-1.125 1.125-1.125h1.125c.621 0 1.125.504 1.125 1.125V7.5z" /></svg>
);


// --- Navigation ---
export const NAV_ITEMS: TopLevelNavItem[] = [
  { id: 'dashboard', label: 'ダッシュボード', icon: <HomeIcon className="w-5 h-5" />, type: 'link' },
  {
    id: 'analysis',
    label: '分析',
    icon: <ChartBarIcon className="w-5 h-5" />,
    type: 'category',
    children: [
      { id: 'activity-kpi', label: '活動分析', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
      { id: 'sales-kpi', label: '販売KPI', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
      { id: 'purchase-kpi', label: '購買KPI', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
      { id: 'production-kpi', label: '生産KPI', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
      { id: 'inventory-dashboard', label: '在庫ダッシュボード', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
      { id: 'budget-actual-management', label: '予算実績管理', icon: <BanknotesIcon className="w-5 h-5" />, type: 'link' },
      { id: 'kpi-trends', label: '実績推移表', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
      { id: 'cost-estimate-analysis', label: '原価見積分析', icon: <ChartBarIcon className="w-5 h-5" />, type: 'link' },
    ]
  },
  { 
    id: 'approvals', 
    label: '承認管理', 
    icon: <DocumentCheckIcon className="w-5 h-5" />, 
    type: 'category',
    children: [
      { id: 'approvals', label: '承認トレイ', icon: <DocumentCheckIcon className="w-5 h-5" />, type: 'link' },
      { id: 'admin-routes', label: '承認ルート設定', icon: <Cog6ToothIcon className="w-5 h-5" />, type: 'link' },
    ]
  },
  {
    id: 'requests',
    label: '各種申請',
    icon: <DocumentTextIcon className="w-5 h-5" />,
    type: 'category',
    children: [
      { id: 'expense-application', label: '経費精算申請', icon: <BanknotesIcon className="w-5 h-5" />, type: 'link' },
      { id: 'transport-application', label: '交通費申請', icon: <TruckIcon className="w-5 h-5" />, type: 'link' },
      { id: 'leave-application', label: '休暇申請', icon: <CalendarDaysIcon className="w-5 h-5" />, type: 'link' },
      { id: 'no-cost-application', label: '金額なし決裁', icon: <DocumentIcon className="w-5 h-5" />, type: 'link' },
      { id: 'daily-report', label: '業務報告', icon: <DocumentIcon className="w-5 h-5" />, type: 'link' },
    ],
  },
  {
    id: 'sales',
    label: '営業管理',
    icon: <BuildingStorefrontIcon className="w-5 h-5" />,
    type: 'category',
    children: [
      { id: 'estimates', label: '見積管理', icon: <NewspaperIcon className="w-5 h-5" />, type: 'link' },
      { id: 'sales-orders', label: '受注管理', icon: <DocumentTextIcon className="w-5 h-5" />, type: 'link' },
      { id: 'ar-invoices', label: '売上・請求管理', icon: <BanknotesIcon className="w-5 h-5" />, type: 'link' },
      { id: 'customers', label: '得意先マスタ', icon: <UserGroupIcon className="w-5 h-5" />, type: 'link' },
    ],
  },
  {
    id: 'ops',
    label: '業務管理',
    icon: <WrenchScrewdriverIcon className="w-5 h-5" />,
    type: 'category',
    children: [
      { id: 'schedule', label: 'スケジュール管理', icon: <CalendarDaysIcon className="w-5 h-5" />, type: 'link' },
      { id: 'print-jobs', label: '生産ジョブ管理', icon: <Cog6ToothIcon className="w-5 h-5" />, type: 'link' },
      { id: 'work-logs', label: '実績入力', icon: <DocumentTextIcon className="w-5 h-5" />, type: 'link' },
      { id: 'purchase-orders', label: '購買(発注)管理', icon: <ShoppingCartIcon className="w-5 h-5" />, type: 'link' },
      { id: 'cost-profit-management', label: '原価・利益管理', icon: <BanknotesIcon className="w-5 h-5" />, type: 'link' },
      {
        id: 'inventory-management',
        label: '在庫管理',
        icon: <ArchiveBoxIcon className="w-5 h-5" />,
        type: 'category',
        children: [
          { id: 'inventory-items', label: '在庫品目マスタ', icon: <ArchiveBoxIcon className="w-5 h-5" />, type: 'link' },
          { id: 'product-inventory', label: '製品在庫管理', icon: <ArchiveBoxIcon className="w-5 h-5" />, type: 'link' },
          { id: 'plate-management', label: '在版管理', icon: <CircleStackIcon className="w-5 h-5" />, type: 'link' },
          { id: 'stock-movement', label: '入出庫入力', icon: <ArchiveBoxArrowDownIcon className="w-5 h-5" />, type: 'link' },
        ]
      },
    ],
  },
  {
      id: 'ai-studio',
      label: 'AI Studio',
      icon: <BeakerIcon className="w-5 h-5" />,
      type: 'category',
      children: [
          { id: 'ai-writer', label: '原稿作成', icon: <DocumentTextIcon className="w-5 h-5" />, type: 'link' },
          { id: 'ai-proof', label: '校正・校閲', icon: <DocumentCheckIcon className="w-5 h-5" />, type: 'link' },
          { id: 'ai-stt', label: '文字起こし', icon: <DocumentIcon className="w-5 h-5" />, type: 'link' },
      ]
  },
  {
      id: 'shortcuts',
      label: '業務メニュー',
      icon: <LinkIcon className="w-5 h-5" />,
      type: 'category',
      children: [
          { id: 'cybozu', label: 'サイボウズ Office', icon: <LinkIcon className="w-5 h-5" />, type: 'link' },
          { id: 'chatwork', label: 'Chatwork', icon: <LinkIcon className="w-5 h-5" />, type: 'link' },
      ]
  },
  {
      id: 'admin',
      label: '管理者設定',
      icon: <Cog6ToothIcon className="w-5 h-5" />,
      type: 'category',
      children: [
          { id: 'admin-users', label: 'ユーザー管理', icon: <UsersIcon className="w-5 h-5" />, type: 'link' },
          { id: 'approvers-admin', label: '承認者設定', icon: <UserGroupIcon className="w-5 h-5" />, type: 'link' },
          {
            id: 'admin-masters',
            label: 'マスタ管理',
            icon: <Cog6ToothIcon className="w-5 h-5" />,
            type: 'category',
            children: [
              { id: 'vendors', label: '支払先マスタ', icon: <BuildingStorefrontIcon className="w-5 h-5" />, type: 'link' },
              { id: 'gl-accounts', label: '勘定科目マスタ', icon: <BanknotesIcon className="w-5 h-5" />, type: 'link' },
              { id: 'allocation-masters', label: '配賦区分マスタ', icon: <BanknotesIcon className="w-5 h-5" />, type: 'link' },
              { id: 'process-master', label: '工程マスタ', icon: <WrenchScrewdriverIcon className="w-5 h-5" />, type: 'link' },
            ]
          },
          { id: 'notification-settings', label: '通知設定', icon: <Cog6ToothIcon className="w-5 h-5" />, type: 'link' },
          { id: 'system-log', label: 'エラーログ', icon: <Cog6ToothIcon className="w-5 h-5" />, type: 'link' },
          { id: 'ai-error-reports', label: 'AI不具合報告', icon: <BeakerIcon className="w-5 h-5" />, type: 'link' },
          { id: 'ai-chat-logs', label: 'AIチャットログ', icon: <BeakerIcon className="w-5 h-5" />, type: 'link' },
          { id: 'system-usage', label: 'ナレッジベース', icon: <BookOpenIcon className="w-5 h-5" />, type: 'link' },
      ],
  },
];


// --- Utilities ---
const flattenNavItems = (items: NavItem[]): ({ id: string; label: string; })[] => {
    const flatList: ({ id: string; label: string; })[] = [];
    
    items.forEach(item => {
        if (item.type === 'link') {
            flatList.push({ id: item.id, label: item.label });
        } else if (item.type === 'category') {
            // Add category itself to the map if it's clickable
            // flatList.push({ id: item.id, label: item.label });
            // Recursively process children
            flatList.push(...flattenNavItems(item.children));
        }
    });
    return flatList;
};


export const ALL_NAV_ITEMS_MAP = new Map(flattenNavItems(NAV_ITEMS).map(item => [item.id as NavItemType, item]));

export const ADMIN_ONLY_VIEWS: NavItemType[] = [
    'admin-users', 'approvers-admin', 'gl-accounts', 'allocation-masters', 'vendors',
    'system-log', 'ai-error-reports', 'ai-chat-logs', 'notification-settings', 'system-usage',
    'admin-routes', 'process-master'
];
export const ADMIN_ONLY_VIEWS_SET = new Set(ADMIN_ONLY_VIEWS);

export const APPLICATION_CODE_TO_VIEW_ID: Record<string, NavItemType> = {
    'EXP': 'expense-application',
    'TRP': 'transport-application',
    'LEV': 'leave-application',
    'NOC': 'no-cost-application',
    'DRP': 'daily-report',
};

export const IFRAME_URLS: { [key in NavItemType]?: string } = {
    'cybozu': 'https://jp.cybozu.com/office/',
    'chatwork': 'https://www.chatwork.com/ja/',
};

// --- Mock Data ---
export const MOCK_PROJECTS: Project[] = [
    { id: 'p1', name: '2024年会社案内パンフレット', client: '株式会社ABC', dueDate: '2024-08-15', status: ProjectStatus.InProgress, manager: '佐藤' },
    { id: 'p2', name: '新製品カタログ', client: 'XYZ株式会社', dueDate: '2024-07-30', status: ProjectStatus.Proofing, manager: '鈴木' },
    { id: 'p3', name: '月刊誌「Town Info」8月号', client: 'タウン情報社', dueDate: '2024-07-25', status: ProjectStatus.Printing, manager: '高橋' },
    { id: 'p4', name: '株主総会資料', client: '東西ホールディングス', dueDate: '2024-09-01', status: ProjectStatus.Planning, manager: '田中' },
    { id: 'p5', name: 'イベントポスター', client: '市役所文化課', dueDate: '2024-07-20', status: ProjectStatus.Completed, manager: '伊藤' },
];