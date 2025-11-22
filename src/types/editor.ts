// 数据结构 

//坐标点
export interface Point {
    x: number;
    y: number;
}

//矩形
export interface Rectangle {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    isSelected: boolean;
    zIndex: number; //标记堆叠顺序（图层） 数字越大越在上方
}

//当前编辑器状态
export interface EditorState {
    rectangles: Rectangle[];    //所有矩形（数组存储）
    selectedIds: Set<string>;   //被选中的矩形id
    isDrawing: boolean; //是否正在绘制（选择框还是画新矩形）
    currentTool: 'select' | 'rectangle' | 'move';   //当前选中的工具
}

//渲染节点 在纯DOM方案中 所有渲染都以节点为单位进行 包括图形和工具栏
export interface RenderNode {
    type: 'rectangle' | 'selection-box' | 'toolbar';    //节点类型
    id: string; //唯一标识符
    props: Record<string, any>; //该节点的属性 键值对 这里使用any统一所有渲染节点（包括工具栏）的属性对象以方便操作 正式开发中还是采用更安全的联合类型
    /*即
        interface RectangleProps {
            x: number;
            y: number;
            width: number;
            height: number;
            color: string;
            isSelected: boolean;
            zIndex: number;
        }
        interface SelectionBoxProps {
            x: number;
            y: number; 
            width: number;
            height: number;
        }
        interface ToolbarProps {
            currentTool: string;    
        }
        type RenderNode = 
            | { type: 'rectangle'; id: string; props: RectangleProps }
            | { type: 'selection-box'; id: string; props: SelectionBoxProps }
            | { type: 'toolbar'; id: string; props: ToolbarProps };
    */
    children?: RenderNode[];    //子节点 可选 用于多选操作
}