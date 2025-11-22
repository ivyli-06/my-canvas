//渲染协调器

import type { IRenderer } from './renderer';
import type { RenderNode, Rectangle, EditorState, Point } from '../types/editor';

export class RenderCoordinator {
  private renderer: IRenderer;
  private state: EditorState;
  private isDragging = false;
  private dragStart: Point = { x: 0, y: 0 };
  private currentEnd: Point = { x: 0, y: 0 }; // 添加当前结束点

  constructor(renderer: IRenderer, initialState: EditorState) {
    this.renderer = renderer;
    this.state = { ...initialState }; // 创建副本避免引用问题
    this.setupEventHandlers();
    this.render(); // 立即渲染
  }
  private getRootElement(): HTMLElement | null {
    return (this.renderer as any).getRootElement ? 
           (this.renderer as any).getRootElement() : null;
  }
  //状态更新方法
  setState(newState: EditorState): void {
    this.state = { ...newState };
    //触发重新渲染 状态更新后立即更新界面显示
    this.render();
  }

  //事件-方法映射表构建
  private setupEventHandlers(): void {
    console.log('构造事件-方法映射表');
    
    // 矩形事件-方法映射表构建
    this.renderer.on('rectangle:mousedown', (data: any) => {
      console.log('Rectangle mousedown:', data);
      this.handleRectangleMouseDown(data);
    });
    
    this.renderer.on('rectangle:click', (data: any) => {
      console.log('Rectangle click:', data);
      this.handleRectangleClick(data);
    });

    // 画布事件-方法映射表构建
    this.renderer.on('canvas:mousedown', (data: any) => {
      console.log('Canvas mousedown:', data);
      this.handleCanvasMouseDown(data);
    });
    
    this.renderer.on('canvas:mousemove', (data: any) => {
      this.handleCanvasMouseMove(data);
    });
    
    this.renderer.on('canvas:mouseup', (data: any) => {
      console.log('Canvas mouseup:', data);
      this.handleCanvasMouseUp(data);
    });
    
    this.renderer.on('canvas:selectionend', (data: any) => {
      console.log('Canvas selection end:', data);
      this.handleCanvasSelectionEnd(data);
    });

    // 工具栏事件
    this.renderer.on('toolbar:toolchange', (data: any) => {
      console.log('Toolbar tool change:', data);
      this.handleToolChange(data);
    });
    
    this.renderer.on('toolbar:action', (data: any) => {
      console.log('Toolbar action:', data);
      this.handleToolbarAction(data);
    });

    // 键盘事件
    this.renderer.on('keyboard:delete', (data: any) => {
      console.log('Keyboard delete');
      this.handleDelete();
    });
    
    this.renderer.on('keyboard:escape', (data: any) => {
      console.log('Keyboard escape');
      this.handleEscape();
    });
    
    this.renderer.on('keyboard:selectall', (data: any) => {
      console.log('Keyboard select all');
      this.handleSelectAll();
    });
  }
  //核心的渲染方法 editorState定义见'../types/editor'
  //将 this.state 转换为 RenderNode[]，然后交给渲染器显示
  /*
    渲染流程：
    应用状态 (this.state)
       ↓
    转换为 RenderNode[] (虚拟DOM)
       ↓
    this.renderer.render(nodes) → 实际DOM更新
  */
  private render(): void {
    console.log('按state状态渲染:', this.state);

    //创建虚拟DOM节点
    const nodes: RenderNode[] = [];

    // 添加工具栏渲染节点
    nodes.push({
      type: 'toolbar',
      id: 'toolbar',
      props: { currentTool: this.state.currentTool }
    });

    // 添加矩形
    this.state.rectangles.forEach(rect => {
      nodes.push({
        type: 'rectangle',
        id: rect.id,
        props: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          color: rect.color,
          isSelected: rect.isSelected,
          zIndex: rect.zIndex
        }
      });
    });

    // 如果有选择框，添加到渲染DOM树（临时元素）
    if (this.state.isDrawing) {
      const x = Math.min(this.dragStart.x, this.currentEnd.x);
      const y = Math.min(this.dragStart.y, this.currentEnd.y);
      const width = Math.abs(this.currentEnd.x - this.dragStart.x);
      const height = Math.abs(this.currentEnd.y - this.dragStart.y);
      
      //添加选择框渲染节点
      nodes.push({
        type: 'selection-box',
        id: 'selection-box',
        props: { x, y, width, height }
      });
    }

    console.log('渲染节点:', nodes);
    //把虚拟DOM节点传给render()渲染成实际DOM节点
    this.renderer.render(nodes);
  }

  //业务逻辑部分 事件所对应的方法的实现
  //RectangleMouseDown：拖拽
  private handleRectangleMouseDown(data: any): void {
    if (!data.id) {
      console.warn('Rectangle mousedown event has no id');
      return;
    }

    // 标记开始拖拽操作
    this.isDragging = true;
    //记录拖拽起始点的坐标（画布相对坐标）
    this.dragStart = { x: data.x || 0, y: data.y || 0 };
    
    /*如果矩形未被选中：调用 selectRectangle 方法选中它
    如果矩形已被选中：保持当前选择状态，直接开始拖拽 */
    if (!this.state.selectedIds.has(data.id)) {
        // data.shiftKey 表示是否按下了Shift键 按下了则多选
        this.selectRectangle(data.id, data.shiftKey || false);
    }
  }

  private handleRectangleClick(data: any): void {
    if (!data.id) {
      console.warn('Rectangle click event has no id');
      return;
    }

    if (this.state.currentTool === 'select') {
      this.selectRectangle(data.id, data.shiftKey || false);
    }
  }

  private handleCanvasMouseDown(data: any): void {
    console.log('Canvas mouse down with tool:', this.state.currentTool);
    
    if (this.state.currentTool === 'rectangle') {
      this.isDragging = true;
      this.dragStart = { x: data.x || 0, y: data.y || 0 };
      this.currentEnd = { x: data.x || 0, y: data.y || 0 };
      this.state.isDrawing = true;
      this.render(); // 立即渲染选择框
    } else if (this.state.currentTool === 'select') {
      this.isDragging = true;
      this.dragStart = { x: data.x || 0, y: data.y || 0 };
      this.currentEnd = { x: data.x || 0, y: data.y || 0 };
      this.state.isDrawing = true;
      this.clearSelection();
      this.render(); // 立即渲染选择框
    }
  }

  private handleCanvasMouseMove(data: any): void {
    if (this.isDragging && this.state.isDrawing) {
      this.currentEnd = { x: data.x || 0, y: data.y || 0 };
      this.render(); // 实时更新选择框
    }
  }

  private handleCanvasMouseUp(data: any): void {
    console.log('Canvas mouse up');
    
    //点击的是“创建矩形”
    // 创建一个表示矩形的数据对象（不直接创建dom元素）
    if (this.isDragging && this.state.currentTool === 'rectangle') {
      const endX = data.x || 0;
      const endY = data.y || 0;
      const width = Math.abs(endX - this.dragStart.x);
      const height = Math.abs(endY - this.dragStart.y);
      
      if (width > 5 && height > 5) {
        const newRect: Rectangle = {
          id: `rect-${Date.now()}`,
          x: Math.min(this.dragStart.x, endX),
          y: Math.min(this.dragStart.y, endY),
          width,
          height,
          color: this.getRandomColor(),
          isSelected: true,
          zIndex: this.state.rectangles.length + 1
        };
        
        this.state.rectangles.push(newRect);
        this.selectRectangle(newRect.id, false);
      }
    }
    
    this.isDragging = false;
    this.state.isDrawing = false;
    this.render();
  }

  private handleCanvasSelectionEnd(data: any): void {
    if (this.state.currentTool === 'select') {
      const selectionRect = {
        x: Math.min(data.start.x, data.end.x),
        y: Math.min(data.start.y, data.end.y),
        width: Math.abs(data.end.x - data.start.x),
        height: Math.abs(data.end.y - data.start.y)
      };

      console.log('选中的矩形:', selectionRect);

      // 选择与选择框相交的矩形
      this.state.rectangles.forEach(rect => {
        if (this.checkIntersection(selectionRect, rect)) {
          console.log('选中的矩形:', rect.id);
          this.selectRectangle(rect.id, true);
        }
      });
    }

    this.state.isDrawing = false;
    this.render();
  }

  private handleToolChange(data: any): void {
    if (!data.tool) {
      console.warn('Tool change event has no tool specified');
      return;
    }
    
    console.log('切换工具为:', data.tool);
    this.state.currentTool = data.tool;
    this.render();
  }

  private handleToolbarAction(data: any): void {
    if (!data.action) {
      console.warn('Toolbar action event has no action specified');
      return;
    }
    
    console.log('选中工具:', data.action);
    
    switch (data.action) {
      case 'rectangle':
        this.handleCreate();
        break;
      case 'delete':
        this.handleDelete();
        break;
      case 'clear':
        // 注意：这里也应该使用 setState 而不是直接修改
        this.setState({
            ...this.state,
            rectangles: [],
            selectedIds: new Set()
        });
        break;
    }
    this.render();
  }
  private handleCreate(): void {
    const rootElement=this.getRootElement();
    if(!rootElement) return;
    // 获取画布尺寸
    const canvasRect = rootElement.getBoundingClientRect();
    const canvasWidth = canvasRect.width;
    const canvasHeight = canvasRect.height;
    
    // 矩形尺寸
    const rectWidth = 100;
    const rectHeight = 80;
    
    // 计算随机位置，确保矩形完全在画布内
    const maxX = canvasWidth - rectWidth - 10; // 减去10px边距
    const maxY = canvasHeight - rectHeight - 10;
    
    const randomX = Math.max(10, Math.floor(Math.random() * maxX));
    const randomY = Math.max(10, Math.floor(Math.random() * maxY));
    // 创建新的矩形数据对象
    const newRect: Rectangle = {
        id: `rect-${Date.now()}`,  // 生成唯一ID
        x: randomX,                     // 默认X坐标
        y: randomY,                     // 默认Y坐标
        width: 100,                // 默认宽度
        height: 80,                // 默认高度
        color: this.getRandomColor(), // 随机颜色
        isSelected: true,          // 创建后自动选中
        zIndex: this.getNextZIndex() // 确保新矩形在最上层
    };

    // 更新状态 - 使用不可变更新
    const newState: EditorState = {
        ...this.state,
        rectangles: [...this.state.rectangles, newRect],
        selectedIds: new Set([newRect.id])  // 选中新创建的矩形
    };

    // 应用新状态并触发重新渲染
    this.setState(newState);
}

  private handleDelete(): void {
    console.log('Deleting selected rectangles');
    this.state.rectangles = this.state.rectangles.filter(
      rect => !this.state.selectedIds.has(rect.id)
    );
    this.clearSelection();
  }

  private handleEscape(): void {
    console.log('清除选中');
    this.clearSelection();
  }

  // 获取下一个zIndex值
private getNextZIndex(): number {
    if (this.state.rectangles.length === 0) return 1;
    return Math.max(...this.state.rectangles.map(rect => rect.zIndex)) + 1;
}

  private handleSelectAll(): void {
    console.log('选中全部矩形');
    this.state.rectangles.forEach(rect => {
      this.state.selectedIds.add(rect.id);
      rect.isSelected = true;
    });
  }

  private selectRectangle(id: string, isMultiSelect: boolean): void {
    if (!id) {
      console.warn('selectRectangle called with invalid id');
      return;
    }

    if (!isMultiSelect) {
      this.clearSelection();
    }

    this.state.selectedIds.add(id);
    
    const rect = this.state.rectangles.find(r => r.id === id);
    if (rect) {
      rect.isSelected = true;
    }
    
    console.log('选中的矩形:', Array.from(this.state.selectedIds));
  }

  private clearSelection(): void {
    this.state.selectedIds.clear();
    this.state.rectangles.forEach(rect => {
      rect.isSelected = false;
    });
  }

  private checkIntersection(rect1: any, rect2: Rectangle): boolean {
    return !(
      rect1.x > rect2.x + rect2.width ||
      rect1.x + rect1.width < rect2.x ||
      rect1.y > rect2.y + rect2.height ||
      rect1.y + rect1.height < rect2.y
    );
  }

  private getRandomColor(): string {
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3'];
    //这个报错别管 不会是undefined
    return colors[Math.floor(Math.random() * colors.length)];
  }
}