import { useState, useCallback } from 'react';

interface RefreshState {
  [key: string]: boolean;
}

export const useDashboardRefresh = () => {
  const [refreshing, setRefreshing] = useState<RefreshState>({});

  const setWidgetRefreshing = useCallback((widgetId: string, isRefreshing: boolean) => {
    setRefreshing(prev => ({
      ...prev,
      [widgetId]: isRefreshing
    }));
  }, []);

  const refreshWidget = useCallback(async (widgetId: string, refreshFn: () => Promise<void> | void) => {
    if (refreshing[widgetId]) return;
    
    setWidgetRefreshing(widgetId, true);
    try {
      await refreshFn();
    } catch (error) {
      console.error(`Error refreshing widget ${widgetId}:`, error);
    } finally {
      setWidgetRefreshing(widgetId, false);
    }
  }, [refreshing, setWidgetRefreshing]);

  const refreshAll = useCallback(async (widgets: Array<{ id: string; refreshFn: () => Promise<void> | void }>) => {
    const promises = widgets.map(widget => 
      refreshWidget(widget.id, widget.refreshFn)
    );
    await Promise.all(promises);
  }, [refreshWidget]);

  const isRefreshing = useCallback((widgetId: string) => {
    return refreshing[widgetId] || false;
  }, [refreshing]);

  return {
    refreshWidget,
    refreshAll,
    isRefreshing,
    setWidgetRefreshing
  };
};
