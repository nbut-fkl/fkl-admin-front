<script setup lang="ts">
import { ref, h } from "vue";
import { onMounted } from "vue";
import { getTodoList,saveTodo,finishTodo,removeTodo} from "@/api/message";
import { message, Modal } from "ant-design-vue";
import {
  CheckOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from "@ant-design/icons-vue";
import dayjs from "dayjs";
import { getUsersList } from "@/api/users";

const todoList = ref<any[]>([]);
const queryData = ref({
  myCreate: false,
  myReceive: false,
  content: "",
  timeType: null,
  startTime: null,
  endTime: null,
  pageSize: 20,
  pageNum: 1,
});
const total = ref(0);
const loading = ref(false);
const modalVisible = ref(false);
const isEdit = ref(false);
const currentEdit = ref<any>(null);

// 新建/编辑表单
import type { FormInstance } from "ant-design-vue";
const formRef = ref<FormInstance>();
const formData = ref({
  id: null,
  content: "",
  startTime: null,
  endTime: null,
  startNoticeTime: null,
  endNoticeTime: null,
  userIds: [],
});
const formRules = {
  content: [{ required: true, message: "请输入代办内容", trigger: "blur" }],
};

// 用户选择相关
const userOptions = ref<any[]>([]);
const userLoading = ref(false);
const handleUserSearch = async (value: string) => {
  if (!value) {
    userOptions.value = [];
    return;
  }
  userLoading.value = true;
  try {
    const res: any = await getUsersList({
      pageNum: 1,
      pageSize: 20,
      nickName: value,
      filterMySelf: false,
    });
    userOptions.value = res.dataList.map((u: any) => ({
      value: u.id,
      label: u.nickName,
      avatar: u.avatarUrl,
    }));
  } finally {
    userLoading.value = false;
  }
};

const statusMap = [
  { text: "未完成", color: "red" ,key:0},
  { text: "进行中", color: "blue" ,key:1},
  { text: "已完成", color: "green" ,key:2},
  { text: "已结束", color: "gray" ,key:3},
];

const getstatus = (key:any)=>{
    return statusMap.find(item=>item.key === key)
}

const handleTodoList = async () => {
  loading.value = true;
  try {
    const data = await getTodoList(queryData.value);
    total.value = data.total;
    todoList.value = data.dataList;
  } finally {
    loading.value = false;
  }
};

const handleFinish = async (record: any) => {
   await finishTodo(record.id)
   handleTodoList()
   message.success('操作成功')
};
const handleDelete = (record: any) => {
  Modal.confirm({
    title: "确认删除该待办事项吗？",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      await removeTodo(record.id);
      handleTodoList();
      message.success('操作成功')
    },
  });
};
const handleEdit = (record: any) => {
  openEditModal(record);
};
const openCreateModal = () => {
  isEdit.value = false;
  Object.assign(formData.value, {
    content: "",
    startTime: null,
    endTime: null,
    startNoticeTime: null,
    endNoticeTime: null,
    userIds: [],
  });
  modalVisible.value = true;
};
const openEditModal = (record: any) => {
  isEdit.value = true;
  currentEdit.value = record;
  console.log(record);
  Object.assign(formData.value, {
    id: record.id,
    content: record.content,
    startTime:  record.startTime ? dayjs( record.startTime) : null,
    endTime: record.endTime ? dayjs( record.endTime) : null,
    startNoticeTime: record.startNoticeTime ? dayjs(record.startNoticeTime) : null,
    endNoticeTime: record.endNoticeTime ? dayjs(record.endNoticeTime) : null,
    userIds: record.userIds,
  });
  modalVisible.value = true;
};
const closeModal = () => {
  modalVisible.value = false;
};

const handleSubmit = () => {
  const data:any  = {...formData.value}
  if(data.endNoticeTime){
    data.endNoticeTime = dayjs(data.endNoticeTime).format("YYYY-MM-DDTHH:mm:ss")
  }
  if(data.endTime){
    data.endTime = dayjs(data.endTime).format("YYYY-MM-DDTHH:mm:ss");
  }
  if(data.startTime){
    data.startTime = dayjs(data.startTime).format("YYYY-MM-DDTHH:mm:ss");
  }
  if(data.startNoticeTime){
    data.startNoticeTime = dayjs(data.startNoticeTime).format("YYYY-MM-DDTHH:mm:ss");
  }
  formRef.value?.validate().then(async () => {
    await saveTodo(data)
    message.success("保存成功");
    handleTodoList()
    closeModal();
  });
};

onMounted(() => {
  handleTodoList();
});

const columns = [
  { title: "代办内容", dataIndex: "content", key: "content", ellipsis: true },
  { title: "创建用户", key: "createUser", width: 160 },
  { title: "开始时间", dataIndex: "startTime", key: "startTime" },
  { title: "结束时间", dataIndex: "endTime", key: "endTime" },
  { title: "状态", dataIndex: "status", key: "status", width: 90 },
  { title: "操作", key: "action", width: 280 },
];
</script>

<template>
  <div>
    <div
      style="
        margin-bottom: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      "
    >
      <span style="font-size: 18px; font-weight: bold">待办事项</span>
      <a-button type="primary" @click="openCreateModal">
        <template #icon><PlusOutlined /></template>
        新建待办
      </a-button>
    </div>
    <a-table
      :columns="columns"
      :data-source="todoList"
      :loading="loading"
      row-key="id"
      :pagination="{ total: total, pageSize: queryData.pageSize, current: queryData.pageNum, showTotal: (t: any) => `共 ${t} 条` }"
      bordered
    >
      <template #bodyCell="{ column, record, index, text }">
        <template v-if="column.key === 'createUser'">
          <div style="display:flex;align-items:center;gap:8px;">
            <a-avatar :src="record.createUserAvatar" :size="32" />
            <span>{{ record.createUserNickName }}</span>
          </div>
        </template>
        <template v-else-if="column.key === 'startTime'">
          {{ record.startTime ? dayjs(record.startTime).format('YYYY-MM-DD HH:mm:ss') : '-' }}
        </template>
        <template v-else-if="column.key === 'endTime'">
          {{ record.endTime ? dayjs(record.endTime).format('YYYY-MM-DD HH:mm:ss') : '-' }}
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="getstatus(record.status)?.color || 'gray'">
            {{ getstatus(record.status)?.text || '未知' }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <div style="display:flex;gap:8px;">
            <a-button
              type="link"
              size="small"
              @click="handleFinish(record)"
              :disabled="record.status === 2 || record.status === 3"
            >
              <CheckOutlined /> 完成
            </a-button>
            <a-button
              type="link"
              size="small"
              danger
              @click="handleDelete(record)"
            >
              <DeleteOutlined /> 删除
            </a-button>
            <a-button
              type="link"
              size="small"
              @click="handleEdit(record)"
              :disabled="record.status === 2 || record.status === 3"
            >
              <EditOutlined /> 修改
            </a-button>
          </div>
        </template>
      </template>
    </a-table>
    <a-modal
      v-model:open="modalVisible"
      :title="isEdit ? '修改待办' : '新建待办'"
      @cancel="closeModal"
      :footer="null"
      width="700px"
    >
      <a-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
        @submit.prevent
      >
        <a-form-item label="选择用户" name="userIds">
          <a-select
            v-if="!isEdit"
            v-model:value="formData.userIds"
            mode="multiple"
            show-search
            :options="userOptions"
            :loading="userLoading"
            placeholder="请输入昵称搜索用户"
            style="width: 100%"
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
        <a-form-item label="代办内容" name="content" required>
          <a-textarea
            v-model:value="formData.content"
            placeholder="请输入代办内容"
            :rows="3"
          />
        </a-form-item>
        <a-form-item label="开始时间" name="startTime">
          <a-date-picker
            v-model:value="formData.startTime"
            show-time
            style="width: 100%"
            placeholder="请选择开始时间"
          />
        </a-form-item>
        <a-form-item label="结束时间" name="endTime">
          <a-date-picker
            v-model:value="formData.endTime"
            show-time
            style="width: 100%"
            placeholder="请选择结束时间"
          />
        </a-form-item>
        <a-form-item label="提醒开始时间" name="startNoticeTime">
          <a-date-picker
            v-model:value="formData.startNoticeTime"
            show-time
            style="width: 100%"
            placeholder="请选择提醒开始时间"
          />
        </a-form-item>
        <a-form-item label="提醒结束时间" name="endNoticeTime">
          <a-date-picker
            v-model:value="formData.endNoticeTime"
            show-time
            style="width: 100%"
            placeholder="请选择提醒结束时间"
          />
        </a-form-item>
        <a-form-item :wrapper-col="{ offset: 6, span: 16 }">
          <a-button type="primary" @click="handleSubmit">{{
            isEdit ? "提交修改" : "提交"
          }}</a-button>
          <a-button style="margin-left: 12px" @click="closeModal"
            >取消</a-button
          >
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped></style>
