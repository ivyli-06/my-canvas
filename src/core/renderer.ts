//抽象渲染器接口
import type { RenderNode } from '../types/editor'; 

//定义抽象的渲染器接口
export interface IRenderer {
  //初始化渲染器
  initialize(container: HTMLElement): void;

  //渲染节点树 
  render(nodes: RenderNode[]): void;

  //更新节点树
  update(nodes: RenderNode[]): void;

  //清空所有渲染内容
  clear(): void;

  //以下这两个on和off为工具方法 使开发便利 具体原理在下一段代码块中详细说明
  //事件监听注册（链接事件-处理函数）
  on(event: string, handler: (data: any) => void): void;

  //移除事件监听（与on相对，解链接）
  off(event: string, handler: (data: any) => void): void;

  //获取渲染的根元素
  getRootElement(): HTMLElement | null;
}

//抽象基类 需要子类继承才能实例化
export abstract class BaseRenderer implements IRenderer {
  //属性定义
  protected container: HTMLElement | null = null;   //画布容器
  protected eventHandlers: Map<string, Function[]> = new Map(); //事件处理器的映射表

  //初始化
  initialize(container: HTMLElement): void {
    this.container = container;
    this.setupEventSystem();
  }

  //抽象方法 只有声明没有实现 子类必须实现
  abstract render(nodes: RenderNode[]): void; 
  abstract update(nodes: RenderNode[]): void; 
  abstract clear(): void;
  abstract getRootElement(): HTMLElement | null;
    
  protected abstract setupEventSystem(): void;

  //具体实现的方法 子类可以直接使用
  //事件监听注册
  /*
    on方法是在建立一个事件到方法数组的映射关系。
    调用它的时候传入一个事件和对应这个事件发生时要被触发的方法，而同一个事件可能对应多个需要被触发的方法，所以是从string事件到方法数组的映射。
    这样使得开发过程中各个功能代码模块化 具有扩展性 容易添加新的事件处理逻辑 让事件和处理逻辑松耦合
   */
  on(event: string, handler: (data: any) => void): void {
    //若这个事件不存在于已有的map
    if (!this.eventHandlers.has(event)) {
        //就在map中为这个事件创建一个空的监听器数组
      this.eventHandlers.set(event, []);
    }

    //添加处理函数到数组中
    //.get(event) - 从 Map 中获取该事件的监听器数组
    //! - TypeScript 的非空断言，告诉编译器这里一定有值
    this.eventHandlers.get(event)!.push(handler);
  }

  //事件监听移除
  off(event: string, handler: (data: any) => void): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }
  //事件触发方法
  /*触发指定名称的事件，将该事件所有注册的处理函数依次调用，并传递给它们相同的数据data。
    这个方法被设计为 protected，确保只有渲染器内部可以触发事件，维护事件系统的完整性和可信度。
    用来连接DOM事件和业务逻辑 是解耦的桥梁
  */
  protected emit(event: string, data: any): void {
    //从 Map 中获取该事件的所有处理函数。如果该事件没有被监听，返回 undefined；如果该事件有监听器，返回处理函数数组
    const handlers = this.eventHandlers.get(event);

    /*handlers - 上一步获取的处理函数数组
      如果数组存在（不为 undefined 或 null），则进入 if 块；如果数组不存在，说明没有人监听这个事件，直接返回*/
    if (handlers) {
        //遍历并调用所有处理函数
        handlers.forEach(handler => handler(data));
    }
  }

}