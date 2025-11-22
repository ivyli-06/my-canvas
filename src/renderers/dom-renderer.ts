// DOM渲染器
import { BaseRenderer } from '../core/renderer';
import type { RenderNode, Point } from '../types/editor';

//抽象类的子类 具体实现
export class DomRenderer extends BaseRenderer {
  private rootElement: HTMLElement | null = null; //画布容器 作为渲染的根节点
  private elementMap: Map<string, HTMLElement> = new Map(); //DOM元素映射表 也就是之前说过的通过id键映射渲染节点 注意和事件-方法映射表区别
  private isSelecting = false;
  //框选操作的开始点和结束点
  private selectionStart: Point = { x: 0, y: 0 };
  private selectionEnd: Point = { x: 0, y: 0 };

  initialize(container: HTMLElement): void {
    super.initialize(container);
    this.rootElement = container;
    this.setupEventSystem();
  }

  //渲染操作的具体实现 传入渲染节点数组RenderNode[] 包含所有要渲染的节点
  render(nodes: RenderNode[]): void {
    //this.rootElement-画布容器
    if (!this.rootElement) return;

    //清空已有渲染 全量渲染 若有需要 后期可差异化更新
    this.clear();
    
    //进入渲染循环 将虚拟节点转换为实际 DOM 元素
    nodes.forEach(node => {
      // node - 当前正在处理的节点对象

      //创建DOM元素 调用createElement方法（本文件第61行）将虚拟节点转换为真实 DOM
      const element = this.createElement(node);

      //检查createElement 是否成功返回了 DOM 元素。如果返回 null（比如未知节点类型），则跳过这个节点
      if (element) {
        // 使用可选链操作符安全地调用 appendChild，如果 rootElement（画布容器，也即DOM树） 为 null 就不执行
        //.appendChild(element) - 是 DOM API 中的一个方法，将创建的元素添加到画布容器中（即将元素插入到 DOM 树中）。
        /* 
        在DOM树中的关系如下：
        this.rootElement (画布容器)
          ├── 其他已存在的子元素
          └── element (新添加的元素) 
        */
        this.rootElement?.appendChild(element);

        //在映射表中保存元素引用，便于后续查找和操作。
        this.elementMap.set(node.id, element);
      }
    });
  }

  update(nodes: RenderNode[]): void {
    if (!this.rootElement) return;

    // 调用上面那个render（）
    this.render(nodes);
  }

  clear(): void {
    //若画布容器不为空 把里面的html元素都清空
    if (this.rootElement) {
      this.rootElement.innerHTML = '';
    }
    //清空元素映射表
    this.elementMap.clear();
  }

  //获取画布容器元素
  getRootElement(): HTMLElement | null {
    return this.rootElement;
  }

  //将虚拟节点转换为真实DOM节点 返回html元素或null
  private createElement(node: RenderNode): HTMLElement | null {
    switch (node.type) {
      case 'rectangle':
        return this.createRectangleElement(node); // 创建矩形 div
      case 'selection-box':
        return this.createSelectionBoxElement(node); // 创建选择框 div 
      case 'toolbar':
        return this.createToolbarElement(node); // 创建工具栏 div
      default:
        console.warn(`未知的节点类型: ${node.type}`);
        return null;
    }
  }

  // 创建一个表示矩形的 div 视图元素并配置样式和事件 | 数据-》视图
  private createRectangleElement(node: RenderNode): HTMLElement {
    //创建一个新的 <div> HTML 元素
    const element = document.createElement('div');
    //解构赋值从 node.props 中提取矩形的基本属性
    const { x, y, width, height, color, isSelected } = node.props;

    //设置元素样式
    Object.assign(element.style, {
      position: 'absolute',
      left: `${x}px`,
      top: `${y}px`,
      width: `${width}px`,
      height: `${height}px`,
      backgroundColor: color,
      border: isSelected ? '2px solid blue' : '1px solid #333',
      cursor: 'move',
      userSelect: 'none',
      zIndex: node.props.zIndex || 1
    });
    //设置元素标识
    //在元素的 data-id 属性中存储矩形ID
    element.dataset.id = node.id;
    //添加 CSS 类名，便于样式控制和选择
    element.classList.add('rectangle');

    // 添加交互事件监听 使其可以响应用户交互
    this.setupRectangleEvents(element, node);

    return element;
  }
  //创建选择框
  private createSelectionBoxElement(node: RenderNode): HTMLElement {
    const element = document.createElement('div');
    const { x, y, width, height } = node.props;

    Object.assign(element.style, {
      position: 'absolute',
      left: `${x}px`,
      top: `${y}px`,
      width: `${width}px`,
      height: `${height}px`,
      backgroundColor: 'rgba(0, 122, 204, 0.2)',
      border: '1px dashed #007acc',
      pointerEvents: 'none',
      zIndex: 1000  //图形\文本元素的顶层
    });

    return element;
  }
  //创建工具栏元素 
  private createToolbarElement(node: RenderNode): HTMLElement {
    const element = document.createElement('div');
    element.classList.add('toolbar');
    Object.assign(element.style, {
      position: 'absolute',
      top: '10px',
      left: '10px',
      background: 'white',
      padding: '10px',
      border: '1px solid #ccc',
      borderRadius: '4px',
      zIndex: 1001  //比多选框更高一层
    });

    element.innerHTML = `
      <div style="display: flex; gap: 10px;">
        <button data-action="rectangle">创建矩形</button>
        <button data-action="delete">删除选中矩形</button>
        <button data-action="clear">清空</button>
      </div>
    `;

    this.setupToolbarEvents(element);

    return element;
  }

  //设置矩形事件监听器
  private setupRectangleEvents(element: HTMLElement, node: RenderNode): void {
    //element: 要绑定事件的HTML元素
    //node: 渲染节点对象，包含节点的相关信息

    //注册mousedown事件的事件监听
    element.addEventListener('mousedown', (e) => {
      //阻止事件冒泡，避免父元素接收到相同事件
      e.stopPropagation();
      //发送自定义事件 去执行我们的事件-方法映射表中的业务逻辑方法
      this.emit('rectangle:mousedown', {
        id: node.id,
        x: e.clientX,
        y: e.clientY,
        shiftKey: e.shiftKey
      });
    });
        /*e.stopPropagation(): 阻止事件冒泡，避免父元素接收到相同事件
          发射自定义事件 rectangle:mousedown，携带以下数据：
            id: 节点的唯一标识符
            x, y: 鼠标点击位置的客户端坐标
            shiftKey: 是否按下了Shift键
        */

    //注册click事件的事件监听 和mousedown同理
    element.addEventListener('click', (e) => {
      e.stopPropagation();
      this.emit('rectangle:click', {
        id: node.id,
        shiftKey: e.shiftKey
      });
    });
  }
  //设置工具栏事件监听器
  private setupToolbarEvents(element: HTMLElement): void {
    //注册click事件的事件监听
    element.addEventListener('click', (e) => {
      e.stopPropagation(); // 阻止事件冒泡到画布
      //通过检查e.target来确定实际点击的是哪个子元素
      const target = e.target as HTMLElement;
      //若点击的是工具（选择  移动）
      if (target.dataset.tool) {
        this.emit('toolbar:toolchange', { tool: target.dataset.tool });
      } //若点击的是行为（创建矩形、删除选中、清空）
      else if (target.dataset.action) {
        this.emit('toolbar:action', { action: target.dataset.action });
      }
    });
  }
  //设置画布事件监听器
  protected setupEventSystem(): void {
    if (!this.rootElement) return;

    // 确保画布可以接收事件
    this.rootElement.style.pointerEvents = 'auto';
    
    // 注册画布事件监听
    //mousedown
    this.rootElement.addEventListener('mousedown', (e) => {
      // 检查点击是否来自工具栏
      const toolbarElement = (e.target as HTMLElement).closest('.toolbar');
      if (toolbarElement) {
        return; // 如果是工具栏区域，不处理画布事件
      }
      //事件处理逻辑
      console.log('监听到画布上的mousedown', e.target, this.rootElement);
      
      // 只有当点击在画布本身上时才触发画布事件
      if (e.target === this.rootElement&&this.rootElement) {
        //设置选择状态标志，表示开始进行框选操作
        this.isSelecting = true;

        //坐标计算
        //getBoundingClientRect(): 获取画布相对于视口的位置和尺寸
        //将页面视口坐标转换为画布内的相对坐标 初始化选择区域的起点和终点为同一个点
        const rect = this.rootElement.getBoundingClientRect();
        this.selectionStart = { 
          x: e.clientX - rect.left, 
          y: e.clientY - rect.top 
        };
        this.selectionEnd = { 
          x: e.clientX - rect.left, 
          y: e.clientY - rect.top 
        };
        
        //发射自定义事件 canvas:mousedown，传递转换后的画布内坐标
        this.emit('canvas:mousedown', {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
        
        e.preventDefault(); //阻止浏览器对鼠标按下事件的默认处理
      }
    });

    //mousemove
    this.rootElement.addEventListener('mousemove', (e) => {
      // 检查点击是否来自工具栏
      const toolbarElement = (e.target as HTMLElement).closest('.toolbar');
      if (toolbarElement) {
        return; // 如果是工具栏区域，不处理画布事件
      }
      //选择框更新逻辑
      if (this.isSelecting && this.rootElement) {
        //实时更新选择框的终点坐标
        const rect = this.rootElement.getBoundingClientRect();
        this.selectionEnd = { 
          x: e.clientX - rect.left, 
          y: e.clientY - rect.top 
        };
        //发射 canvas:selectionupdate 事件，传递选择框的起点和终点，实时绘制选择框，显示框选范围
        this.emit('canvas:selectionupdate', {
          start: this.selectionStart,
          end: this.selectionEnd
        });
      }

      // 常规鼠标移动（无论是否在选择状态，都会发射鼠标移动事件）
      if (this.rootElement) {
        const rect = this.rootElement.getBoundingClientRect();
        this.emit('canvas:mousemove', {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
      }
    });

    //mouseup
    document.addEventListener('mouseup', (e) => {
      // 检查点击是否来自工具栏
      const toolbarElement = (e.target as HTMLElement).closest('.toolbar');
      if (toolbarElement) {
        return; // 如果是工具栏区域，不处理画布事件
      }
      //选择结束的mouseup
      if (this.isSelecting) {
        this.isSelecting = false;
        //canvas:selectionend 事件，传递最终的选择范围用途：确定最终选择的对象，执行选择操作
        this.emit('canvas:selectionend', {
          start: this.selectionStart,
          end: this.selectionEnd
        });
      }
      //常规鼠标释放
      if (this.rootElement) {
        const rect = this.rootElement.getBoundingClientRect();
        this.emit('canvas:mouseup', {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        });
      }
    });

    //注册键盘事件监听
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        //删除选中的元素
        this.emit('keyboard:delete', {});
      } else if (e.key === 'Escape') {
        //取消当前操作、清除选择等
        this.emit('keyboard:escape', {});
      } else if (e.ctrlKey && e.key === 'a') {
        e.preventDefault();
        //选择画布中的所有元素
        this.emit('keyboard:selectall', {});
      }
    });
  }
}