<template>
  <div id="app">
    <RectangleEditor />
  </div>
</template>

<script setup lang="ts">
import RectangleEditor from './components/RectangleEditor.vue';
</script>

<style>
/* 全局样式 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

#app {
  width: 100vw;
  height: 100vh;
}

/* 工具栏按钮样式 */
button {
  padding: 8px 12px;
  border: 1px solid #ccc;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

button:hover {
  background: #f0f0f0;
}

button:active {
  background: #e0e0e0;
}
</style>