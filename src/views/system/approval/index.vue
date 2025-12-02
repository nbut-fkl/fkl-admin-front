<template>
  <a-layout class="flow-editor-layout">
    <!-- 左侧工具栏 -->
    <a-layout-sider width="200" class="tools-sider">
      <div class="tools-title">流程元素</div>
      <div
        v-for="tool in flowTools"
        :key="tool.type"
        class="tool-item"
        draggable="true"
        style="width: 100%"
        @dragstart="startDragging($event, tool)"
      >
        <!-- 其他类型的工具显示canvas -->
        <canvas
          :ref="(el) => (toolCanvasRefs[tool.type] = el)"
          class="tool-preview"
          width="180"
          height="70"
          draggable="false"
          @dragstart.stop
        ></canvas>
        <div class="tool-label">{{ tool.label }}</div>
      </div>
    </a-layout-sider>

    <!-- 右侧主区域 -->
    <a-layout class="main-layout">
      <!-- 画布区域 -->
      <a-layout-content class="canvas-content">
        <!-- 工具栏 -->
        <div class="canvas-toolbar">
          <a-button-group>
            <a-button @click="deleteSelected" :disabled="!selectedObject">
              <DeleteOutlined />
              删除
            </a-button>
            <a-button @click="clearCanvas">
              <ClearOutlined />
              清空
            </a-button>
          </a-button-group>
          <div>当前审批流：{{ currentUpdateApproval?.name }}</div>
          <div class="toolbar-tips">
            <a-button
              v-if="!currentApprovalId || currentUpdateApproval?.status == 0"
              @click="saveApproval"
              style="margin-right: 10px"
              >保存审批流</a-button
            >
            <a-button
              v-if="!currentApprovalId || currentUpdateApproval?.status == 0"
              @click="generateApproval"
              style="margin-right: 10px"
              type="primary"
              >生成审批流</a-button
            >
            <a-button
              @click="generateApproval"
              v-if="currentApprovalId && currentUpdateApproval?.status != 0"
              style="margin-right: 10px"
              type="primary"
              >重新生成审批流</a-button
            >
            <a-button @click="showApprovalList">我的审批流</a-button>
          </div>
        </div>
        <div
          @dragenter="handleDragEnter"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="dropCanvas"
          :style="dropStyle"
          v-show="dragVisible"
        ></div>
        <canvas id="main-canvas"></canvas>
      </a-layout-content>

      <!-- 配置面板 -->
      <a-layout-footer class="config-footer" v-if="selectedObject">
        <div>
          <a-form layout="inline" :model="approvalData">
            <a-form-item label="执行序号" name="order">
              <a-input
                v-model:value="approvalData.order"
                placeholder="请输入执行序号"
              />
            </a-form-item>
            <a-form-item v-if="approvalData.type == 'arrow'" label="下一步执行序号" name="nextOrder">
              <a-input
                v-model:value="approvalData.nextOrder"
                placeholder="请输入下一步执行序号"
              />
            </a-form-item>
            <a-form-item v-if="approvalData.type == 'arrow'" label="前一步执行序号" name="prevOrder">
              <a-input
                v-model:value="approvalData.prevOrder"
                placeholder="请输入前一步执行序号"
              />
            </a-form-item>
            <a-form-item label="组件名称" name="name">
              <a-input v-model:value="approvalData.name" :disabled="true" />
            </a-form-item>
            <a-form-item label="操作名称" name="actionName">
              <a-input v-model:value="approvalData.actionName" />
            </a-form-item>
            <a-form-item
              v-if="approvalData.type == 'task'"
              label="审批用户"
              name="user"
            >
              <div style="display: flex">
                <a-input v-model:value="approvalData.user" :disabled="true" />
                <a-button style="margin-left: 10px" @click="addApproval"
                  >添加审批用户</a-button
                >
              </div>
            </a-form-item>
            <a-form-item v-if="approvalData.type == 'arrow'" label="条件判断" name="name">
              <a-input placeholder="仅支持传递Bean方法，如：${fileApprovalListener.shouldGoToApproval(applicationId,customId)}" style="width: 700px;" v-model:value="approvalData.arrowCondition" />
            </a-form-item>
          </a-form>
        </div>
      </a-layout-footer>
    </a-layout>

    <!-- 添加审批用户模态框 -->
    <a-modal
      v-model:open="approvalModalVisible"
      title="添加审批用户"
      width="800px"
      :footer="null"
      @cancel="handleModalCancel"
    >
      <a-tabs v-model:activeKey="activeTabKey">
        <a-tab-pane key="user" tab="添加指定用户">
          <div class="tab-content">
            <a-form layout="vertical">
              <a-form-item label="选择用户">
                <a-select
                  v-model:value="selectedUsers"
                  show-search
                  placeholder="搜索选择审批人"
                  :options="userOptions"
                  :loading="userLoading"
                  @search="handleUserSearch"
                  :filter-option="false"
                  :option-label-prop="'label'"
                >
                  <template #option="data">
                    <div style="display: flex; align-items: center">
                      <a-avatar
                        :src="data.avatar"
                        size="small"
                        style="margin-right: 8px"
                      />
                      <span>{{ data.label }}</span>
                    </div>
                  </template>
                </a-select>
              </a-form-item>
              <a-form-item>
                <a-button type="primary" @click="handleAddUsers"
                  >确认添加用户</a-button
                >
              </a-form-item>
            </a-form>
          </div>
        </a-tab-pane>

        <a-tab-pane key="class" tab="自定义实现类">
          <div class="tab-content">
            <a-form layout="vertical">
              <a-form-item label="类路径">
                <a-input
                  v-model:value="selectedUsers"
                  placeholder="请输入Bean名称，确保唯一性 如：${fileApprovalCustomListener}"
                />
              </a-form-item>
              <a-form-item>
                <a-button type="primary" @click="handleAddCustomClass"
                  >确认添加</a-button
                >
              </a-form-item>
            </a-form>
          </div>
        </a-tab-pane>
      </a-tabs>
    </a-modal>

    <!-- 保存审批流模态框 -->
    <a-modal
      v-model:open="saveApprovalModalVisible"
      title="保存/生成审批流"
      width="600px"
      @ok="handleSaveApproval"
      @cancel="handleSaveApprovalCancel"
      cancelText="取消"
      okText="确定"
    >
      <a-form layout="vertical" :model="saveApprovalForm">
        <a-form-item
          label="流程名称"
          name="flowName"
          :rules="[{ required: true, message: '请输入流程名称' }]"
        >
          <a-input
            v-model:value="saveApprovalForm.flowName"
            placeholder="请输入流程名称"
          />
        </a-form-item>
        <a-form-item label="流程备注" name="flowNotes">
          <a-input
            v-model:value="saveApprovalForm.flowNotes"
            type="textarea"
            :rows="4"
            placeholder="请输入流程备注"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 我的审批流 -->
    <a-modal
      v-model:open="approvalListModalVisible"
      title="我的审批流"
      width="80vw"
      :footer="null"
      @cancel="handleApprovalListCancel"
    >
      <div class="approval-list-modal">
        <!-- 搜索条件 -->
        <a-form layout="horizontal" :model="queryData" class="search-form">
          <a-row :gutter="24">
            <a-col :span="8">
              <a-form-item label="流程名称">
                <a-input
                  v-model:value="queryData.name"
                  placeholder="请输入流程名称"
                />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="状态">
                <a-select
                  v-model:value="queryData.status"
                  placeholder="请选择状态"
                  allow-clear
                >
                  <a-select-option :value="0">草稿</a-select-option>
                  <a-select-option :value="1">禁用</a-select-option>
                  <a-select-option :value="2">启用</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item>
                <a-button type="primary" @click="handleSearch">查询</a-button>
                <a-button style="margin-left: 10px" @click="handleReset"
                  >重置</a-button
                >
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>

        <!-- 数据表格 -->
        <a-table
          :data-source="approvalCustomList"
          :pagination="pagination"
          @change="handleTableChange"
          row-key="id"
        >
          <a-table-column title="ID" dataIndex="id" />
          <a-table-column title="流程名称" dataIndex="name" />
          <a-table-column title="创建者" dataIndex="nickName" />
          <a-table-column title="审批流图片">
            <template #default="{ record }">
              <div>
                <a-image :width="200" :src="record.approvalImg" />
              </div>
            </template>
          </a-table-column>
          <a-table-column title="状态">
            <template #default="{ record }">
              <a-tag v-if="record.status === 0" color="orange">草稿</a-tag>
              <a-tag v-else-if="record.status === 1" color="red">禁用</a-tag>
              <a-tag v-else-if="record.status === 2" color="green">启用</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="创建时间" dataIndex="createTime" />
          <a-table-column title="操作">
            <template #default="{ record }">
              <a-button @click="handleEdit(record)">编辑</a-button>
              <a-button
                @click="handleEnable(record.id)"
                v-if="record.status != 0"
                style="margin-left: 10px"
                >{{ record.status == 1 ? "启用" : "禁用" }}</a-button
              >
              <a-button
                @click="handleRemove(record.id)"
                style="margin-left: 10px"
                danger
                >删除</a-button
              >
            </template>
          </a-table-column>
        </a-table>
      </div>
    </a-modal>
  </a-layout>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { fabric } from "fabric";
import { DeleteOutlined, ClearOutlined } from "@ant-design/icons-vue";
import { v4 as uuidv4 } from "uuid";
import {
  saveApprovalCustom,
  getApprovalCustomDetail,
  getApprovalCustomList,
  generateApprovalCustom,
  removeApprovalCustom,
  enableApprovalCustom,
} from "@/api/approvalCustom.js";
import { message, Modal } from "ant-design-vue";
import { uploadFile } from "@/api/common.ts";
import { getUsersList } from "@/api/users";

// -------------------------------------------------------------------------
const userOptions = ref([])
const userLoading = ref(false)
const handleUserSearch = async (value) => {
  if (!value) {
    userOptions.value = [];
    return;
  }
  userLoading.value = true;
  try {
    const res = await getUsersList({
      pageNum: 1,
      pageSize: 20,
      nickName: value,
      filterMySelf: true,
    });
    userOptions.value = res.dataList.map((u) => ({
      value: String(u.id), // 强制转成字符串
      label: u.nickName,
      avatar: u.avatarUrl,
    }));
  } finally {
    userLoading.value = false;
  }
};



const dragVisible = computed(() => {
  return (
    !approvalListModalVisible.value &&
    !approvalModalVisible.value &&
    !saveApprovalModalVisible.value
  );
});

const handleRemove = (id) => {
  Modal.confirm({
    title: "确定要删除吗？",
    okText: "确定",
    cancelText: "取消",
    content: "此操作将永久删除该审批流程",
    onOk: async () => {
      await removeApprovalCustom(id);
      if (currentApprovalId.value == id) {
        currentApprovalId.value = null;
        currentUpdateApproval.value = null;
        clearCanvas();
      }
      loadApprovalList();
      message.success("删除成功");
    },
  });
};

const handleEnable = async (id) => {
  await enableApprovalCustom(id);
  loadApprovalList();
  message.success("操作成功");
};
// ---------------------------------------------------------------------------------------------------------------------
const queryData = ref({
  pageSize: 10,
  pageNum: 1,
  name: "",
  status: null,
});
const total = ref(0);
const approvalCustomList = ref([]);

const approvalListModalVisible = ref(false);
const listLoading = ref(false);

// 分页配置
const pagination = computed(() => ({
  current: queryData.value.pageNum,
  pageSize: queryData.value.pageSize,
  total: total.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total) => `共 ${total} 条数据`,
}));

// 打开我的审批流模态框
const showApprovalList = async () => {
  approvalListModalVisible.value = true;
  await loadApprovalList();
};

// 加载审批流列表
const loadApprovalList = async () => {
  listLoading.value = true;
  try {
    const data = await getApprovalCustomList(queryData.value);
    approvalCustomList.value = data.dataList;
    total.value = data.total;
  } catch (error) {
    message.error("获取审批流列表失败: " + error.message);
  } finally {
    listLoading.value = false;
  }
};

// 处理搜索
const handleSearch = () => {
  queryData.value.pageNum = 1;
  loadApprovalList();
};

// 处理重置
const handleReset = () => {
  queryData.value.name = "";
  queryData.value.status = null;
  queryData.value.pageNum = 1;
  loadApprovalList();
};

// 处理表格分页、排序等变化
const handleTableChange = (pag) => {
  queryData.value.pageNum = pag.current;
  queryData.value.pageSize = pag.pageSize;
  loadApprovalList();
};

// 处理编辑
const handleEdit = async (record) => {
  if (currentApprovalId.value == record.id) {
    message.warn("当前处于该审批流中");
    return;
  }
  console.log("编辑:", record);
  currentApprovalId.value = record.id;
  currentUpdateApproval.value = await getApprovalCustomDetail(record.id);
  loadApprovalToCanvas();
  approvalListModalVisible.value = false;
};

// 将审批流数据加载到画布
const loadApprovalToCanvas = async () => {
  clearCanvas();
  if (currentUpdateApproval.value) {
    // 1.渲染审批流画布数据
    currentUpdateApproval.value.approvalList.forEach((item) => {
      if (item.target) {
        fabric.util.enlivenObjects([item.target], (objects) => {
          objects.forEach((obj) => {
            obj.set("uuid", item.uuid);
            mainCanvas.add(obj);
          });
          mainCanvas.renderAll();
        });
      }
    });
    // 2.添加approvalList
    approvalList.value = currentUpdateApproval.value.approvalList;
  }
};

// 处理取消
const handleApprovalListCancel = () => {
  approvalListModalVisible.value = false;
  // 重置搜索条件
  queryData.value.name = "";
  queryData.value.status = null;
  queryData.value.pageNum = 1;
};

// ----------------------------------------------------------------------------------------------------------------------
const approvalList = ref([]);
const approvalData = ref({});
const currentApprovalId = ref(null);
const currentUpdateApproval = ref(null);

// 模态框相关状态
const approvalModalVisible = ref(false);
const activeTabKey = ref("1");
const selectedUsers = ref("");

// 保存审批流模态框相关状态
const saveApprovalModalVisible = ref(false);
const saveApprovalForm = ref({
  flowName: "",
  flowNotes: "",
  status: 0, // 0：操作  1：禁用  2.启用
});

const saveApproval = () => {
  saveApprovalModalVisible.value = true;
  saveApprovalForm.value.status = 0;
  saveApprovalForm.value.flowName = currentUpdateApproval.value.name;
  saveApprovalForm.value.flowNotes = currentUpdateApproval.value.remark;
};

const generateApproval = () => {
  saveApprovalModalVisible.value = true;
  saveApprovalForm.value.status = 2;
  saveApprovalForm.value.flowName = currentUpdateApproval.value.name;
  saveApprovalForm.value.flowNotes = currentUpdateApproval.value.remark;
};

// 添加审批用户函数
const addApproval = () => {
  approvalModalVisible.value = true;
  activeTabKey.value = approvalData.value.userType;
  if (approvalData.value.userType == "class") {
    selectedUsers.value = approvalData.value.user;
  } else {
    selectedUsers.value = approvalData.value.user
      ? approvalData.value.user.split(",")
      : [];
  }
};

// 处理模态框取消
const handleModalCancel = () => {
  approvalModalVisible.value = false;
  // 重置表单数据
  selectedUsers.value = "";
};

// 处理添加用户
const handleAddUsers = () => {
  if(!selectedUsers.value){
    message.warning("请选择用户")
    return
  }
  approvalData.value.userType = "user";
  approvalData.value.user = selectedUsers.value
  approvalModalVisible.value = false;
};

// 处理添加角色
const handleAddRoles = () => {
  // TODO：添加角色
};

// 处理添加自定义实现类
const handleAddCustomClass = () => {
  approvalData.value.userType = "class";
  approvalData.value.user = selectedUsers.value;
  approvalModalVisible.value = false;
};

const dataURLtoBlob = (dataurl) => {
  let arr = dataurl.split(","),
    mime = arr[0].match(/:(.*?);/)[1],
    bstr = atob(arr[1]),
    n = bstr.length,
    u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
};

const handleSaveApproval = async () => {
  if (!saveApprovalForm.value.flowName.trim()) {
    message.error("请输入流程名称");
    return;
  }

  const dataURL = mainCanvas.toDataURL({
    format: "png",
    quality: 0.8,
  });

  // 将 dataURL 转换为 Blob
  const blob = dataURLtoBlob(dataURL);

  const formData = new FormData();
  formData.append("file", blob, saveApprovalForm.value.flowName + ".png");

  const uploadData = await uploadFile(formData);
  if (saveApprovalForm.value.status == 0) {
    currentApprovalId.value = await saveApprovalCustom({
      id: currentApprovalId.value,
      name: saveApprovalForm.value.flowName,
      remark: saveApprovalForm.value.flowNotes,
      approvalData: JSON.stringify(approvalList.value),
      approvalImg: JSON.stringify(uploadData),
    });
  } else if (saveApprovalForm.value.status == 2) {
    currentApprovalId.value = await generateApprovalCustom({
      id: currentApprovalId.value,
      name: saveApprovalForm.value.flowName,
      remark: saveApprovalForm.value.flowNotes,
      approvalList: approvalList.value,
      approvalImg: JSON.stringify(uploadData),
    });
  }
  currentUpdateApproval.value = await getApprovalCustomDetail(currentApprovalId.value);

  message.success("操作成功");
  saveApprovalModalVisible.value = false;

  // 重置表单
  saveApprovalForm.value.flowName = "";
  saveApprovalForm.value.flowNotes = "";
};

// 处理保存审批流取消
const handleSaveApprovalCancel = () => {
  saveApprovalModalVisible.value = false;

  // 重置表单
  saveApprovalForm.value.flowName = "";
  saveApprovalForm.value.flowNotes = "";
};

const addToApprovalList = (data, uuid, target) => {
  const type = data.type;
  const name = data.label;
  if (type == "start") {
    // 开始节点
    approvalList.value.push({
      uuid,
      type: "start",
      order: approvalList.value.length + 1,
      name,
      target,
      actionName: "",
    });
  } else if (type == "end") {
    // 结束节点
    approvalList.value.push({
      uuid,
      type: "end",
      order: approvalList.value.length + 1,
      name,
      target,
      actionName: "",
    });
  } else if (type == "arrow") {
    approvalList.value.push({
      uuid,
      type: "arrow",
      order: approvalList.value.length + 1,
      name,
      target,
      actionName: "",
    });
  } else if (type == "task") {
    approvalList.value.push({
      uuid,
      type: "task",
      order: approvalList.value.length + 1,
      name,
      userType: "user", // user | role | class
      user: "", // 多选就用,分隔
      target,
      actionName: "",
    });
  } else if (type == "exclusive") {
    approvalList.value.push({
      uuid,
      type: "exclusive",
      order: approvalList.value.length + 1,
      name,
      target,
      actionName: "",
    });
  } else if (type == "parallel") {
    approvalList.value.push({
      uuid,
      type: "parallel",
      order: approvalList.value.length + 1,
      name,
      target,
      actionName: "",
    });
  } else if (type == "inclusive") {
    approvalList.value.push({
      uuid,
      type: "inclusive",
      order: approvalList.value.length + 1,
      name,
      target,
      actionName: "",
    });
  }
};
const dropCanvas = (e) => {
  e.preventDefault();

  if (dragData) {
    const uuid = uuidv4();

    const canvasEl = e.target;
    const rect = canvasEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 创建元素到画布
    const element = createElementOnCanvas(dragData, x, y, uuid);
    if (element) {
      mainCanvas.add(element);
      mainCanvas.setActiveObject(element);
      mainCanvas.renderAll();
    }
    dropStyle.value = "width: 81vw;height: 85vh;position: absolute;";

    // 添加到approvalList中
    addToApprovalList(dragData, uuid, element);
    dragData = null;
  }
};
// 开始拖拽
const startDragging = (e, tool) => {
  dropStyle.value =
    "width: 81vw;height: 85vh;position: absolute;z-index: 9999;";
  dragData = tool;
  e.dataTransfer.setData("text/plain", tool.type);
};

// 定义流程元素工具
const flowTools = [
  { type: "start", label: "开始节点" },
  { type: "end", label: "结束节点" },
  { type: "arrow", label: "箭头连线" },
  { type: "task", label: "审批节点" },
  { type: "exclusive", label: "排他网关" },
  { type: "parallel", label: "并行网关" },
  { type: "inclusive", label: "包容网关" },
];
// 工具预览canvas引用
const toolCanvasRefs = {};
// 主画布引用
let mainCanvas = null;
// 当前选中对象
const selectedObject = ref(null);
// 拖拽数据
let dragData = null;
const dropStyle = ref("width: 76vw;height: 82vh;position: absolute;");
// 初始化工具预览
const initToolPreviews = () => {
  Object.keys(toolCanvasRefs).forEach((toolType) => {
    const canvasEl = toolCanvasRefs[toolType];
    if (!canvasEl) return;

    const canvas = new fabric.Canvas(canvasEl, {
      hoverCursor: "default",
      selection: false,
      backgroundColor: "#f9f9f9",
      interactive: false,
    });

    // 根据不同类型绘制预览图形
    switch (toolType) {
      case "start":
        // 细圆圈（开始）
        canvas.add(
          new fabric.Circle({
            radius: 20,
            left: 60,
            top: 15,
            fill: "#52c41a",
            stroke: "#3fad00",
            strokeWidth: 1,
            selectable: false,
            evented: false,
          })
        );
        break;

      case "end":
        // 粗圆圈（结束）
        canvas.add(
          new fabric.Circle({
            radius: 20,
            left: 60,
            top: 15,
            fill: "#ff4d4f",
            stroke: "#d9363e",
            strokeWidth: 3,
            selectable: false,
            evented: false,
          })
        );
        break;

      case "arrow":
        // 箭头线
        canvas.add(
          new fabric.Line([30, 32, 110, 32], {
            stroke: "#1890ff",
            strokeWidth: 2,
            selectable: false,
            evented: false,
          })
        );

        canvas.add(
          new fabric.Triangle({
            left: 110,
            top: 24.5,
            fill: "#1890ff",
            width: 15,
            height: 15,
            angle: 90,
            selectable: false,
            evented: false,
          })
        );
        break;

      case "task":
        // 圆角长方形（审批主体）
        canvas.add(
          new fabric.Rect({
            left: 40,
            top: 20,
            width: 100,
            height: 35,
            rx: 10,
            ry: 10,
            fill: "#1890ff",
            stroke: "#0066cc",
            strokeWidth: 1,
            selectable: false,
            evented: false,
          })
        );
        break;

      case "exclusive":
        // 正方形内部是X（排他网关）
        canvas.add(
          new fabric.Rect({
            left: 60,
            top: 15,
            width: 40,
            height: 40,
            fill: "#faad14",
            stroke: "#d99500",
            strokeWidth: 1,
            selectable: false,
            evented: false,
          })
        );

        canvas.add(
          new fabric.Line([65, 20, 95, 50], {
            stroke: "#fff",
            strokeWidth: 2,
            selectable: false,
            evented: false,
          })
        );

        canvas.add(
          new fabric.Line([95, 20, 65, 50], {
            stroke: "#fff",
            strokeWidth: 2,
            selectable: false,
            evented: false,
          })
        );
        break;

      case "parallel":
        // 正方形内部是+（并行网关）
        canvas.add(
          new fabric.Rect({
            left: 60,
            top: 15,
            width: 40,
            height: 40,
            fill: "#faad14",
            stroke: "#d99500",
            strokeWidth: 1,
            selectable: false,
            evented: false,
          })
        );

        canvas.add(
          new fabric.Line([80, 20, 80, 50], {
            stroke: "#fff",
            strokeWidth: 2,
            selectable: false,
            evented: false,
          })
        );

        canvas.add(
          new fabric.Line([65, 35, 95, 35], {
            stroke: "#fff",
            strokeWidth: 2,
            selectable: false,
            evented: false,
          })
        );
        break;

      case "inclusive":
        // 正方形内部是圆圈（包容网关）
        canvas.add(
          new fabric.Rect({
            left: 60,
            top: 15,
            width: 40,
            height: 40,
            fill: "#faad14",
            stroke: "#d99500",
            strokeWidth: 1,
            selectable: false,
            evented: false,
          })
        );

        canvas.add(
          new fabric.Circle({
            radius: 8,
            left: 80,
            top: 35,
            fill: "#fff",
            selectable: false,
            evented: false,
          })
        );
        break;
    }

    canvas.renderAll();
  });
};

const handleDragEnter = (e) => {
  e.preventDefault();
};

const handleDragOver = (e) => {
  e.preventDefault();
};

const handleDragLeave = (e) => {
  e.preventDefault();
};

// 创建元素到画布
const createElementOnCanvas = (tool, left, top, uuid) => {
  switch (tool.type) {
    case "start":
      return new fabric.Circle({
        radius: 30,
        left: left,
        top: top,
        fill: "#52c41a",
        stroke: "#3fad00",
        strokeWidth: 2,
        name: "start",
        selectable: true,
        evented: true,
        uuid,
      });

    case "end":
      return new fabric.Circle({
        radius: 30,
        left: left,
        top: top,
        fill: "#ff4d4f",
        stroke: "#d9363e",
        strokeWidth: 4,
        name: "end",
        selectable: true,
        evented: true,
        uuid,
      });

    case "task":
      return new fabric.Rect({
        left: left,
        top: top,
        width: 120,
        height: 50,
        rx: 15,
        ry: 15,
        fill: "#1890ff",
        stroke: "#0066cc",
        strokeWidth: 2,
        name: "task",
        selectable: true,
        evented: true,
        uuid,
      });

    case "exclusive":
      const exclusive = new fabric.Group(
        [
          new fabric.Rect({
            width: 50,
            height: 50,
            fill: "#faad14",
            stroke: "#d99500",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
          new fabric.Line([-15, -15, 15, 15], {
            stroke: "#fff",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
          new fabric.Line([15, -15, -15, 15], {
            stroke: "#fff",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
        ],
        {
          left: left,
          top: top,
          name: "exclusive",
          selectable: true,
          evented: true,
          uuid,
        }
      );
      return exclusive;

    case "parallel":
      const parallel = new fabric.Group(
        [
          new fabric.Rect({
            width: 50,
            height: 50,
            fill: "#faad14",
            stroke: "#d99500",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
          new fabric.Line([0, -20, 0, 20], {
            stroke: "#fff",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
          new fabric.Line([-20, 0, 20, 0], {
            stroke: "#fff",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
        ],
        {
          left: left,
          top: top,
          name: "parallel",
          selectable: true,
          evented: true,
          uuid,
        }
      );
      return parallel;

    case "arrow":
      // 创建箭头连线
      const arrow = new fabric.Group(
        [
          new fabric.Line([0, 0, 80, 0], {
            stroke: "#1890ff",
            strokeWidth: 2,
            originX: "left",
            originY: "center",
          }),
          new fabric.Triangle({
            left: 80,
            top: 0,
            fill: "#1890ff",
            width: 15,
            height: 15,
            angle: 90,
            originX: "center",
            originY: "center",
          }),
        ],
        {
          left: left,
          top: top,
          name: "arrow",
          selectable: true,
          evented: true,
          uuid,
        }
      );
      return arrow;

    case "inclusive":
      const inclusive = new fabric.Group(
        [
          new fabric.Rect({
            width: 50,
            height: 50,
            fill: "#faad14",
            stroke: "#d99500",
            strokeWidth: 2,
            originX: "center",
            originY: "center",
          }),
          new fabric.Circle({
            radius: 10,
            fill: "#fff",
            originX: "center",
            originY: "center",
          }),
        ],
        {
          left: left,
          top: top,
          name: "inclusive",
          selectable: true,
          evented: true,
          uuid,
        }
      );
      return inclusive;
    default:
      return null;
  }
};

// 删除选中对象
const deleteSelected = () => {
  if (selectedObject.value.length) {
    const removeuuids = selectedObject.value.map((x) => {
      return x.uuid;
    });
    approvalList.value = approvalList.value.filter((x) => {
      return !removeuuids.includes(x.uuid);
    });
  } else {
    const uuid = selectedObject.value.uuid;
    approvalList.value = approvalList.value.filter((x) => {
      return x.uuid !== uuid;
    });
  }

  // 获取当前选中的对象（支持多选）
  const activeObject = mainCanvas.getActiveObject();

  if (activeObject) {
    // 如果是多选对象（Group）
    if (activeObject.type === "activeSelection") {
      // 获取所有选中的对象
      const objectsToRemove = activeObject.getObjects();
      // 逐个删除
      objectsToRemove.forEach((obj) => {
        mainCanvas.remove(obj);
      });
      // 清除选择
      mainCanvas.discardActiveObject();
      selectedObject.value = null;
      mainCanvas.renderAll();
    } else {
      // 单个对象
      mainCanvas.remove(activeObject);
      mainCanvas.discardActiveObject();
      selectedObject.value = null;
      mainCanvas.renderAll();
    }
  } else if (selectedObject.value) {
    mainCanvas.remove(selectedObject.value);
    selectedObject.value = null;
    mainCanvas.renderAll();
  }
};

// 清空画布
const clearCanvas = () => {
  mainCanvas.clear();
  selectedObject.value = null;
  mainCanvas.renderAll();
};

// 初始化主画布
const initMainCanvas = () => {
  mainCanvas = new fabric.Canvas("main-canvas", {
    width: window.innerWidth - 200,
    height: window.innerHeight - 200,
    backgroundColor: "#f0f0f0",
    selection: true,
  });

  // 监听对象选择事件
  mainCanvas.on("selection:created", (options) => {
    setTimeout(() => {
      if (options.selected.length == 1) {
        const uuid = options.selected[0].uuid;
        for (let i = 0; i < approvalList.value.length; i++) {
          if (uuid == approvalList.value[i].uuid) {
            approvalData.value = approvalList.value[i];
          }
        }
      }
    }, 500);
    selectedObject.value = options.selected ? options.selected : null;
  });

  mainCanvas.on("selection:updated", (options) => {
    selectedObject.value = options.selected ? options.selected : null;
  });

  mainCanvas.on("selection:cleared", () => {
    selectedObject.value = null;
  });

  // 监听对象修改事件
  mainCanvas.on("object:modified", (options) => {
    setTimeout(() => {
      if (options.target._objects) {
        // 修改多个
        options.target._objects.forEach((x) => {
          approvalList.value.forEach((y) => {
            if (y.uuid == x.uuid) {
              y.target = x;
            }
          });
        });
      } else {
        // 修改单个
        approvalList.value.forEach((x) => {
          if (x.uuid == options.target.uuid) {
            x.target = options.target;
          }
        });
      }
    }, 500);
  });

  // 监听鼠标点击事件
  mainCanvas.on("mouse:down", (options) => {
    if (options.target) {
      setTimeout(() => {
        const uuid = options.target.uuid;
        for (let i = 0; i < approvalList.value.length; i++) {
          if (uuid == approvalList.value[i].uuid) {
            approvalData.value = approvalList.value[i];
          }
        }
      }, 500);
      selectedObject.value = options.target;
    }
  });
};

// 组件挂载后初始化
onMounted(() => {
  initToolPreviews();
  initMainCanvas();
});
</script>

<style scoped>
.flow-editor-layout {
  height: 100vh;
}

.tools-sider {
  background: #fff;
  border-right: 1px solid #e8e8e8;
  overflow-y: auto;
  max-height: 91vh;
}

.tools-title {
  font-size: 16px;
  font-weight: bold;
  padding: 12px 16px;
  border-bottom: 1px solid #e8e8e8;
}

.tool-item {
  padding: 12px 0px;
  cursor: grab;
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.3s;
  user-select: none;
}

.tool-item:hover {
  background-color: #f0f9ff;
}

.tool-item:active {
  cursor: grabbing;
}

.tool-preview {
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
}

.tool-image {
  width: 180px;
  height: 70px;
  object-fit: contain;
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
  background-color: #fafafa;
}

.tool-label {
  text-align: center;
  margin-top: 8px;
  font-size: 12px;
  color: #333;
}

.main-layout {
  background: #fff;
}

.canvas-content {
  padding: 12px;
  overflow: auto;
}

.canvas-toolbar {
  margin-bottom: 12px;
  padding: 8px;
  background: #fafafa;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toolbar-tips {
  font-size: 12px;
  color: #666;
  font-style: italic;
}

#main-canvas {
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  border: 1px solid #d9d9d9;
}

.config-footer {
  background: #fafafa;
  border-top: 1px solid #e8e8e8;
  padding: 12px;
  height: 300px;
  overflow-y: auto;
}

.config-header {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 12px;
}

.selection-count {
  font-size: 14px;
  color: #1890ff;
  font-weight: normal;
}

.object-info {
  font-size: 14px;
  color: #333;
}

.object-info p {
  margin: 8px 0;
  padding: 4px 0;
  border-bottom: 1px solid #f0f0f0;
}

/* 模态框样式 */
.tab-content {
  padding: 20px 0;
}

.tab-content .ant-form-item {
  margin-bottom: 16px;
}

.tab-content .ant-form-item:last-child {
  margin-bottom: 0;
}

/* 确保模态框内容有足够的空间 */
.ant-modal-body {
  max-height: 500px;
  overflow-y: auto;
}

.approval-list-modal {
  padding: 20px;
}

.search-form {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #fafafa;
  border-radius: 4px;
}
</style>
