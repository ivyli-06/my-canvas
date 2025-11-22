//状态管理
// stores/editor-store.ts
import { reactive } from 'vue';
import type{ EditorState, Rectangle } from '../types/editor';

export const useEditorStore = () => {
  const state: EditorState = reactive({
    rectangles: [],
    selectedIds: new Set(),
    isDrawing: false,
    currentTool: 'select'
  });

  const addRectangle = (rect: Omit<Rectangle, 'id' | 'isSelected' | 'zIndex'>) => {
    const newRect: Rectangle = {
      ...rect,
      id: `rect-${Date.now()}`,
      isSelected: true,
      zIndex: state.rectangles.length + 1
    };
    
    state.rectangles.push(newRect);
    clearSelection();
    selectRectangle(newRect.id);
  };

  const selectRectangle = (id: string, multiSelect = false) => {
    if (!multiSelect) {
      clearSelection();
    }
    
    state.selectedIds.add(id);
    const rect = state.rectangles.find(r => r.id === id);
    if (rect) {
      rect.isSelected = true;
    }
  };

  const clearSelection = () => {
    state.selectedIds.clear();
    state.rectangles.forEach(rect => {
      rect.isSelected = false;
    });
  };

  const deleteSelected = () => {
    state.rectangles = state.rectangles.filter(
      rect => !state.selectedIds.has(rect.id)
    );
    clearSelection();
  };

  return {
    state,
    addRectangle,
    selectRectangle,
    clearSelection,
    deleteSelected
  };
};