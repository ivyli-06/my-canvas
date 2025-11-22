<template>
  <!-- 编辑器容器 -->
    <div class="rectangle-editor">
      <!-- 画布容器 -->
      <div ref="editorContainer" class="editor-container"></div>
    </div>
  </template>
  
  <script setup lang="ts">
  import { ref, onMounted, onUnmounted } from 'vue';
  import { DomRenderer } from '../renderers/dom-renderer';
  import { RenderCoordinator } from '../core/coordinator';
  import type { EditorState } from '../types/editor';
  
  // 创建模板响应式引用-引用的是html元素
  //画布容器 所有节点都在其上渲染.也就是节点树中的stage 它是其他html元素的容器 它自己本身也是一个div元素
  const editorContainer = ref<HTMLElement>();
  
  // 初始状态 - 没有矩形 没有选中的矩形 
  //EditorState类型定义参见'../types/editor'
  const initialState: EditorState = {
    rectangles: [], // 空数组 表示没有矩形
    selectedIds: new Set(), //空集合 表示没有矩形被选中 这里用set而不是数组是因为set自动去重 无序性 和需求匹配
    isDrawing: false, //不在绘制
    currentTool: 'select' //当前工具为“选中”
  };
  
  let renderer: DomRenderer;
  let coordinator: RenderCoordinator;
  //组件挂载
  onMounted(() => {
    if (!editorContainer.value) {
      console.error('找不到画布容器');
      return;
    }
  
    try {
      console.log('矩形编辑器初始化中...');
      
      // 初始化渲染器和协调器
      renderer = new DomRenderer();
      renderer.initialize(editorContainer.value);   //渲染器
      
      coordinator = new RenderCoordinator(renderer, initialState);//协调器
      
      console.log('矩形编辑器初始化成功');
    } catch (error) {
      console.error('矩形编辑器初始化失败:', error);
    }
  });
  //组件销毁
  onUnmounted(() => {
    if (renderer) {
      renderer.clear();
    }
  });
  </script>
  
  <style scoped>
  /* 编辑器容器 最外层 负责编辑器整体的布局和外观 注意和画布容器区别 */
  .rectangle-editor {
    width: 100%;
    height: 100vh;
    display: flex; /*启用flex布局*/ 
    justify-content: center;
    align-items: center;
    position: relative; /* 允许内部的矩形使用position: absolute 进行精确定位 */
  }
  /* 画布容器 负责图形元素的渲染和交互*/
  .editor-container {
    width: 90%;
    height: 85%;
    background: #fcfaed;
    position: relative; /* 为内部元素建立定位上下文 */
    overflow: hidden; /* 隐藏溢出 */
    cursor: crosshair; /* 绘制十字光标 */
    border: 1px solid #e3a24c;
  }
  
  .editor-container:focus {
    outline: none;
  }
  </style>