import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { DropCategory, DropItem, ExpirationPreset, FilterCategory, ShelfStats, SortOption } from '../types';
import { calculateExpiresAt, detectCategory } from '../utils/detector';
import { loadItems, loadStats, saveItems, saveStats } from '../utils/storage';
import { runAutoCleanup } from '../utils/cleanup';
import { useToast } from '../components/Toast';

export function useQuickDrop() {
  const { showToast } = useToast();
  const [items, setItems] = useState<DropItem[]>([]);
  const [stats, setStats] = useState<ShelfStats>({
    totalCreated: 0,
    totalAutoCleaned: 0,
    lastCleanedAt: null,
  });
  const [now, setNow] = useState<number>(Date.now());
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOption, setSortOption] = useState<SortOption>('expiring_soon');

  // Ref to hold recently deleted item for Undo capability
  const lastDeletedRef = useRef<DropItem | null>(null);

  // Load items & run auto-cleanup on initial mount
  useEffect(() => {
    const initialItems = loadItems();
    const initialStats = loadStats();
    setStats(initialStats);

    // Initial Auto-Cleanup Engine Run
    const cleanup = runAutoCleanup(initialItems);
    if (cleanup.removedCount > 0) {
      setItems(cleanup.remainingItems);
      setStats(loadStats());
      showToast(
        `Cleaned up ${cleanup.removedCount} expired drop${cleanup.removedCount > 1 ? 's' : ''}`,
        'info'
      );
    } else {
      setItems(initialItems);
    }
  }, [showToast]);

  // Periodic clock ticker (every 10s) to keep time remaining badges fresh
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setNow(Date.now());
    }, 10000);
    return () => clearInterval(clockTimer);
  }, []);

  // Periodic Auto-Cleanup Engine (runs every 60 seconds as required by prompt)
  useEffect(() => {
    const cleanupTimer = setInterval(() => {
      setItems((prevItems) => {
        const cleanup = runAutoCleanup(prevItems);
        if (cleanup.removedCount > 0) {
          setStats(loadStats());
          showToast(
            `Cleaned up ${cleanup.removedCount} expired drop${cleanup.removedCount > 1 ? 's' : ''}`,
            'info'
          );
          return cleanup.remainingItems;
        }
        return prevItems;
      });
    }, 60000);

    return () => clearInterval(cleanupTimer);
  }, [showToast]);

  // Also run auto-cleanup when tab becomes visible again
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
        setItems((prev) => {
          const cleanup = runAutoCleanup(prev);
          if (cleanup.removedCount > 0) {
            setStats(loadStats());
            showToast(
