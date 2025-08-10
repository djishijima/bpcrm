import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Textarea, Select } from './ui/Form.tsx';

// Icons
const ChevronLeftIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
  </svg>
);
const ChevronRightIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
  </svg>
);

// Types
type ViewMode = 'month' | 'week' | 'day';

type CalendarDbEvent = {
  id: string;
  project_id: string | null;
  customer_id: string | null;
  user_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  start_time: string; // ISO string
  end_time: string; // ISO string
  is_all_day: boolean;
  event_type: string | null;
};

type CalendarEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  color: 'blue' | 'green';
  data: CalendarDbEvent;
};

const EVENT_COLORS = {
  blue: {
    bg: 'bg-sky-100 dark:bg-sky-900/50',
    border: 'border-sky-500',
    text: 'text-sky-800 dark:text-sky-200',
  },
  green: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/50',
    border: 'border-emerald-500',
    text: 'text-emerald-800 dark:text-emerald-200',
  },
};

// Date helpers
const getWeekDays = (baseDate: Date): Date[] => {
  const date = new Date(baseDate);
  const day = date.getDay();
  const diff = date.getDate() - day; // Sunday is 0
  const startOfWeek = new Date(date.setDate(diff));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });
};

const isSameDay = (d1: Date, d2: Date) => 
  d1.getFullYear() === d2.getFullYear() && 
  d1.getMonth() === d2.getMonth() && 
  d1.getDate() === d2.getDate();

const formatTime = (date: Date) => date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hour12: false });

// Helper to format Date for <input type="datetime-local">
const formatForDateTimeLocal = (date: Date) => {
    const offset = date.getTimezoneOffset() * 60000;
    const localDate = new Date(date.getTime() - offset);
    return localDate.toISOString().slice(0, 16);
};

const ScheduleView: React.FC = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [viewMode, setViewMode] = useState<ViewMode>('month');
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<SupabaseUser | null>(null);

    const [projects, setProjects] = useState<{ id: string, name: string }[]>([]);
    const [customers, setCustomers] = useState<{ id: string, company_name: string }[]>([]);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalEventData, setModalEventData] = useState<Partial<CalendarDbEvent> | null>(null);

    useEffect(() => {
        const fetchUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUser(user);
        };
        fetchUser();
    }, []);

    const { viewStart, viewEnd, headerTitle, daysForView } = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const day = currentDate.getDate();
        
        switch (viewMode) {
        case 'week': {
            const week = getWeekDays(currentDate);
            const start = week[0];
            const end = week[6];
            end.setHours(23, 59, 59, 999);
            const title = `${start.getFullYear()}年 ${start.getMonth() + 1}月`;
            return { viewStart: start, viewEnd: end, headerTitle: title, daysForView: week };
        }
        case 'day': {
            const title = `${year}年${month + 1}月${day}日`;
            const start = new Date(currentDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(currentDate);
            end.setHours(23, 59, 59, 999);
            return { viewStart: start, viewEnd: end, headerTitle: title, daysForView: [currentDate] };
        }
        case 'month':
        default: {
            const firstDay = new Date(year, month, 1);
            const lastDay = new Date(year, month + 1, 0);
            const start = new Date(firstDay);
            const startDayOfWeek = start.getDay();
            start.setDate(start.getDate() - startDayOfWeek);
            const end = new Date(lastDay);
            const endDayOfWeek = end.getDay();
            end.setDate(end.getDate() + (6 - endDayOfWeek));
            end.setHours(23, 59, 59, 999);
            const days = [];
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            days.push(new Date(d));
            }
            return { viewStart: start, viewEnd: end, headerTitle: `${year}年 ${month + 1}月`, daysForView: days };
        }
        }
    }, [currentDate, viewMode]);

    const fetchEvents = useCallback(async () => {
        if (!viewStart || !viewEnd) return;
        setIsLoading(true);

        try {
            const { data, error } = await supabase
                .from('calendar_events')
                .select('*')
                .gte('end_time', viewStart.toISOString())
                .lte('start_time', viewEnd.toISOString());

            if (error) throw error;
            
            const newEvents: CalendarEvent[] = (data || []).map(event => ({
                id: event.id,
                title: event.title,
                start: new Date(event.start_time),
                end: new Date(event.end_time),
                allDay: event.is_all_day,
                color: 'blue',
                data: event as CalendarDbEvent,
            }));
            setEvents(newEvents);
        } catch (err: any) {
            console.error("Error fetching calendar events:", err.message || err);
        } finally {
            setIsLoading(false);
        }
    }, [viewStart, viewEnd]);

    useEffect(() => {
        fetchEvents();
        const channel = supabase.channel('public:calendar_events')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'calendar_events' }, fetchEvents)
          .subscribe();
        
        return () => {
            supabase.removeChannel(channel);
        }
    }, [fetchEvents]);
    
    useEffect(() => {
        const fetchRelatedData = async () => {
            const { data: projectsData } = await supabase.from('projects').select('id, name');
            setProjects(projectsData as any || []);

            const { data: customersData } = await supabase.from('customers').select('id, company_name');
            setCustomers(customersData as any || []);
        };
        fetchRelatedData();
    }, []);

    const handlePrev = () => {
        const d = new Date(currentDate);
        if (viewMode === 'month') d.setMonth(d.getMonth() - 1);
        else if (viewMode === 'week') d.setDate(d.getDate() - 7);
        else if (viewMode === 'day') d.setDate(d.getDate() - 1);
        setCurrentDate(d);
    };
    const handleNext = () => {
        const d = new Date(currentDate);
        if (viewMode === 'month') d.setMonth(d.getMonth() + 1);
        else if (viewMode === 'week') d.setDate(d.getDate() + 7);
        else if (viewMode === 'day') d.setDate(d.getDate() + 1);
        setCurrentDate(d);
    };
    const handleToday = () => setCurrentDate(new Date());

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setModalEventData(null);
    };

    const handleOpenCreateModal = (start: Date, end?: Date, isAllDay: boolean = true) => {
        const defaultEnd = new Date(start);
        defaultEnd.setHours(start.getHours() + 1);
        setModalEventData({
            start_time: start.toISOString(),
            end_time: (end || defaultEnd).toISOString(),
            is_all_day: isAllDay,
        });
        setIsModalOpen(true);
    };
    
    const handleOpenEditModal = (event: CalendarEvent) => {
        setModalEventData({ ...event.data });
        setIsModalOpen(true);
    };
    
    const handleSaveEvent = async (eventData: Partial<CalendarDbEvent>) => {
        if (!currentUser) return;
        
        const payload = {
            user_id: currentUser.id,
            title: eventData.title || '無題の予定',
            description: eventData.description,
            start_time: new Date(eventData.start_time!).toISOString(),
            end_time: new Date(eventData.end_time!).toISOString(),
            is_all_day: eventData.is_all_day,
            project_id: eventData.project_id || null,
            customer_id: eventData.customer_id || null,
        };
    
        const { error } = eventData.id
            ? await (supabase.from('calendar_events') as any).update(payload).eq('id', eventData.id)
            : await (supabase.from('calendar_events') as any).insert([payload]);
    
        if (error) {
            alert("予定の保存に失敗しました: " + error.message);
        } else {
            handleCloseModal();
        }
    };
    
    const handleDeleteEvent = async (eventId: string) => {
        if (!window.confirm("この予定を削除しますか？")) return;
        const { error } = await supabase.from('calendar_events').delete().eq('id', eventId);
        if (error) {
            alert("予定の削除に失敗しました: " + error.message);
        } else {
            handleCloseModal();
        }
    };

    const today = new Date();

    return (
        <div className="h-full">
            <Card className="flex flex-col h-full overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1"><Button variant="secondary" size="sm" onClick={handlePrev} className="p-2"><ChevronLeftIcon className="w-5 h-5"/></Button><Button variant="secondary" size="sm" onClick={handleToday}>今日</Button><Button variant="secondary" size="sm" onClick={handleNext} className="p-2"><ChevronRightIcon className="w-5 h-5"/></Button></div>
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{headerTitle}</h2>
                    </div>
                    <div className="flex items-center gap-1 bg-slate-200 dark:bg-slate-700 p-1 rounded-lg">
                        {(['month', 'week', 'day'] as ViewMode[]).map(mode => (<Button key={mode} size="sm" variant={viewMode === mode ? 'primary' : 'secondary'} onClick={() => setViewMode(mode)} className="shadow-none">{{ month: '月', week: '週', day: '日'}[mode]}</Button>))}
                    </div>
                </div>

                {isLoading && <div className="p-8 text-center flex-1">読み込み中...</div>}
                
                {!isLoading && viewMode === 'month' && (
                    <div className="grid grid-cols-7 flex-1 min-h-0 overflow-auto">
                        {['日', '月', '火', '水', '木', '金', '土'].map(d => <div key={d} className="text-center font-semibold text-sm py-2 border-b border-r border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">{d}</div>)}
                        {daysForView.map(day => {
                            const dayEvents = events.filter(e => isSameDay(e.start, day));
                            const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                            return (
                                <div key={day.toISOString()} onClick={() => handleOpenCreateModal(day, undefined, true)} className={`relative pt-8 p-1 border-b border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 ${isCurrentMonth ? '' : 'bg-slate-50 dark:bg-slate-800/50'}`}>
                                    <span className={`absolute top-1 left-2 text-sm ${isSameDay(day, today) ? 'bg-sky-500 text-white rounded-full h-6 w-6 flex items-center justify-center font-bold' : isCurrentMonth ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400'}`}>{day.getDate()}</span>
                                    <div className="space-y-1">{dayEvents.slice(0, 3).map(event => (<button key={event.id} onClick={(e) => { e.stopPropagation(); handleOpenEditModal(event); }} className={`w-full text-left rounded-md px-2 py-0.5 text-xs truncate ${EVENT_COLORS[event.color].bg} ${EVENT_COLORS[event.color].text}`}>{event.title}</button>))}
                                    {dayEvents.length > 3 && (<div className="text-xs text-slate-500 px-2">+ {dayEvents.length - 3}件</div>)}</div>
                                </div>
                            );
                        })}
                    </div>
                )}
                
                {!isLoading && (viewMode === 'week' || viewMode === 'day') && (
                    <TimeGridView days={daysForView} events={events} onEventClick={handleOpenEditModal} onSlotClick={(start, end) => handleOpenCreateModal(start, end, false)} />
                )}
                
                {isModalOpen && modalEventData && (
                    <EventFormModal
                        eventData={modalEventData}
                        isOpen={isModalOpen}
                        onClose={handleCloseModal}
                        onSave={handleSaveEvent}
                        onDelete={handleDeleteEvent}
                        projects={projects}
                        customers={customers}
                    />
                )}
            </Card>
        </div>
    );
};

const TimeGridView = ({ days, events, onEventClick, onSlotClick }: { days: Date[], events: CalendarEvent[], onEventClick: (event: CalendarEvent) => void, onSlotClick: (start: Date, end: Date) => void }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [nowLine, setNowLine] = useState<number | null>(null);

    useEffect(() => {
        const updateNowLine = () => {
            const now = new Date();
            if (days.some(d => isSameDay(d, now))) {
                setNowLine((now.getHours() * 60 + now.getMinutes()) / (24 * 60) * (48 * 24));
            } else { setNowLine(null); }
        };
        updateNowLine();
        const interval = setInterval(updateNowLine, 60000);
        return () => clearInterval(interval);
    }, [days]);

    useEffect(() => {
        if (containerRef.current) containerRef.current.scrollTop = (new Date().getHours() - 1) * 48;
    }, []);

    const allDayEventsByDate = days.map(day => events.filter(e => e.allDay && isSameDay(e.start, day)));
    const timedEvents = events.filter(e => !e.allDay);
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const today = new Date();

    return (<div ref={containerRef} className="flex-1 overflow-auto"><div className="flex flex-col min-w-max"><div className="sticky top-0 bg-white dark:bg-slate-800 z-20"><div className="grid" style={{ gridTemplateColumns: `60px repeat(${days.length}, minmax(100px, 1fr))` }}><div className="row-span-2 border-r border-b border-slate-200 dark:border-slate-700"></div>{days.map(day => (<div key={day.toISOString()} className={`text-center py-2 border-b border-r border-slate-200 dark:border-slate-700 ${isSameDay(day, today) ? 'text-sky-600 dark:text-sky-400' : 'text-slate-600 dark:text-slate-400'}`}><div className="text-xs">{['日', '月', '火', '水', '木', '金', '土'][day.getDay()]}</div><div className={`text-2xl font-semibold ${isSameDay(day, today) ? 'bg-sky-500 text-white rounded-full h-8 w-8 mx-auto flex items-center justify-center' : ''}`}>{day.getDate()}</div></div>))}{/* All-day section */}<div className="text-center text-xs border-r border-b border-slate-200 dark:border-slate-700 p-2 flex items-center justify-center">終日</div>{allDayEventsByDate.map((dayEvents, index) => (<div key={index} className="relative p-1 border-b border-r border-slate-200 dark:border-slate-700 min-h-[30px] space-y-1">{dayEvents.map(event => (<button key={event.id} onClick={() => onEventClick(event)} className={`w-full text-left rounded-md px-2 py-0.5 text-xs truncate ${EVENT_COLORS[event.color].bg} ${EVENT_COLORS[event.color].text}`}>{event.title}</button>))}</div>))}</div></div><div className="relative"><div className="grid" style={{ gridTemplateColumns: `60px repeat(${days.length}, minmax(100px, 1fr))` }}><div style={{ gridRow: '1 / span 24' }}>{hours.map(hour => (hour > 0 && <div key={hour} className="relative h-12 -top-6 text-right pr-2"><span className="text-xs text-slate-500">{hour}:00</span></div>))}</div>{days.map((day, dayIndex) => (<div key={day.toISOString()} className="relative" style={{ gridColumn: dayIndex + 2, gridRow: '1 / span 24' }}>{hours.map(hour => (<div key={hour} className="h-12 border-t border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50" onClick={() => {const start=new Date(day); start.setHours(hour,0,0,0); const end=new Date(day); end.setHours(hour+1,0,0,0); onSlotClick(start, end);}}></div>))}{nowLine !== null && isSameDay(day, today) && (<div className="absolute w-full h-px bg-red-500 z-10" style={{ top: `${nowLine}px` }}><div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-red-500 rounded-full"></div></div>)}{timedEvents.filter(e => isSameDay(e.start, day)).map(event => { const startMinutes = event.start.getHours() * 60 + event.start.getMinutes(); const endMinutes = event.end.getHours() * 60 + event.end.getMinutes(); const top = (startMinutes / 60) * 48; const height = ((endMinutes - startMinutes) / 60) * 48; return (<button key={event.id} onClick={() => onEventClick(event)} className={`absolute w-[calc(100%-4px)] left-0.5 p-2 text-left rounded-lg text-xs z-10 ${EVENT_COLORS[event.color].bg} ${EVENT_COLORS[event.color].text} border-l-4 ${EVENT_COLORS[event.color].border}`} style={{ top: `${top}px`, height: `${height}px` }}><div className="font-semibold">{event.title}</div><div>{formatTime(event.start)} - {formatTime(event.end)}</div></button>); })}</div>))}</div></div></div></div>);
};

// Event Form Modal Component
interface EventFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: Partial<CalendarDbEvent>) => void;
    onDelete: (id: string) => void;
    eventData: Partial<CalendarDbEvent>;
    projects: { id: string, name: string }[];
    customers: { id: string, company_name: string }[];
}

const EventFormModal: React.FC<EventFormModalProps> = ({ isOpen, onClose, onSave, onDelete, eventData, projects, customers }) => {
    const [formState, setFormState] = useState<Partial<CalendarDbEvent>>({});
    
    useEffect(() => {
        setFormState(eventData);
    }, [eventData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        setFormState(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formState);
    };

    const isEditMode = !!formState.id;
    
    const startDateTime = formState.start_time ? formatForDateTimeLocal(new Date(formState.start_time)) : '';
    const endDateTime = formState.end_time ? formatForDateTimeLocal(new Date(formState.end_time)) : '';
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isEditMode ? "予定の編集" : "予定の作成"} footer={
            <div className="flex justify-between w-full">
                {isEditMode && (<Button variant="danger" onClick={() => onDelete(formState.id!)}>削除</Button>)}
                <div className="flex gap-2 ml-auto">
                    <Button variant="secondary" onClick={onClose}>キャンセル</Button>
                    <Button type="submit" form="event-form">保存</Button>
                </div>
            </div>
        }>
            <form id="event-form" onSubmit={handleSubmit} className="space-y-4">
                <div><label htmlFor="title" className="block text-sm font-medium">件名</label><Input type="text" id="title" name="title" value={formState.title || ''} onChange={handleChange} required /></div>
                <div><label htmlFor="description" className="block text-sm font-medium">説明</label><Textarea id="description" name="description" value={formState.description || ''} onChange={handleChange} rows={3} /></div>
                <div className="flex items-center gap-4"><label htmlFor="start_time" className="block text-sm font-medium">開始</label><Input type="datetime-local" id="start_time" name="start_time" value={startDateTime} onChange={handleChange} required className="flex-1"/></div>
                <div className="flex items-center gap-4"><label htmlFor="end_time" className="block text-sm font-medium">終了</label><Input type="datetime-local" id="end_time" name="end_time" value={endDateTime} onChange={handleChange} required className="flex-1"/></div>
                <div className="flex items-center"><input type="checkbox" id="is_all_day" name="is_all_day" checked={formState.is_all_day || false} onChange={handleChange} className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500" /><label htmlFor="is_all_day" className="ml-2 block text-sm">終日</label></div>
                <div><label htmlFor="project_id" className="block text-sm font-medium">関連プロジェクト</label><Select id="project_id" name="project_id" value={formState.project_id || ''} onChange={handleChange}><option value="">なし</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
                <div><label htmlFor="customer_id" className="block text-sm font-medium">関連顧客</label><Select id="customer_id" name="customer_id" value={formState.customer_id || ''} onChange={handleChange}><option value="">なし</option>{customers.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}</Select></div>
            </form>
        </Modal>
    );
};

export default ScheduleView;