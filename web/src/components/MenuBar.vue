<template>

  <div class="menu-scroll-wrapper" :class="{ 'dark-theme': isDarkMode }">
    <div class="menu-outer" ref="menuOuterRef">
      <draggable 
        v-model="localMenus"
        item-key="id"
        class="menu-list"
        :disabled="!isEditMode"
        :animation="300"
        :easing="'cubic-bezier(0.25, 0.8, 0.25, 1)'"
        :delay="500"
        :delay-on-touch-only="false"
        :touch-start-threshold="10"
        ghost-class="ghost-menu"
        drag-class="dragging-menu"
        chosen-class="chosen-menu"
        :force-fallback="true"
        :fallback-class="'fallback-drag'"
        :fallback-on-body="true"
        :scroll-sensitivity="100"
        :scroll-speed="10"
        @start="onDragStart"
        @end="onDragEnd"
        @change="onChange"
      >
        <template #item="{ element: menu }">
          <div class="menu-item-wrapper" :data-id="menu.id">
            <div 
              class="menu-item" 
              :class="{ 
                active: activeId === menu.id, 
                'is-edit-mode': isEditMode,
                'is-dragging-item': isDragging,
                'is-pressing': pressingId === menu.id,
                'dark-mode-item': isDarkMode 
              }"
              @click="handleClick(menu)"
              @touchstart="handleTouchStart(menu)"
              @touchend="handleTouchEnd"
              @touchcancel="handleTouchEnd"
              @mousedown="handleMouseDown(menu)"
              @mouseup="handleMouseUp"
              @mouseleave="handleMouseUp"
             >
              <button 
                v-if="isEditMode" 
                class="menu-edit" 
                @click.stop="openEditDialog(menu)"
                @touchstart.stop
                type="button"
                aria-label="编辑菜单"
              >
                 <svg viewBox="0 0 24 24" width="16" height="16" fill="#10B981">
  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
</svg>
              </button>

              <span class="menu-name">{{ menu.name }}</span>
              
              <div v-if="isEditMode && pressingId === menu.id" class="press-indicator">
                
              </div>
              
              <button 
                v-if="isEditMode" 
                class="menu-del" 
                @click.stop="handleDelete(menu.id)"
                @touchstart.stop
                type="button"
                aria-label="删除菜单"
              >
             <svg viewBox="0 0 24 24" width="16" height="16" fill="#DC2626">
                  <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                </svg>
            </button>
              
            </div>
          </div>
        </template>

        <template #footer>
          <button 
            v-if="isEditMode" 
            class="add-menu-btn" 
            @click="$emit('add')"
            type="button"
            aria-label="添加菜单"
          >+</button>
        </template>
      </draggable>
    </div>

    <!-- 子菜单栏 -->
    <div v-if="activeMenu && activeMenu.sub_menus && activeMenu.sub_menus.length" class="sub-menu-outer">
      <div class="sub-menu-bar">
        <button class="sub-menu-item" :class="{ active: !activeSubMenuId }" type="button" @click="$emit('select', activeMenu)">
          📋 全部
        </button>
        <button
          v-for="sub in activeMenu.sub_menus" 
          :key="sub.id" 
          class="sub-menu-item"
          :class="{ active: activeSubMenuId === sub.id }"
          type="button"
          @click="$emit('select', sub, activeMenu)"
        >{{ sub.name }}</button>
      </div>
    </div>

    <!-- ===== 编辑菜单弹窗 ===== -->
<Teleport to="body">
  <div v-if="showEditDialog" class="glass-overlay" 
  :class="{ 'dark-mode': isDarkMode }" 
  @click.self="closeEditDialog">
    <div class="glass-dialog" @click.stop>
      <h3>
        <span 
          class="title-icon" 
          :style="{ '--icon-color': '99, 102, 241' }"
        >
          ✍️
        </span>
        编辑菜单
      </h3>
      <button class="dialog-close-btn" @click="closeEditDialog">✕</button>
      <div class="glass-form-group">
        <label>菜单名称</label>
        <input v-model="editForm.name" type="text" class="glass-input" placeholder="请输入菜单名称" />
      </div>

      <!-- 子菜单管理 -->
      <div class="submenu-section">
        <div class="submenu-header">
          <span class="submenu-title">子菜单管理</span>
          <button @click="showAddSubMenuDialog" class="glass-btn-primary btn-add-sub">
            ➕ 添加子菜单
          </button>
        </div>

        <div v-if="subMenus.length > 0" class="submenu-list">
          <div v-for="sub in subMenus" :key="sub.id" class="submenu-item">
            <span class="submenu-name">{{ sub.name }}</span>
            <div class="submenu-actions">
              <button @click="editSubMenu(sub)" class="btn-icon">✏️</button>
              <button class="submenu-del" @click="deleteSubMenuAction(sub)">🗑️</button>
            </div>
          </div>
        </div>
        <div v-else class="empty-state">暂无子菜单</div>
      </div>

      <div class="glass-actions">
        <button @click="closeEditDialog" class="glass-btn-cancel">取消</button>
        <button @click="saveMenu" class="glass-btn-primary">保存</button>
      </div>
    </div>    
  </div>
</Teleport>

    <!-- ===== 添加/编辑子菜单弹窗 ===== -->
     <Teleport to="body">
    <div v-if="showSubMenuDialog" class="glass-overlay" :class="{ 'dark-mode': isDarkMode }"
@click.self="closeSubMenuDialog">
      <div class="glass-dialog glass-dialog-sm" @click.stop>
        <h3>{{ isEditingSubMenu ? '编辑子菜单' : '添加子菜单' }}</h3>

        <div class="glass-form-group">
          <label>子菜单名称</label>
          <input 
            v-model="subMenuForm.name" 
            type="text" 
            class="glass-input"
            placeholder="请输入子菜单名称"
            @keyup.enter="saveSubMenu"
          />
        </div>

        <div class="glass-actions">
          <button @click="closeSubMenuDialog" class="glass-btn-cancel">取消</button>
          <button @click="saveSubMenu" class="glass-btn-primary">保存</button>
        </div>        
      </div>   
    </div> 
    <ConfirmDialog
  v-model:visible="showDeleteConfirm"
  :is-dark-mode="isDarkMode"
  title="删除子菜单确认"
  :description="`确定要删除子菜单“${pendingDeleteSubMenu?.name}”吗？此操作不可撤销。`"
  icon="🗑️"
  icon-type="danger"
  confirm-text="删除"
  confirm-type="danger"
  @confirm="confirmDeleteSubMenu"  
/>

       </Teleport>   
  </div>
 
</template>

<script setup>
import ConfirmDialog from './ConfirmDialog.vue';
import { computed, ref } from 'vue';
import draggable from 'vuedraggable';
import { updateMenu, getSubMenus, addSubMenu, updateSubMenu, deleteSubMenu } from '../api.js';

const props = defineProps({
  menus: { type: Array, required: true },
  activeId: [Number, String],
  activeSubMenuId: [Number, String],
  isEditMode: { type: Boolean, default: false },
  isDarkMode: { type: Boolean, default: false }
});

const emit = defineEmits(['select', 'update:menus', 'add', 'delete', 'refresh']);

const menuOuterRef = ref(null);
const isDragging = ref(false);
const pressingId = ref(null);
const pressTimer = ref(null);
const progressOffset = ref(63);

const showEditDialog = ref(false);
const showSubMenuDialog = ref(false);
const isEditingSubMenu = ref(false);
const editForm = ref({ id: null, name: '' });
const subMenuForm = ref({ id: null, name: '', order_num: 0 });
const subMenus = ref([]);

const localMenus = computed({
  get: () => Array.isArray(props.menus)
    ? props.menus
    : [],

  set: (value) => {
    emit(
      'update:menus',
      Array.isArray(value) ? value : []
    );
  }
});

const activeMenu = computed(() => props.menus.find(m => m.id === props.activeId));

function handleClick(menu) {
  if (isDragging.value || pressingId.value) return;
  emit('select', menu);
}

function handleTouchStart(menu) { if (props.isEditMode) startPressing(menu); }
function handleTouchEnd() { stopPressing(); }
function handleMouseDown(menu) { if (props.isEditMode) startPressing(menu); }
function handleMouseUp() { stopPressing(); }

function startPressing(menu) {
  pressingId.value = menu.id;
  progressOffset.value = 63;
  let progress = 0;
  const interval = setInterval(() => {
    progress += 10;
    progressOffset.value = 63 - (63 * progress / 500);
    if (progress >= 500) clearInterval(interval);
  }, 10);
  pressTimer.value = setTimeout(() => {
    clearInterval(interval);
    if (navigator.vibrate) navigator.vibrate(50);
  }, 500);
}

function stopPressing() {
  if (pressTimer.value) { clearTimeout(pressTimer.value); pressTimer.value = null; }
  pressingId.value = null;
  progressOffset.value = 63;
}

function onDragStart() { isDragging.value = true; stopPressing(); }
function onDragEnd() { setTimeout(() => { isDragging.value = false; }, 100); }
function onChange(evt) { console.log('Position changed:', evt); }
function handleDelete(id) { emit('delete', id); }

async function openEditDialog(menu) {
  editForm.value = { id: menu.id, name: menu.name };
  showEditDialog.value = true;
  await loadSubMenus(menu.id);
}

async function loadSubMenus(menuId) {
  try { subMenus.value = (await getSubMenus(menuId)).data || []; }
  catch { subMenus.value = []; }
}

async function saveMenu() {
  if (!editForm.value.name.trim()) { alert('请输入菜单名称'); return; }
  try {
    await updateMenu(editForm.value.id, { name: editForm.value.name });
    const newMenus = [...props.menus];
    const target = newMenus.find(m => m.id === editForm.value.id);
    if (target) { target.name = editForm.value.name; emit('update:menus', newMenus); }
    closeEditDialog();
  //  alert('菜单保存成功');
  } catch (error) {
    alert('保存失败: ' + (error.response?.data?.error || error.message));
  }
}

function closeEditDialog() {
  showEditDialog.value = false;
  editForm.value = { id: null, name: '' };
  subMenus.value = [];
}

function showAddSubMenuDialog() {
  isEditingSubMenu.value = false;
  subMenuForm.value = { id: null, name: '', order_num: subMenus.value.length };
  showSubMenuDialog.value = true;
}

function editSubMenu(subMenu) {
  isEditingSubMenu.value = true;
  subMenuForm.value = { id: subMenu.id, name: subMenu.name, order_num: subMenu.order_num };
  showSubMenuDialog.value = true;
}

async function saveSubMenu() {
  if (!subMenuForm.value.name.trim()) { alert('请输入子菜单名称'); return; }
  try {
    if (isEditingSubMenu.value) {
      await updateSubMenu(subMenuForm.value.id, { name: subMenuForm.value.name, order_num: subMenuForm.value.order_num });
     
    //  alert('子菜单更新成功');
    } else {
      await addSubMenu(editForm.value.id, { name: subMenuForm.value.name, order_num: subMenuForm.value.order_num });
    //  alert('子菜单创建成功');
    }
    await loadSubMenus(editForm.value.id);
    emit('refresh'); // 新增：通知父组件重新拉取菜单数据
    closeSubMenuDialog();
  } catch (error) {
    alert('保存失败: ' + (error.response?.data?.error || error.message));
  }
}



function closeSubMenuDialog() {
  showSubMenuDialog.value = false;
  subMenuForm.value = { id: null, name: '', order_num: 0 };
}

const showDeleteConfirm = ref(false);
const pendingDeleteSubMenu = ref(null);
function deleteSubMenuAction(subMenu) {
  pendingDeleteSubMenu.value = subMenu;
  showDeleteConfirm.value = true;
}

async function confirmDeleteSubMenu() {
  const subMenu = pendingDeleteSubMenu.value;
  if (!subMenu) return;
  try {
    await deleteSubMenu(subMenu.id);
 //   alert('子菜单删除成功');
    await loadSubMenus(editForm.value.id);
   emit('refresh'); // 新增：通知父组件重新拉取菜单数据
 
  } catch (error) {
    alert('删除失败: ' + (error.response?.data?.error || error.message));
  } finally {
    pendingDeleteSubMenu.value = null;
  }
}
</script>

<style scoped>
/* ===== CSS 变量 ===== */
.menu-scroll-wrapper {
  --text-primary: rgba(0, 0, 0, 0.75);
  --text-secondary: rgba(0, 0, 0, 0.65);
  --text-hover: #000000;
  --accent-color: #0891B2;
  --accent-light: #06B6D4;
  --bg-color: #ffffff;
  --bg-hover: rgba(128, 128, 128, 0.08);
  --bg-hover-strong: rgba(128, 128, 128, 0.15);
  --border-dashed: rgba(128, 128, 128, 0.3);
  --card-bg-drag: #ffffff;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: transparent;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

.menu-scroll-wrapper.dark-theme {
  --text-primary: rgba(255, 255, 255, 0.85);
  --text-secondary: rgba(255, 255, 255, 0.75);
  --text-hover: #ffffff;
  --accent-color: #22D3EE;
  --accent-light: #67E8F9;
  --bg-color: transparent;
  --bg-hover: rgba(255, 255, 255, 0.08);
  --bg-hover-strong: rgba(255, 255, 255, 0.15);
  --border-dashed: rgba(255, 255, 255, 0.3);
  --card-bg-drag: #1e1e1e;
}

.menu-item.dark-mode-item {
  --text-primary: rgba(255, 255, 255, 0.85);
  --text-hover: #ffffff;
  --accent-color: #22D3EE;
  --card-bg-drag: #1f2937;
  --bg-hover-strong: rgba(255, 255, 255, 0.15);
}

/* ===== 布局 ===== */
.menu-outer {
  width: 100%; display: flex; 
  justify-content: center;       /* 兜底,老内核浏览器用这个 */
  justify-content: safe center;  /* 支持的浏览器会覆盖上一行,自动判断是否溢出 */
  overflow-x: auto; overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none; scroll-behavior: smooth;
}
.menu-outer::-webkit-scrollbar { display: none; }

.menu-list {
  display: flex; flex-direction: row; flex-wrap: nowrap;
  gap: 4px; padding: 0 20px 10px 20px;
  align-items: center; min-width: min-content;
}

.menu-item-wrapper {
  transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), opacity 0.3s ease;
  will-change: transform;
}

.menu-item {
  position: relative; display: flex; align-items: center;
  justify-content: center; gap: 8px; flex-shrink: 0;
  white-space: nowrap; font-size: 18px; font-weight: 700;
  font-family: system-ui, -apple-system, sans-serif;
  color: var(--text-primary) !important;
  -webkit-text-fill-color: var(--text-primary) !important;
  cursor: pointer; padding: 10px 20px; border-radius: 12px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  opacity: 1; user-select: none; background: transparent;
}

.menu-item.is-edit-mode { padding-right: 28px; padding-left: 28px; }

.menu-item:hover {
  background: var(--bg-hover) !important;
  color: var(--text-hover) !important;
  -webkit-text-fill-color: var(--text-hover) !important;
}

.menu-item.is-pressing { background: var(--bg-hover-strong) !important; transform: scale(1.05); }

.menu-item.active {
  color: var(--accent-color) !important;
  -webkit-text-fill-color: var(--accent-color) !important;
  background: transparent !important; font-weight: 800;
}

.menu-item.active::after {
  content: ''; position: absolute; bottom: 2px; left: 15px; right: 15px;
  height: 2px; border-radius: 2px;
  background: linear-gradient(90deg, var(--accent-light), var(--accent-color)) !important;
  box-shadow: 0 1px 4px var(--accent-color);
}

/* ===== 拖拽 ===== */
.chosen-menu .menu-item { opacity: 0.8; cursor: grabbing; }
.dragging-menu, .fallback-drag { z-index: 9999 !important; }
.dragging-menu .menu-item, .fallback-drag .menu-item {
  background: var(--card-bg-drag) !important;
  color: var(--text-primary) !important;
  -webkit-text-fill-color: var(--text-primary) !important;
  border: 2px solid var(--accent-color) !important;
  transform: rotate(3deg) scale(1.1);
  box-shadow: 0 15px 35px rgba(0,0,0,0.3) !important; opacity: 1 !important;
}
.ghost-menu { opacity: 0.5 !important; }
.ghost-menu .menu-item {
  background: var(--bg-hover-strong) !important;
  border: 2px dashed var(--accent-color) !important;
  color: var(--accent-color) !important;
  -webkit-text-fill-color: var(--accent-color) !important;
  position: relative; overflow: hidden;
}

/* ===== 按钮 ===== */
.press-indicator {
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%); pointer-events: none; z-index: 5;
}
.progress-ring { transform: rotate(-90deg); }
.progress-ring-circle {
  stroke: var(--accent-color) !important;
  transition: stroke-dashoffset 0.01s linear; stroke-linecap: round;
  filter: drop-shadow(0 0 3px var(--accent-color));
}

.menu-del {
  position: absolute; top: -4px; right: -2px;
 background-color: #FEE2E2; /* 浅红背景 */
  -webkit-text-fill-color: white !important;
  border:#FCA5A5; border-radius: 50%; width: 16px; height: 16px;
  font-size: 12px; display: flex; align-items: center; justify-content: center;
  opacity: 0; transition: opacity 0.2s, transform 0.2s;
  box-shadow: 0 2px 8px rgba(255,77,79,0.4); z-index: 10; cursor: pointer; padding: 0;
}

.menu-edit {
  position: absolute; top: -4px; left: -2px;
  background-color: #D1FAE5; /* 浅绿背景 */
  border-color: #A7F3D0;  border-radius: 50%; width: 16px; height: 16px;   /* 淡绿边框（不需要边框可删掉） */
  -webkit-text-fill-color: white !important;
 
  display: flex; align-items: center; justify-content: center;
  opacity: 0; transition: opacity 0.2s, transform 0.2s;
  box-shadow: 0 2px 8px rgba(59,130,246,0.4); z-index: 10; cursor: pointer; padding: 0;
}
.menu-edit:hover svg {
  transform: translateY(-4px) scale(1.4);
}


.menu-item:hover .menu-del, .menu-item:hover .menu-edit { opacity: 0.5; transform: scale(1); }
.menu-del:hover { background: #ff7875 !important; transform: scale(1.15) !important; }
.menu-del:active { transform: scale(0.95) !important; }
.menu-edit:hover { background: #2563eb !important; transform: scale(1.15) !important; }
.menu-edit:active { transform: scale(0.95) !important; }

@media (max-width: 768px) {
  .menu-item { font-size: 16px; padding: 8px 16px; }
  .menu-item.is-edit-mode { padding-right: 24px; padding-left: 24px; }
  .sub-menu-item { font-size: 13px; padding: 5px 14px; }
  .menu-item.is-edit-mode .menu-del,
  .menu-item.is-edit-mode .menu-edit { opacity: 1 !important; transform: scale(1) !important; }
}
.dialog-close-btn {
  background: transparent; 
  border: none; 
  font-size: 18px; 
  cursor: pointer;
  color: var(--glass-label-color); 
  
  /* 稍微加大一点宽高，更符合 Windows 现代关闭按钮的比例 */
  width: 46px; 
  height: 32px; 
  
  display: flex; 
  align-items: center; 
  justify-content: center;
  
  /* 完美的右上角绝对定位 */
  position: absolute; 
  top: 0; 
  right: 0; 
  
  /* 如果你的弹窗有圆角，按钮右上角也需要圆角，否则悬浮变红时会超出边界 */
  border-top-right-radius: 12px; /* 这里的数值建议跟 .large-glass-dialog 的圆角大小保持一致 */
  border-bottom-left-radius: 4px;
  
  transition: background-color 0.15s, color 0.15s;
}
/* 悬浮状态：Windows 经典的红底白字 */
.dialog-close-btn:hover { 
  background-color: #e81123; /* Windows 官方标准的关闭红 */
  color: #ffffff;            /* 文字或图标变纯白 */
}
.add-menu-btn {
  display: flex; align-items: center; justify-content: center;
  min-width: 44px; width: 44px; height: 44px;
  flex-shrink: 0; margin-left: 10px;
  border: 2px dashed var(--border-dashed) !important;
  border-radius: 12px; font-weight: bold; font-size: 24px;
  color: var(--text-secondary) !important;
  -webkit-text-fill-color: var(--text-secondary) !important;
  cursor: pointer; opacity: 0.6; background: transparent !important;
  transition: all 0.25s; padding: 0;
}
.add-menu-btn:hover {
  border-color: var(--accent-color) !important;
  color: var(--accent-color) !important;
  -webkit-text-fill-color: var(--accent-color) !important;
  background: var(--bg-hover) !important; opacity: 1; transform: scale(1.05);
}

/* ===== 子菜单栏 ===== */
.submenu-del {
  background: #ff4d4f !important; color: white !important;
  -webkit-text-fill-color: white !important;
  border: none; border-radius: 50%; width: 25px; height: 25px;
  
  box-shadow: 0 2px 8px rgba(255,77,79,0.4); z-index: 10; cursor: pointer; padding: 0;
}
.submenu-del:hover { background: #ff7875 !important; transform: scale(1.15) !important; }
.sub-menu-outer {
  width: 100%; display: flex; justify-content: center;
  overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
}
.sub-menu-outer::-webkit-scrollbar { display: none; }
.sub-menu-bar { display: flex; flex-wrap: nowrap; gap: 10px; padding: 5px 20px 15px; min-width: min-content; }
.sub-menu-item {
  flex-shrink: 0; font-size: 14px; padding: 6px 16px; border-radius: 20px;
  background: var(--bg-hover) !important; color: var(--text-primary) !important;
  -webkit-text-fill-color: var(--text-primary) !important;
  opacity: 1; cursor: pointer; transition: all 0.2s; font-weight: 600;
  white-space: nowrap; border: none;
}
.sub-menu-item:hover {
  color: var(--text-hover) !important; -webkit-text-fill-color: var(--text-hover) !important;
  transform: translateY(-1px); background: var(--bg-hover-strong) !important;
}
.sub-menu-item.active {
  background: var(--bg-hover-strong) !important; color: var(--accent-color) !important;
  -webkit-text-fill-color: var(--accent-color) !important; font-weight: 700;
  border: 1px solid var(--accent-color) !important;
}

/* ===== 弹窗内私有样式（glass-theme.css 提供主样式）===== */
h3 {
  margin: 0 0 20px 0;
  text-align: center;
  font-size: 1.2rem;
  font-weight: 700;
}
.title-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 1.1rem;
  background: rgba(var(--icon-color), 0.5);
  border: 1px solid rgba(var(--icon-color), 0.3);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}
label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--glass-label-color);
}

/* 小号弹窗（子菜单） */
.glass-dialog-sm {
  max-width: 320px;
}

/* 子菜单管理区 */
.submenu-section {
  margin: 20px 0;
  padding: 16px;
  background: var(--glass-icon-bar-bg);
  border: 1px solid var(--glass-icon-bar-border);
  border-radius: 14px;
}

.submenu-header {
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;
}

.submenu-title {
  font-size: 14px; font-weight: 700; color: var(--glass-text-color);
}

.btn-add-sub {
  flex: unset !important;
  padding: 6px 12px !important;
  font-size: 12px !important;
}

.submenu-list { display: flex; flex-direction: column; gap: 8px; }

.submenu-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 12px;
  background: var(--glass-input-bg);
  border: 1px solid var(--glass-input-border);
  border-radius: 10px;
}

.submenu-name { font-size: 14px; font-weight: 500; color: var(--glass-text-color); }

.submenu-actions { display: flex; gap: 6px; }

.btn-icon {
  padding: 4px 8px; border: none; background: transparent;
  cursor: pointer; font-size: 15px; border-radius: 6px; transition: all 0.2s;
}
.btn-icon:hover { background: var(--glass-icon-btn-bg); }
.btn-icon-danger:hover { background: rgba(255, 77, 79, 0.12); }

.empty-state {
  text-align: center; padding: 24px;
  color: var(--glass-label-color); font-size: 14px;
}

.menu-list *, .menu-item *, .sub-menu-item * {
  -webkit-user-select: none; user-select: none; -webkit-touch-callout: none;
}
.menu-item-wrapper, .dragging-menu, .ghost-menu {
  -webkit-transform: translateZ(0); transform: translateZ(0);
  -webkit-backface-visibility: hidden; backface-visibility: hidden;
}
</style>
