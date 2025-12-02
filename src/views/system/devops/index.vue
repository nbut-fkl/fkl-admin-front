<script setup lang="ts">
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import {
  listTemplate,
  searchBranch,
  detailTemplate,
} from "@/api/devopsTemplate";
import { message, Modal } from "ant-design-vue";
import { removeTemplate, cacheBranch } from "@/api/devopsTemplate";
import { onMounted, onBeforeUnmount } from "vue";
import { getUsersList } from "@/api/users";
import { getRolesList } from "@/api/roles";
import {
  savePipeline,
  listPipeline,
  deletePipeline,
  copyPipeline,
  mergeConflict,
  manualAuthentication,
} from "@/api/devopsPipeline";
import {
  PlayCircleOutlined,
  DownOutlined,
  CopyOutlined,
  DeleteOutlined,
} from "@ant-design/icons-vue";
import { useUserStore } from "@/stores/users";

const userStore = useUserStore();
const router = useRouter();
const showModal = ref(false);
const showCreateModal = ref(false);
const showRunModal = ref(false);
const runFormRef: any = ref();
const runForm: any = ref({
  remark: "",
});
const runLoading = ref(false);
const currentRecord: any = ref(null);

const runRules: any = {
  remark: [
    { max: 200, message: "备注最多200个字符", trigger: ["blur", "change"] },
  ],
};

const templateQuery = ref({
  name: "",
  pageNum: 1,
  pageSize: 10,
});
const templateTotal = ref(0);
const templateList: any = ref([]);
const loading = ref(false);
const createLoading = ref(false);

const createFormRef: any = ref();
const createForm: any = ref({
  id: null,
  templateId: null,
  name: "",
  remark: "",
  permissionList: {
    roleIds: [],
    userIds: [],
  },
});
const createRules: any = {
  name: [
    {
      required: true,
      message: "请输入流水线名称",
      trigger: ["blur", "change"],
    },
    {
      min: 1,
      max: 50,
      message: "名称长度需在1-50个字符内",
      trigger: ["blur", "change"],
    },
  ],
  remark: [
    { max: 200, message: "备注最多200个字符", trigger: ["blur", "change"] },
  ],
};

const showPipelineModal = async () => {
  showModal.value = true;
  await loadTemplateList();
};

const loadTemplateList = async () => {
  loading.value = true;
  try {
    const data = await listTemplate(templateQuery.value);
    templateTotal.value = data.total;
    templateList.value = data.dataList;
  } catch (error) {
    console.error("加载模板列表失败:", error);
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  templateQuery.value.pageNum = 1;
  loadTemplateList();
};

const handlePageChange = (page: number, pageSize: number) => {
  templateQuery.value.pageNum = page;
  templateQuery.value.pageSize = pageSize;
  loadTemplateList();
};

const handleCreateTemplate = () => {
  router.push("/tools/devopsTemplate");
};

const templateDetail = (id: any) => {
  router.push("/tools/devopsTemplate?id=" + id);
};

const templateremove = (id: any) => {
  Modal.confirm({
    title: "确定要删除吗？",
    okText: "确定",
    cancelText: "取消",
    content: "删除后无法恢复",
    onOk: async () => {
      await removeTemplate(id);
      message.success("删除成功");
      loadTemplateList();
    },
  });
};

const getUserList = async () => {
  const res: any = await getUsersList({
    pageNum: 1,
    pageSize: 500,
    filterMySelf: false,
  });

  addUserOptions.value = res.dataList.map((u: any) => {
    return {
      value: u.id,
      label: u.nickName,
      avatar: u.avatarUrl,
    };
  });
};
const getRoleList = async () => {
  rolesList.value = await getRolesList({});
};

const addUserOptions = ref([]);
const rolesList = ref([]);
const roleOptions = computed(() => {
  return (rolesList.value || []).map((r: any) => ({
    value: r.id,
    label: r.roleName,
  }));
});
const selectTemplate = async (id: any) => {
  createForm.value.templateId = id;
  showModal.value = false;
  showCreateModal.value = true;
  getUserList();
  getRoleList();
};

const submitCreatePipeline = async () => {
  if (!createFormRef.value) return;
  try {
    await createFormRef.value.validate();
  } catch (e) {
    return;
  }
  createLoading.value = true;
  try {
    await savePipeline(createForm.value);
    message.success("创建成功");
    getPipelineList();
    showCreateModal.value = false;
  } catch (error) {
    console.error(error);
  } finally {
    createLoading.value = false;
  }
};

// -----------------------------------------------------------流水线列表-----------------------------------------------------------
const pipleineList = ref([]);
const pipleTotal = ref(0);
const pipelineQuery = ref({
  pageSize: 10,
  pageNum: 1,
  name: "",
});
const pipelineLoading = ref(false);

const pipelineColumns = [
  {
    title: "名称",
    dataIndex: "name",
    key: "name",
    width: 140,
  },
  {
    title: "运行次数",
    dataIndex: "runInfo",
    key: "runInfo",
    width: 130,
  },
  {
    title: "最近运行阶段",
    dataIndex: "stage",
    key: "stage",
    width: 220,
  },
  {
    title: "运行用户",
    dataIndex: "runUser",
    key: "runUser",
    width: 120,
  },
  {
    title: "运行时间",
    dataIndex: "runTime",
    key: "runTime",
    width: 120,
  },
  {
    title: "操作",
    key: "action",
    width: 100,
    fixed: "right",
  },
];

const getPipelineList = async () => {
  pipelineLoading.value = true;
  try {
    const data = await listPipeline(pipelineQuery.value);
    if (data && data.dataList) {
      pipleineList.value = data.dataList;
      pipleTotal.value = data.total;
    }
    if (mySocket.value) {
      // TODO：重置舰艇的流水线
    } else {
      initWebsocket();
    }
  } catch (error) {
    pipleineList.value = [];
    pipleTotal.value = 0;
  } finally {
    pipelineLoading.value = false;
  }
};

const handlePipelinePageChange = (page: number, pageSize: number) => {
  pipelineQuery.value.pageNum = page;
  pipelineQuery.value.pageSize = pageSize;
  getPipelineList();
};

const handleRunPipeline = async (record: any) => {
  if (record.running) return;
  // 设置当前记录和显示运行弹窗
  currentRecord.value = record;
  if (record.branchMerge) {
    if (!record.branchMergeList) {
      record.branchMergeList = [];
    }
    branchData.value = record.branchMergeList.map((x: any) => {
      return {
        branchName: x,
        status: 1,
      };
    });
  }
  showRunModal.value = true;
};

const handleRunConfirm = async () => {
  if (!currentRecord.value) return;

  try {
    await runFormRef.value.validate();
    runLoading.value = true;
    currentRecord.value.running = true;
    if (mySocket.value) {
      mySocket.value.send(
        JSON.stringify({
          type: 2,
          data: {
            id: currentRecord.value.id,
            remark: runForm.value.remark,
            branchList: branchData.value.map((x: any) => {
              return x.branchName;
            }),
          },
          token: userStore.token,
        })
      );
    } else {
      message.error("请先连接到服务器");
      runLoading.value = false;
      return;
    }
    message.success("流水线运行成功");
    showRunModal.value = false;
    runForm.value.remark = "";
    currentRecord.value.running = false;
  } catch (error) {
    message.error("运行失败，请重试");
    currentRecord.value.running = false;
  }
  runLoading.value = false;
};

const handleRunCancel = () => {
  showRunModal.value = false;
  runForm.value.remark = "";
  currentRecord.value = null;
};

const handleCopyPipeline = async (record: any) => {
  await copyPipeline(record.id);
  message.success("复制成功");
  getPipelineList();
};

const handleDeletePipeline = (record: any) => {
  Modal.confirm({
    title: "确定要删除吗？",
    okText: "确定",
    cancelText: "取消",
    content: "删除后无法恢复",
    onOk: async () => {
      try {
        await deletePipeline(record.id);
        message.success("删除成功");
        getPipelineList();
      } catch (error) {
        console.error(error);
      }
    },
  });
};

const handleEditPipeline = (record: any) => {
  createForm.value.id = record.id;
  createForm.value.templateId = record.templateId;
  createForm.value.name = record.name;
  createForm.value.remark = record.remark;
  createForm.value.permissionList.roleIds = record.permission.roleIds;
  createForm.value.permissionList.userIds = record.permission.userIds;

  showModal.value = false;
  showCreateModal.value = true;
  getUserList();
  getRoleList();
};

const mySocket: any = ref(null);
const initWebsocket = () => {
  mySocket.value = new WebSocket(
    "ws://127.0.0.1:8000/api/v1/websocket/devops/" +
      userStore.token +
      "?ids=" +
      pipleineList.value
        .map((x: any) => {
          return x.id;
        })
        .join(",")
  );
  mySocket.value.onmessage = (e: any) => {
    const response = JSON.parse(e.data);
    const data = JSON.parse(response.data);
    if (response.type == 1) {
      pipleineList.value.forEach((x: any) => {
        if (x.id == response.pipelineId) {
          x.lastRunStep = data;
        }
      });
    }
  };
  mySocket.value.onopen = (e: any) => {
    console.log("连接成功");
  };
  mySocket.value.onerror = (e: any) => {
    console.log(e);
  };
  mySocket.value.onclose = (e: any) => {
    console.log("断开连接");
  };
};

const branchColumns = [
  {
    title: "分支",
    dataIndex: "branchName",
    key: "branchName",
  },
  {
    title: "状态",
    dataIndex: "status",
    key: "status",
    width: 120,
  },
  {
    title: "操作",
    dataIndex: "action",
    key: "action",
    width: 200,
    fixed: "right",
  },
];
const branchData: any = ref([]);
const showRunBranchModal = ref(false);
const branchSearchResults = ref([]);
const branchSearchValue: any = ref("");
const pipelineTemplateData: any = ref({});
const showRunBranch = async () => {
  showRunBranchModal.value = true;
  pipelineTemplateData.value = await detailTemplate(
    currentRecord.value.templateId
  );
  branchSearchResults.value = [];
  const data = pipelineTemplateData.value.templateData[0].data;
  await cacheBranch({
    gitAddress: data.address,
    gitUsername: data.username,
    gitPassword: data.password,
  });
};
// 搜索分支
const searchBranches = async (value: string) => {
  const data: any = pipelineTemplateData.value.templateData[0].data;
  if (!data.address || !data.username || !data.password) {
    message.warning("请先配置流水线源");
    return;
  }
  if (!value) {
    branchSearchResults.value = [];
    return;
  }

  branchSearchResults.value = await searchBranch({
    keyword: value,
    gitAddress: data.address,
    gitUsername: data.username,
    gitPassword: data.password,
  });
  const currentBranchNameList = branchData.value.map((x: any) => {
    return x.branchName;
  });
  branchSearchResults.value = branchSearchResults.value.filter((x: any) => {
    return !currentBranchNameList.includes(x);
  });
};
const handleRunBranchConfirm = () => {
  branchData.value.push({
    branchName: branchSearchValue.value,
    status: 0,
  });
  showRunBranchModal.value = false;
  branchSearchValue.value = "";
};
const handleRunBranchCancel = () => {
  branchSearchResults.value = [];
};
const removeBranch = (record: any) => {
  branchData.value = branchData.value.filter((x: any) => {
    return x.branchName != record.branchName;
  });
};

const mergeConflictFlag = ref(false);
const mergeConfilictSteps: any = ref([]);
const mergeConflictLastRunStep: any = ref(null);
const handleMergeConflict = (record: any) => {
  mergeConflictFlag.value = true;
  const lastRunStep = record.lastRunStep;
  mergeConflictLastRunStep.value = lastRunStep;
  console.log(mergeConflictLastRunStep.value);
  let data: any = null;
  lastRunStep.forEach((x: any) => {
    if (x.status == 5) {
      data = x;
    }
  });
  if (data) {
    mergeConfilictSteps.value = [
      {
        title: "拉取分支代码",
        description: data.gitPush,
      },
      {
        title: "合并分支代码",
        description: data.gitMerge,
      },
    ];
  } else {
    message.error("没有可合并的分支");
  }
};
const mergeConflictHandle = async () => {
  await mergeConflict(
    mergeConflictLastRunStep.value.pipelineId,
    mergeConflictLastRunStep.value.pipelineLogId
  );
  mergeConflictFlag.value = false;
};

const manualAuthenticationFlag = ref(false);
const manualAuthenticationTitle = ref("");
const manualAuthenticationData: any = ref({
  pipelineId: null,
  pipelineLogId: null,
  remark: "",
  devopsTemplateDataUUID: "",
  order: null,
});
const showManualAuthentication = (record: any, item: any) => {
  console.log(record, item);
  manualAuthenticationFlag.value = true;
  manualAuthenticationData.value = {
    pipelineId: record.id,
    pipelineLogId: item.pipelineLogId,
    remark: "",
    devopsTemplateDataUUID: item.devopsTemplateDataUUID,
    auth: true,
    order: item.order,
  };
  manualAuthenticationTitle.value = item.taskName;
};

const handleManualAuthentication = async () => {
  await manualAuthentication(manualAuthenticationData.value);
  manualAuthenticationFlag.value = false;
  message.success("操作成功");
};

const toDetailPipeline = (id:any)=>{
  router.push("/tools/devopsDetail?id=" + id);
}

onMounted(() => {
  getPipelineList();
});

onBeforeUnmount(() => {
  if (mySocket.value) {
    mySocket.value.close();
  }
});
</script>

<template>
  <div class="devops-layout">
    <!-- 上方公共栏 -->
    <header class="header-bar">
      <div class="header-content">
        <h1>运维管理</h1>
        <a-button type="primary" @click="showPipelineModal"
          >新建流水线</a-button
        >
      </div>
    </header>

    <!-- 下方主要内容区域 -->
    <main class="main-content">
      <!-- 流水线列表表格 -->
      <div style="margin-top: 10px" class="table-section">
        <a-table
          style="height: 62vh"
          :columns="pipelineColumns"
          :data-source="pipleineList"
          :loading="pipelineLoading"
          :pagination="false"
          row-key="id"
          size="middle"
        >
          <!-- 名称列 -->
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              <div class="pipeline-name">
                <a-button @click="toDetailPipeline(record.id)" type="link">{{ record.name }}</a-button>
              </div>
            </template>

            <!-- 运行次数和结果列 -->
            <template v-else-if="column.key === 'runInfo'">
              <div style="display: flex" class="run-info">
                <div class="run-count">
                  <PlayCircleOutlined class="run-icon" />
                  运行 {{ record.runNumber || 0 }} 次
                </div>
                <div style="margin-left: 5px" class="run-result">
                  <a-tag
                    :color="
                      record.runResult
                        ? 'success'
                        : record.runResult === false
                        ? 'error'
                        : 'default'
                    "
                  >
                    {{
                      record.runResult
                        ? "成功"
                        : record.runResult === false
                        ? "失败"
                        : "未运行"
                    }}
                  </a-tag>
                </div>
              </div>
            </template>

            <!-- 运行阶段列 -->
            <template v-else-if="column.key === 'stage'">
              <div v-if="!record.backAction" class="stage-info">
                <div
                  style="width: 80px"
                  v-for="(step, index) in record.lastRunStep"
                  :key="index"
                >
                  <a-tooltip placement="top">
                    <template #title>
                      <span>{{ step.name }}</span>
                    </template>
                    <div
                      style="
                        width: 60px;
                        overflow-x: hidden;
                        text-overflow: ellipsis;
                        text-wrap: noWrap;
                      "
                    >
                      {{ step.name }}
                    </div>
                  </a-tooltip>
                  <div
                    style="
                      width: 100%;
                      border-top: 1px solid #ccc;
                      position: relative;
                      margin-top: 10px;
                      display: flex;
                    "
                  >
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <a-tooltip v-if="step.status == 0" placement="top">
                      <template #title>
                        <span>运行中</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: blue;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 1" placement="top">
                      <template #title>
                        <span>运行成功</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: green;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 2" placement="top">
                      <template #title>
                        <span>运行失败</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: red;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 3" placement="top">
                      <template #title>
                        <span>取消</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: #999;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 4" placement="top">
                      <template #title>
                        <span>等待中</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: orange;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 5" placement="top">
                      <template #title>
                        <div>
                          <span>分支冲突</span>
                          <div
                            @click="handleMergeConflict(record)"
                            style="
                              color: red;
                              margin-top: 10px;
                              cursor: pointer;
                            "
                          >
                            解决合并冲突
                          </div>
                        </div>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: orange;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 6" placement="top">
                      <template #title>
                        <div>
                          <span>人工认证</span>
                        </div>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: orange;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                  </div>
                </div>
              </div>
              <div v-else class="stage-info">
                <div
                  style="width: 80px"
                  v-for="(step, index) in record.logDetail"
                  :key="index"
                >
                  <a-tooltip placement="top">
                    <template #title>
                      <span>回滚部署</span>
                    </template>
                    <div
                      style="
                        width: 60px;
                        overflow-x: hidden;
                        text-overflow: ellipsis;
                        text-wrap: noWrap;
                      "
                    >
                      回滚部署
                    </div>
                  </a-tooltip>
                  <div
                    style="
                      width: 100%;
                      border-top: 1px solid #ccc;
                      position: relative;
                      margin-top: 10px;
                      display: flex;
                    "
                  >
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <a-tooltip v-if="step.status == 1" placement="top">
                      <template #title>
                        <span>运行成功</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: green;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 2" placement="top">
                      <template #title>
                        <span>运行失败</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: red;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                  </div>
                </div>
              </div>
            </template>

            <!-- 运行用户列 -->
            <template v-else-if="column.key === 'runUser'">
              <div class="user-info" v-if="record.runUserNickName">
                <a-avatar
                  :src="record.runUserAvatarUrl"
                  :size="20"
                  class="user-avatar"
                >
                  {{ record.runUserNickName.charAt(0) }}
                </a-avatar>
                <span class="user-name">{{ record.runUserNickName }}</span>
              </div>
              <span v-else class="no-user">-</span>
            </template>
            
            <!-- 运行时间列 -->
            <template v-else-if="column.key === 'runTime'">
              <div class="time-info">
                {{ record.lastRunTime ? record.lastRunTime : "-" }}
              </div>
            </template>

            <!-- 操作列 -->
            <template v-else-if="column.key === 'action'">
              <div class="action-buttons">
                <a-button
                  type="primary"
                  size="small"
                  @click="handleRunPipeline(record)"
                  :loading="record.running"
                >
                  <PlayCircleOutlined />
                  运行
                </a-button>
                <a-dropdown>
                  <a-button size="small">
                    更多
                    <DownOutlined />
                  </a-button>
                  <template #overlay>
                    <a-menu>
                      <a-menu-item @click="handleCopyPipeline(record)">
                        <CopyOutlined />
                        复制流水线
                      </a-menu-item>
                      <a-menu-item @click="handleDeletePipeline(record)" danger>
                        <DeleteOutlined />
                        删除
                      </a-menu-item>
                      <a-menu-item @click="handleEditPipeline(record)">
                        <EditOutlined />
                        编辑
                      </a-menu-item>
                      <a-menu-item
                        @click="showManualAuthentication(record, item)"
                        v-for="item in (record.lastRunStep.filter((x:any)=>{return x.status == 6}).length > 0 ? record.lastRunStep.filter((x:any)=>{return x.status == 6})[0].manualAuthenticationList.filter((x:any)=>{return x.status == 0}).length > 0 ? record.lastRunStep.filter((x:any)=>{return x.status == 6})[0].manualAuthenticationList.filter((x:any)=>{return x.status == 0 && x.authUserIds.includes(parseInt(userStore.userId))}) : [] : []) "
                      >
                        {{ item.taskName }}
                      </a-menu-item>
                    </a-menu>
                  </template>
                </a-dropdown>
              </div>
            </template>
          </template>
        </a-table>

        <!-- 分页 -->
        <div class="pagination-wrapper">
          <a-pagination
            v-model:current="pipelineQuery.pageNum"
            v-model:page-size="pipelineQuery.pageSize"
            :total="pipleTotal"
            :show-size-changer="true"
            :show-quick-jumper="true"
            :show-total="(total: any, range: any) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`"
            @change="handlePipelinePageChange"
            @show-size-change="handlePipelinePageChange"
          />
        </div>
      </div>
    </main>

    <a-modal
      v-model:open="showModal"
      title="选择流水线模板"
      :footer="null"
      width="90vw"
    >
      <div class="modal-content">
        <!-- 搜索区域 -->
        <div class="search-area">
          <a-row :gutter="16" align="middle">
            <a-col :span="6">
              <a-input
                v-model:value="templateQuery.name"
                placeholder="请输入模板名称"
                allow-clear
                @press-enter="handleSearch"
              />
            </a-col>
            <a-col :span="4">
              <a-button type="primary" @click="handleSearch" :loading="loading">
                搜索
              </a-button>
            </a-col>
          </a-row>
        </div>

        <!-- 模板列表区域 -->
        <div class="template-list">
          <a-spin :spinning="loading">
            <a-row :gutter="[16, 16]">
              <a-col
                :span="6"
                v-for="template in templateList"
                :key="template.id"
              >
                <a-card hoverable class="template-card">
                  <template #cover>
                    <div class="flow-chart-container">
                      <a-image
                        :src="template.flowChart"
                        :alt="template.templateName"
                        class="flow-chart-img"
                      />
                    </div>
                  </template>
                  <a-card-meta :title="template.templateName">
                    <template #description>
                      <div class="template-info">
                        <p class="user-info">
                          创建: {{ template.createNickName }}
                        </p>
                        <p class="user-info">
                          修改: {{ template.updateNickName }}
                        </p>
                      </div>
                    </template>
                  </a-card-meta>
                  <div class="card-actions">
                    <a-button
                      type="primary"
                      size="small"
                      @click="selectTemplate(template.id)"
                      >选择模板</a-button
                    >
                    <a-button size="small" @click="templateDetail(template.id)"
                      >模板详情</a-button
                    >
                    <a-button
                      danger
                      size="small"
                      @click="templateremove(template.id)"
                      >删除模板</a-button
                    >
                  </div>
                </a-card>
              </a-col>
            </a-row>
          </a-spin>
        </div>

        <!-- 分页区域 -->
        <div class="pagination-area" v-if="templateTotal > 0">
          <a-pagination
            v-model:current="templateQuery.pageNum"
            v-model:page-size="templateQuery.pageSize"
            :total="templateTotal"
            :show-size-changer="true"
            :show-quick-jumper="true"
            :show-total="(total:any, range:any) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`"
            @change="handlePageChange"
            @show-size-change="handlePageChange"
          />
        </div>

        <!-- 创建模板按钮 -->
        <div class="create-template">
          <a-button type="link" @click="handleCreateTemplate"
            >创建流水线模板</a-button
          >
        </div>
      </div>
    </a-modal>

    <!-- 创建流水线弹窗 -->
    <a-modal
      v-model:open="showCreateModal"
      :title="createForm.id ? '编辑流水线' : '创建流水线'"
      :confirm-loading="createLoading"
      okText="确定"
      cancelText="取消"
      @ok="submitCreatePipeline"
      @cancel="() => (showCreateModal = false)"
    >
      <a-form
        ref="createFormRef"
        :model="createForm"
        :rules="createRules"
        layout="vertical"
      >
        <a-form-item label="流水线名称" name="name" required>
          <a-input
            v-model:value="createForm.name"
            placeholder="请输入流水线名称"
          />
        </a-form-item>
        <a-form-item label="流水线备注" name="remark">
          <a-textarea
            v-model:value="createForm.remark"
            :rows="4"
            placeholder="选填，最多200字"
          />
        </a-form-item>
        <a-form-item label="授权角色">
          <a-select
            v-model:value="createForm.permissionList.roleIds"
            :options="roleOptions"
            mode="multiple"
            allow-clear
            placeholder="请选择角色"
          />
        </a-form-item>
        <a-form-item label="授权用户">
          <a-select
            v-model:value="createForm.permissionList.userIds"
            :options="addUserOptions"
            mode="multiple"
            allow-clear
            placeholder="请选择用户"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 运行流水线弹窗 -->
    <a-modal
      v-model:open="showRunModal"
      title="运行流水线"
      :confirm-loading="runLoading"
      okText="确定"
      cancelText="取消"
      @ok="handleRunConfirm"
      @cancel="handleRunCancel"
      width="60vw"
    >
      <a-form
        ref="runFormRef"
        :model="runForm"
        :rules="runRules"
        layout="vertical"
      >
        <a-form-item
          v-if="currentRecord?.branchMerge"
          label="分支集成"
          name="params"
        >
          <div>
            <a-table :columns="branchColumns" :data-source="branchData">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'status'">
                  <a-tag v-if="record.status == 1" color="#108ee9"
                    >已集成</a-tag
                  >
                  <a-tag v-if="record.status == 0">待集成</a-tag>
                </template>
                <template v-if="column.key === 'action'">
                  <a-button @click="removeBranch(record)" type="link"
                    >删除</a-button
                  >
                </template>
              </template>
            </a-table>
            <div
              style="display: flex; justify-content: center; margin-top: 10px"
            >
              <a-button size="small" type="primary" @click="showRunBranch"
                >添加运行分支</a-button
              >
            </div>
          </div>
        </a-form-item>
        <a-form-item label="运行备注" name="remark">
          <a-textarea
            v-model:value="runForm.remark"
            :rows="4"
            placeholder="选填，最多200字"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="showRunBranchModal"
      title="添加运行分支"
      okText="确定"
      cancelText="取消"
      @ok="handleRunBranchConfirm"
      @cancel="handleRunBranchCancel"
    >
      <div class="branch-exclusion-container">
        <!-- 分支搜索输入框 -->
        <a-auto-complete
          v-model:value="branchSearchValue"
          :options="
            branchSearchResults.map((branch) => ({
              value: branch,
              label: branch,
            }))
          "
          placeholder="输入分支名称搜索"
          style="width: 100%; margin-bottom: 10px"
          @search="searchBranches"
        >
        </a-auto-complete>
      </div>
    </a-modal>

    <a-modal
      v-model:open="mergeConflictFlag"
      title="解决合并冲突"
      okText="我已解决"
      cancelText="取消"
      @ok="mergeConflictHandle"
    >
      <div>
        <a-steps
          direction="vertical"
          :current="3"
          :items="mergeConfilictSteps"
        ></a-steps>
      </div>
    </a-modal>

    <a-modal
      v-model:open="manualAuthenticationFlag"
      :title="manualAuthenticationTitle"
      okText="确定"
      cancelText="取消"
      @ok="handleManualAuthentication"
    >
      <div>
        <a-form
          :model="manualAuthenticationData"
          name="basic"
          autocomplete="off"
        >
          <a-form-item label="认证结果" name="认证结果">
            <a-radio-group
              v-model:value="manualAuthenticationData.auth"
              name="radioGroup"
            >
              <a-radio :value="true">认证成功</a-radio>
              <a-radio :value="false">认证失败</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="备注" name="备注">
            <a-textarea
              v-model:value="manualAuthenticationData.remark"
              :rows="4"
            />
          </a-form-item>
        </a-form>
        <br />
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.devops-layout {
  display: flex;
  flex-direction: column;
}

.header-bar {
  flex: 0 0 auto;
  background-color: #ffffff;
  border-bottom: 1px solid #e0e0e0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 0 20px;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  width: 100%;
}

.main-content {
  flex: 1 1 auto;
  overflow: auto;
  background-color: #f5f5f5;
}

.modal-content {
  min-height: 200px;
}

.search-area {
  margin-bottom: 20px;
  padding: 16px;
  background-color: #fafafa;
  border-radius: 6px;
  border: 1px solid #f0f0f0;
}

.template-list {
  min-height: 150px;
  margin-bottom: 20px;
}

.pagination-area {
  text-align: center;
  margin: 20px 0;
  padding: 16px;
  background-color: #fafafa;
  border-radius: 6px;
  border: 1px solid #f0f0f0;
}

.create-template {
  text-align: center;
  border-top: 1px solid #f0f0f0;
}
.template-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.flow-chart-container {
  height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
}

.flow-chart-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.template-info {
  margin-top: 8px;
}

.user-info {
  margin: 0;
  font-size: 12px;
  color: #666;
}

.card-actions {
  margin-top: auto;
  display: flex;
  gap: 8px;
  padding-top: 12px;
}

.search-section {
  margin-bottom: 20px;
}

.table-section {
  margin-bottom: 20px;
}

.pagination-wrapper {
  text-align: center;
  margin-top: 20px;
  padding: 16px;
  background-color: #fafafa;
  border-radius: 6px;
  border: 1px solid #f0f0f0;
}

.pipeline-name {
  display: flex;
  flex-direction: column;
}

.name-text {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
}

.remark-text {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  line-height: 1.3;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.run-info {
  display: flex;
}

.run-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #666;
}

.run-icon {
  font-size: 14px;
  color: #1890ff;
}

.run-result {
  font-size: 12px;
}

.stage-info {
  font-size: 12px;
  display: flex;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #333;
}

.user-avatar {
  background-color: #1890ff;
  flex-shrink: 0;
}

.user-name {
  font-weight: 500;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.no-user,
.no-time {
  color: #ccc;
  font-style: italic;
}

.time-info {
  font-size: 13px;
  color: #666;
}

.action-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

.action-buttons .ant-btn {
  height: 28px;
  padding: 0 12px;
  font-size: 12px;
}

/* 表格行悬停效果 */
.ant-table-tbody > tr:hover > td {
  background-color: #f5f5f5;
}

/* 卡片样式优化 */
.ant-card {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
}

.ant-card-head {
  border-bottom: 1px solid #f0f0f0;
  background-color: #fafafa;
}

/* 搜索区域样式 */
.search-section .ant-card {
  background-color: #fafafa;
  border: 1px solid #e8e8e8;
}

.search-section .ant-input {
  border-radius: 6px;
}

.search-section .ant-btn {
  border-radius: 6px;
  height: 32px;
}

/* 表格区域样式 */
.table-section .ant-card {
  background-color: #ffffff;
}

/* 表格样式优化 */
.ant-table {
  border-radius: 8px;
  overflow: hidden;
}

.ant-table-thead > tr > th {
  background-color: #fafafa;
  border-bottom: 1px solid #f0f0f0;
  font-weight: 500;
  color: #333;
}

.ant-table-tbody > tr > td {
  border-bottom: 1px solid #f0f0f0;
  padding: 12px 16px;
}

.ant-table-tbody > tr:hover > td {
  background-color: #f5f5f5;
}

/* 分页样式 */
.pagination-wrapper .ant-pagination {
  margin: 0;
}

/* 标签样式 */
.ant-tag {
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  height: 20px;
  line-height: 16px;
}

/* 按钮样式 */
.ant-btn {
  border-radius: 6px;
  font-weight: 500;
}

.ant-btn-primary {
  background-color: #1890ff;
  border-color: #1890ff;
}

.ant-btn-primary:hover {
  background-color: #40a9ff;
  border-color: #40a9ff;
}

/* 下拉菜单样式 */
.ant-dropdown-menu {
  border-radius: 6px;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.1);
}

.ant-dropdown-menu-item {
  padding: 8px 16px;
  font-size: 13px;
}

.ant-dropdown-menu-item:hover {
  background-color: #f5f5f5;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .search-section .ant-col {
    margin-bottom: 12px;
  }

  .action-buttons {
    flex-direction: column;
    gap: 4px;
  }

  .action-buttons .ant-btn {
    width: 100%;
  }
}
</style>
