<script setup lang="ts">
import { ref, computed } from "vue";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { onMounted } from "vue";
import { useUserStore } from "@/stores/users";
import { message } from "ant-design-vue";
import { getUsersList } from "@/api/users";
import {
  createLeave,
  getLeaveList,
  getHighlightedDiagram,
  getLeaveLogList,
  cancelLeave,
  removeLeave,
} from "@/api/leave";
import { Modal } from "ant-design-vue";

const userStore = useUserStore();
const visible = ref(false);
const fileList: any = ref([]);
const uploadList: any = ref([]);
const headers = ref({});
const formRef = ref();
const userOptions = ref([]);
const userLoading = ref(false);
const formState = ref<{
  range: [Dayjs, Dayjs] | null;
  reason: string;
  approver: string | null;
  attachments: any[];
}>({
  range: null,
  reason: "",
  approver: null,
  attachments: [],
});
const total = ref(0);
const leaveList: any = ref([]);
const queryData = ref({
  pageNum: 1,
  pageSize: 10,
  startTime: null,
  endTime: null,
});
const leaveLogList: any = ref([]);
const submitLoading = ref(false);

const rules = {
  range: [
    { required: true, message: "请选择请假时间", type: "array" },
    {
      validator: (_: any, value: any) => value && value[0] && value[1],
      message: "请选择请假时间",
    },
  ],
  approver: [{ required: true, message: "请选择审批人", type: "string" }],
};

const showModal = () => {
  // 清空表单
  formState.value = {
    range: null,
    reason: "",
    approver: null,
    attachments: [],
  };
  fileList.value = [];
  uploadList.value = [];
  visible.value = true;
};

const handleOk = async () => {
  if (!formState.value.approver) {
    message.error("请选择审批人");
    return;
  }
  submitLoading.value = true;
  try {
    const data = {
      userId: formState.value.approver,
      reason: formState.value.reason,
      attachment: uploadList.value,
      startTime: formState.value.range
        ? dayjs(formState.value.range[0]).format('YYYY-MM-DD HH:mm:ss')
        : null,
      endTime: formState.value.range
        ? dayjs(formState.value.range[1]).format('YYYY-MM-DD HH:mm:ss')
        : null,
    };
    await createLeave(data);
    handleList();
    visible.value = false;
  } finally {
    submitLoading.value = false;
  }
};

const totalHours: any = computed(() => {
  if (!formState.value.range) {
    return 0;
  }
  let [start, end] = formState.value.range;
  if (!start || !end) {
    return 0;
  }
  // 转成 dayjs 对象
  const startDay = dayjs(start);
  const endDay = dayjs(end);
  let hours = 0;
  let current = startDay.clone();
  // just calculate working days
  while (current.isBefore(endDay, "day")) {
    // 0 is Sunday, 6 is Saturday
    if (current.day() !== 0 && current.day() !== 6) {
      hours += 8;
    }
    current = current.add(1, "day");
  }
  if (startDay.isSame(endDay, "day")) {
    if (startDay.day() !== 0 && startDay.day() !== 6) {
      const startHour = Math.max(startDay.hour() + startDay.minute() / 60, 8.5);
      const endHour = Math.min(endDay.hour() + endDay.minute() / 60, 17.5);
      let dayHours = endHour - startHour;
      if (startHour < 12 && endHour > 13) {
        dayHours -= 1; // 1 hour lunch break
      }
      hours += Math.max(0, dayHours);
    }
  } else {
    if (endDay.day() !== 0 && endDay.day() !== 6) {
      const endHour = Math.min(endDay.hour() + endDay.minute() / 60, 17.5);
      let dayHours = endHour - 8.5;
      if (endHour > 13) {
        dayHours -= 1;
      }
      hours += Math.max(0, dayHours);
    }
  }
  return hours.toFixed(1);
});

const handleUpload = (info: any) => {
  if (info.file.status) {
    const result = info.file.response;
    if (info.file.status == "removed") {
      uploadList.value = uploadList.value.filter(
        (item: any) => item.fileName != result.data.fileName
      );
    } else if (info.file.status == "done") {
      if (result.code == 200) {
        uploadList.value.push(result.data);
        message.success("上传成功");
      } else {
        message.error("上传失败");
      }
    }
  }
};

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
      filterMySelf: true,
      role: totalHours.value < 27 ? "team_leader" : "manager",
    });
    userOptions.value = res.dataList.map((u: any) => ({
      value: String(u.id), // 强制转成字符串
      label: u.nickName,
      avatar: u.avatarUrl,
    }));
  } finally {
    userLoading.value = false;
  }
};

const handleList = async () => {
  const data = await getLeaveList(queryData.value);
  total.value = data.total;
  leaveList.value = data.dataList;
};

const columns = [
  { title: "请假原因", dataIndex: "reason" },
  { title: "开始时间", dataIndex: "startTime", width: 200 },
  { title: "结束时间", dataIndex: "endTime", width: 200 },
  { title: "状态", dataIndex: "status", width: 200 },
  { title: "操作", dataIndex: "action", width: 200 },
];

const detailVisible = ref(false);
const detailRecord = ref<any>(null);
const detailDiagramUrl = ref<string | null>(null);

const showDetail = async (record: any) => {
  const fileUrl = await getHighlightedDiagram(record.processInstanceId);
  leaveLogList.value = await getLeaveLogList(record.id);
  detailRecord.value = record;
  detailDiagramUrl.value = fileUrl;
  detailVisible.value = true;
};

const onCancel = (record: any) => {
  Modal.confirm({
    title: "确认取消申请？",
    content: "取消后将无法恢复，是否继续？",
    okText: "确认",
    cancelText: "取消",
    async onOk() {
      await cancelLeave(record.id);
      handleList()
      message.success("操作成功");
    },
  });
};

const onDelete = (record: any) => {
  Modal.confirm({
    title: "确认删除申请？",
    content: "删除后将无法恢复，是否继续？",
    okText: "确认",
    cancelText: "取消",
    async onOk() {
      await removeLeave(record.id);
      handleList()
      message.success("删除成功");
    },
  });
};

onMounted(() => {
  handleList();
  headers.value = {
    Satoken: userStore.token,
  };
});
</script>

<template>
  <div>
    <a-button type="primary" @click="showModal">创建申请</a-button>
    <a-modal
      okText="确定"
      cancelText="取消"
      v-model:open="visible"
      title="请假申请"
      @ok="handleOk"
      :confirmLoading="submitLoading"
    >
      <a-form :model="formState" :rules="rules" ref="formRef" layout="vertical">
        <a-form-item label="请假时间" name="range">
          <a-range-picker
            v-model:value="formState.range"
            show-time
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
            :placeholder="['开始时间', '结束时间']"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="总时长"> {{ totalHours }} 小时 </a-form-item>
        <a-form-item label="审批人" name="approver">
          <a-select
            v-model:value="formState.approver"
            show-search
            placeholder="搜索选择审批人"
            :options="userOptions"
            :loading="userLoading"
            @search="handleUserSearch"
            :disabled="!formState.range"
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
          <div v-if="totalHours">
            <div v-if="totalHours < 27">小组组长审核</div>
            <div v-else>部门经理审核</div>
          </div>
        </a-form-item>
        <a-form-item label="请假原因">
          <a-textarea
            v-model:value="formState.reason"
            :rows="4"
            placeholder="请输入请假原因"
          />
        </a-form-item>
        <a-form-item label="附件">
          <a-upload
            v-model:file-list="fileList"
            name="file"
            action="/api/v1/common/upload"
            :headers="headers"
            @change="handleUpload"
            :multiple="true"
          >
            <a-button>
              <upload-outlined></upload-outlined>
              上传附件
            </a-button>
          </a-upload>
        </a-form-item>
      </a-form>
    </a-modal>
    <a-table
      :data-source="leaveList"
      :columns="columns"
      row-key="id"
      :pagination="false"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'action'">
          <div style="display: flex; gap: 8px">
            <a-button type="link" size="small" @click="showDetail(record)"
              >详情</a-button
            >
            <a-button
              v-if="record.status === '已结束'"
              type="link"
              size="small"
              danger
              style="color: #ff4d4f"
              @click="onDelete(record)"
            >
              删除
            </a-button>
            <a-button
              v-else
              type="link"
              size="small"
              style="color: #faad14"
              @click="onCancel(record)"
            >
              取消
            </a-button>
          </div>
        </template>
      </template>
    </a-table>
    <a-modal
      v-model:open="detailVisible"
      title="请假流程详情"
      :footer="null"
      width="80%"
      style="margin-top: -4%"
    >
      <div
        v-if="detailDiagramUrl"
        style="text-align: center; margin-bottom: 24px"
      >
        <a-image
          :src="detailDiagramUrl"
          alt="流程图"
          style="
            max-width: 100%;
            max-height: 400px;
            background: transparent;
            border: 1px solid #f0f0f0;
            border-radius: 8px;
            box-shadow: 0 2px 8px #0001;
          "
          :preview="true"
        />
      </div>
      <div style="display: flex">
        <div style="flex: 1">
          <p><b>请假原因：</b>{{ detailRecord.reason }}</p>
          <p><b>开始时间：</b>{{ detailRecord.startTime }}</p>
          <p><b>结束时间：</b>{{ detailRecord.endTime }}</p>
          <p><b>状态：</b>{{ detailRecord.status }}</p>
          <p v-if="detailRecord.totalHours !== undefined">
            <b>总时长：</b>{{ detailRecord.totalHours }} 小时
          </p>
          <div v-if="detailRecord.attachment && detailRecord.attachment.length">
            <b>附件：</b>
            <div>
              <a
                v-for="file in detailRecord.attachment"
                :key="file.fileName"
                :href="file.fileUrl"
                target="_blank"
                style="margin-right: 8px"
              >
                {{ file.originalName }}
              </a>
            </div>
          </div>
        </div>
        <div style="flex: 1">
          <a-timeline>
            <a-timeline-item v-for="log in leaveLogList" :key="log.id">
              <div style="margin-bottom: 4px">
                <b>{{ log.nickName }}</b>
                <span style="margin-left: 12px">
                  <a-tag
                    :color="
                      log.status === 0
                        ? 'default'
                        : log.status === 1
                        ? 'green'
                        : 'red'
                    "
                  >
                    {{
                      log.status === 0
                        ? "待审核"
                        : log.status === 1
                        ? "通过"
                        : "拒绝"
                    }}
                  </a-tag>
                </span>
              </div>
              <div v-if="log.reason" style="margin-bottom: 4px">
                <b>原因：</b>{{ log.reason }}
              </div>
              <div
                v-if="log.attachment && log.attachment.length"
                style="margin-bottom: 4px"
              >
                <b>附件：</b>
                <span
                  v-for="file in log.attachment"
                  :key="file.fileName"
                  style="margin-right: 8px"
                >
                  <a :href="file.fileUrl" target="_blank">{{
                    file.originalName
                  }}</a>
                </span>
              </div>
              <div style="color: #888; font-size: 12px">
                {{ log.createTime }}
              </div>
            </a-timeline-item>
          </a-timeline>
        </div>
      </div>
    </a-modal>
  </div>
</template>
