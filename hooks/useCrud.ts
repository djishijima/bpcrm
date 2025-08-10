import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase.ts';
import { type Database } from '../lib/supabase.ts';
import { useFeedback } from '../lib/feedback.ts';

type TableName = keyof Database['public']['Tables'];
type Row<T extends TableName> = Database['public']['Tables'][T]['Row'];
type Insert<T extends TableName> = Database['public']['Tables'][T]['Insert'];
type Update<T extends TableName> = Database['public']['Tables'][T]['Update'];

type SortOptions<T extends TableName> = {
  column: keyof Row<T>;
  ascending: boolean;
};

export function useCrud<T extends TableName>(
  tableName: T,
  idField: keyof Row<T>,
  searchPredicate: (item: Row<T>, term: string) => boolean,
  initialSortOptions?: SortOptions<T>,
  selectQuery = '*'
) {
  const [items, setItems] = useState<Row<T>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'delete' | 'detail' | null>(null);
  const [currentItem, setCurrentItem] = useState<Row<T> | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<SortOptions<T>>(initialSortOptions || { column: 'created_at' as keyof Row<T>, ascending: false });
  const [isMutating, setIsMutating] = useState(false);
  const { feedback, showFeedback } = useFeedback();

  const fetchItems = useCallback(async () => {
    // setIsLoading(true); // Avoid flickering on realtime updates
    const { data, error } = await (supabase
      .from(tableName) as any)
      .select(selectQuery)
      .order(sortConfig.column as string, { ascending: sortConfig.ascending });
    
    if (error) {
        setError(`データの取得に失敗しました: ${error.message}`);
        setItems([]);
    } else {
        if (data && data.length > 0 && typeof data[0] === 'object' && data[0] && 'message' in data[0] && 'code' in data[0]) {
             const firstError = data[0] as { message: string };
             setError(`クエリの実行に失敗しました: ${firstError.message}`);
             setItems([]);
        } else {
            setItems((data as unknown as Row<T>[]) || []);
            setError(null);
        }
    }
    setIsLoading(false);
  }, [tableName, sortConfig, selectQuery]);

  useEffect(() => {
    fetchItems();

    const channel = supabase
      .channel(`db-changes-on-${tableName}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tableName },
        (_payload) => {
          fetchItems();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchItems, tableName]);

  const openModal = (mode: 'create' | 'edit' | 'delete' | 'detail', item: Row<T> | null = null) => {
    setModalMode(mode);
    setCurrentItem(item);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalMode(null);
    setCurrentItem(null);
  };

  const createItem = async (itemData: any): Promise<any | null> => {
    setIsMutating(true);
    try {
      const { data, error } = await (supabase
        .from(tableName) as any)
        .insert([itemData] as any)
        .select()
        .single();
      
      if (error) throw error;
      
      showFeedback('正常に作成されました。', 'success');
      closeModal();
      return data;
    } catch (error: any) {
        showFeedback(`作成に失敗しました: ${error.message}`, 'error');
        return null;
    } finally {
        setIsMutating(false);
    }
  };

  const updateItem = async (itemData: any) => {
    if (!currentItem) return;
    setIsMutating(true);
    try {
      const { error } = await (supabase
        .from(tableName) as any)
        .update(itemData as any)
        .eq(idField as string, (currentItem as any)[idField]);
        
      if (error) throw error;
      
      showFeedback('正常に更新されました。', 'success');
      closeModal();
    } catch (error: any) {
      showFeedback(`更新に失敗しました: ${error.message}`, 'error');
    } finally {
      setIsMutating(false);
    }
  };

  const deleteItem = async (item?: Row<T>) => {
    const itemToDelete = item || currentItem;
    if (itemToDelete) {
      setIsMutating(true);
      try {
        const { error } = await (supabase
          .from(tableName) as any)
          .delete()
          .eq(idField as string, (itemToDelete as any)[idField]);

        if (error) throw error;

        showFeedback('正常に削除されました。', 'success');
        if (!item) {
          closeModal();
        }
      } catch (error: any) {
        showFeedback(`削除に失敗しました: ${error.message}`, 'error');
      } finally {
        setIsMutating(false);
      }
    }
  };

  const filteredItems = useMemo(() => 
    items.filter(item => searchPredicate(item, searchTerm))
  , [items, searchTerm, searchPredicate]);

  const requestSort = (key: keyof Row<T>) => {
    let newAscending = true;
    if (sortConfig.column === key && sortConfig.ascending) {
      newAscending = false;
    }
    setSortConfig({ column: key, ascending: newAscending });
  };

  return {
    items: filteredItems,
    isLoading,
    isMutating,
    error,
    isModalOpen,
    modalMode,
    currentItem,
    searchTerm,
    setSearchTerm,
    openModal,
    closeModal,
    createItem,
    updateItem,
    deleteItem,
    requestSort: (key: string) => requestSort(key as keyof Row<T>),
    sortConfig,
    fetchItems,
    feedback,
  };
}