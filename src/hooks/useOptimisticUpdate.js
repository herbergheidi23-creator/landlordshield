import { useState, useCallback } from 'react';

/**
 * Hook for optimistic UI updates
 * Updates UI immediately before server confirmation, then reverts on error
 */
export function useOptimisticUpdate(mutateFn, queryClient, queryKey) {
  const [isPending, setIsPending] = useState(false);

  const optimisticUpdate = useCallback(async (newData, rollbackData) => {
    setIsPending(true);
    
    // Store current data for rollback
    const previousData = queryClient.getQueryData(queryKey);
    
    // Optimistically update cache
    queryClient.setQueryData(queryKey, (old) => {
      if (Array.isArray(old)) {
        return [...old, newData];
      }
      return { ...old, ...newData };
    });

    try {
      // Call server
      const result = await mutateFn(newData);
      setIsPending(false);
      return result;
    } catch (error) {
      // Rollback on error
      queryClient.setQueryData(queryKey, previousData);
      setIsPending(false);
      throw error;
    }
  }, [mutateFn, queryClient, queryKey]);

  return { optimisticUpdate, isPending };
}

/**
 * Hook for optimistic delete
 */
export function useOptimisticDelete(mutateFn, queryClient, queryKey, itemId) {
  const [isDeleting, setIsDeleting] = useState(false);

  const optimisticDelete = useCallback(async () => {
    setIsDeleting(true);
    const previousData = queryClient.getQueryData(queryKey);
    
    // Optimistically remove from cache
    queryClient.setQueryData(queryKey, (old) => {
      if (Array.isArray(old)) {
        return old.filter(item => item.id !== itemId);
      }
      return old;
    });

    try {
      await mutateFn(itemId);
      setIsDeleting(false);
    } catch (error) {
      // Rollback
      queryClient.setQueryData(queryKey, previousData);
      setIsDeleting(false);
      throw error;
    }
  }, [mutateFn, queryClient, queryKey, itemId]);

  return { optimisticDelete, isDeleting };
}