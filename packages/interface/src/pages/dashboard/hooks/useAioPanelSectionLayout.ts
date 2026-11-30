import { useEffect, useState, type CSSProperties } from 'react';

import type { AioSectionDragHandleProps } from '../../AioSection';
import {
  AIO_PANEL_SECTION_ORDER_STORAGE_KEY,
  AIO_PC_SPECS_HIDDEN_STORAGE_KEY,
  moveAioPanelSection,
  normalizeAioPanelSectionOrder,
  parseAioPcSpecsHidden,
  reorderAioPanelSections,
  type AioPanelSection,
} from '../lib/aio-panel-layout';

export function useAioPanelSectionLayout() {
  const [order, setOrder] = useState<AioPanelSection[]>(() => {
    if (typeof window === 'undefined') return normalizeAioPanelSectionOrder(null);
    try {
      const saved = window.localStorage.getItem(AIO_PANEL_SECTION_ORDER_STORAGE_KEY);
      return normalizeAioPanelSectionOrder(saved === null ? null : JSON.parse(saved));
    } catch {
      return normalizeAioPanelSectionOrder(null);
    }
  });

  const [pcSpecsHidden, setPcSpecsHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return parseAioPcSpecsHidden(window.localStorage.getItem(AIO_PC_SPECS_HIDDEN_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const [draggedSection, setDraggedSection] = useState<AioPanelSection | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(AIO_PANEL_SECTION_ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch {
      // Preferences are best-effort and must never block the dashboard.
    }
  }, [order]);

  const getSectionStyle = (section: AioPanelSection): CSSProperties => ({
    order: order.indexOf(section),
  });

  const getSectionDragHandle = (section: AioPanelSection): AioSectionDragHandleProps => ({
    label: `Reorder ${section} section`,
    onDragStart: (event) => {
      setDraggedSection(section);
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', section);
    },
    onDragEnd: () => setDraggedSection(null),
    onSectionDragOver: (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    },
    onSectionDrop: (event) => {
      event.preventDefault();
      const sourceValue = draggedSection ?? event.dataTransfer.getData('text/plain');
      const sections: readonly AioPanelSection[] = ['pipeline', 'languages', 'models', 'issues'];
      if (sections.includes(sourceValue as AioPanelSection)) {
        setOrder((current) => reorderAioPanelSections(
          current, sourceValue as AioPanelSection, section,
        ));
      }
      setDraggedSection(null);
    },
    onMoveBy: (delta) => setOrder((current) => moveAioPanelSection(current, section, delta)),
  });

  const togglePcSpecs = (): void => {
    const nextHidden = !pcSpecsHidden;
    setPcSpecsHidden(nextHidden);
    try {
      window.localStorage.setItem(AIO_PC_SPECS_HIDDEN_STORAGE_KEY, String(nextHidden));
    } catch {
      // Preserve the in-memory setting even when storage is unavailable.
    }
  };

  return { getSectionStyle, getSectionDragHandle, pcSpecsHidden, togglePcSpecs };
}
