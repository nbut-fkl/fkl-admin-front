<script setup lang="ts">
import { ref, reactive, computed } from "vue";
import { message, Modal } from "ant-design-vue";
import { saveTemplate, searchBranch, cacheBranch } from "@/api/devopsTemplate";
import { useRouter, useRoute } from "vue-router";
import { onMounted } from "vue";
import { detailTemplate } from "@/api/devopsTemplate";
import { getUsersList } from "@/api/users";

const router = useRouter();
const route = useRoute();

// Tab控制
const activeTab = ref("basic");

// 基本信息表单数据
const basicInfo = reactive({
  templateName: `流水线-${new Date().toLocaleString()}`,
  remark: "",
  host: "主机公网IP", // 添加主机字段
  hostUsername: "", // 添加主机用户名字段
  hostPassword: "", // 添加主机密码字段
});

// 流程配置数据
const pipelineSteps: any = ref([
  {
    uuid: "step-" + Date.now(),
    order: 0,
    name: "流水线源",
    type: 1, // 流水线源
    data: {
      address: "",
      branchName: "",
      username: "",
      password: "",
    },
  },
]);

// 当前选中的步骤
const selectedStep: any = ref(pipelineSteps.value[0]);

// 添加阶段时的选择类型
const addStageModalVisible = ref(false);
const newStageType = ref(2); // 默认为主机部署
const newStageOrder = ref(1); // 默认顺序
const newStageTaskName = ref(""); // 人工认证任务名称
const newStageRemark = ref(""); // 人工认证备注

// 代码检查表单
const codeCheckForm = reactive({
  taskName: "代码检查",
  remark: "",
  checkType: "lint", // 检查类型：lint, security, quality
  severity: "medium", // 严重程度：low, medium, high, critical
});

// 删除确认模态框
const deleteModalVisible = ref(false);
const stepToDelete: any = ref(null);

// 流水线源表单
const pipelineSourceForm = reactive({
  address: "",
  branchName: "",
  username: "",
  password: "",
  token: "",
  email: "",
});

// 主机部署表单
const hostDeploymentForm = reactive({
  taskName: "主机部署",
  script: "",
  executionLocation: "",
});

// 分支集成表单
const branchMergeForm = reactive({
  taskName: "分支集成",
  count: 1, // 集成分支的最大数量
  exclusionBranchList: [], // 禁止集成的分支列表
});

// 分支搜索相关
const branchSearchValue = ref("");
const branchSearchLoading = ref(false);
const branchSearchResults = ref<string[]>([]);

// 搜索分支
const searchBranches = async (value: string) => {
  const data = pipelineSteps.value[0].data;
  if (!data.address || !data.username || !data.password) {
    message.warning("请先配置流水线源");
    return;
  }
  if (!value) {
    branchSearchResults.value = [];
    return;
  }

  branchSearchLoading.value = true;
  branchSearchResults.value = await searchBranch({
    keyword: value,
    gitAddress: data.address,
    gitUsername: data.username,
    gitPassword: data.password,
  });
  branchSearchLoading.value = false;
};

// 添加禁止分支
const addExclusionBranch = (branch: string) => {
  if (branch && !branchMergeForm.exclusionBranchList.includes(branch)) {
    branchMergeForm.exclusionBranchList.push(branch);
    branchSearchValue.value = "";
    branchSearchResults.value = [];
  }
};

// 移除禁止分支
const removeExclusionBranch = (branch: string) => {
  const index = branchMergeForm.exclusionBranchList.indexOf(branch);
  if (index > -1) {
    branchMergeForm.exclusionBranchList.splice(index, 1);
  }
};

// 验证任务名称格式
const validateTaskName = (taskName: string) => {
  if (!taskName || !taskName.trim()) return;

  const taskNameRegex = /^[a-zA-Z0-9\u4e00-\u9fa5\s_-]+$/;
  if (!taskNameRegex.test(taskName.trim())) {
    message.warning("任务名称只能包含中文、英文、数字、空格、下划线和连字符");
  }
};

// 验证新任务名称格式
const validateNewTaskName = (taskName: string) => {
  if (!taskName || !taskName.trim()) return;

  const taskNameRegex = /^[a-zA-Z0-9\u4e00-\u9fa5\s_-]+$/;
  if (!taskNameRegex.test(taskName.trim())) {
    message.warning("任务名称只能包含中文、英文、数字、空格、下划线和连字符");
  }
};

// 检查任务名称可用性
const checkTaskNameAvailability = (taskName: string) => {
  if (!taskName || !taskName.trim()) return;

  const existingTaskNames = pipelineSteps.value
    .filter((step) => step.type === 4)
    .map((step) => step.data.taskName);

  if (existingTaskNames.includes(taskName.trim())) {
    // 可以在这里添加实时提示，但为了避免过多提示，暂时不显示
    return false;
  }
  return true;
};

// 建议任务名称列表
const suggestedTaskNames = computed(() => {
  const suggestions = [
    "代码审核-功能模块",
    "部署审核-生产环境",
    "安全审核-权限配置",
    "性能审核-系统优化",
    "合规审核-政策要求",
  ];

  return suggestions.map((suggestion) => ({
    value: suggestion,
    label: suggestion,
  }));
});

// 选择步骤
const selectStep = (step: any) => {
  // 保存当前步骤的更改（如果有的话）
  updateCurrentStepData();

  selectedStep.value = step;
  if (step.type === 1) {
    Object.assign(pipelineSourceForm, step.data);
  } else if (step.type === 2) {
    Object.assign(hostDeploymentForm, step.data);
  } else if (step.type === 3) {
    Object.assign(branchMergeForm, step.data);
  } else if (step.type === 4) {
    // 人工认证类型不需要额外的表单对象，直接使用step.data
    getUserList()
  } else if (step.type === 5) {
    // 代码检查类型
    Object.assign(codeCheckForm, step.data);
  }
};

// 更新当前步骤的数据（不保存到pipelineSteps中）
const updateCurrentStepData = () => {
  if (!selectedStep.value) return;

  const stepIndex = pipelineSteps.value.findIndex(
    (step) => step.uuid === selectedStep.value.uuid
  );

  if (stepIndex !== -1) {
    if (selectedStep.value.type === 1) {
      pipelineSteps.value[stepIndex].data = { ...pipelineSourceForm };
    } else if (selectedStep.value.type === 2) {
      pipelineSteps.value[stepIndex].data = { ...hostDeploymentForm };
    } else if (selectedStep.value.type === 3) {
      pipelineSteps.value[stepIndex].data = { ...branchMergeForm };
    } else if (selectedStep.value.type === 4) {
      pipelineSteps.value[stepIndex].data = {
        taskName: selectedStep.value.data.taskName,
        remark: selectedStep.value.data.remark,
        userIds: selectedStep.value.data.userIds,
      };
    } else if (selectedStep.value.type === 5) {
      pipelineSteps.value[stepIndex].data = { ...codeCheckForm };
    }
  }
};

// 显示添加阶段模态框
const showAddStageModal = () => {
  // 保存当前步骤的更改
  updateCurrentStepData();

  // 设置默认顺序为最后一个阶段的顺序+1
  const lastStep = pipelineSteps.value[pipelineSteps.value.length - 1];
  newStageOrder.value = lastStep ? lastStep.order + 1 : 1;

  // 重置人工认证相关字段
  newStageTaskName.value = "";
  newStageRemark.value = "";

  // 重置任务类型为默认值
  newStageType.value = 2;

  // 为人工认证类型生成默认任务名称
  if (newStageType.value === 4) {
    const lastStep = pipelineSteps.value[pipelineSteps.value.length - 1];
    const order = lastStep ? lastStep.order + 1 : 1;
    newStageTaskName.value = `人工认证${order}`;
  }

  addStageModalVisible.value = true;
};

// 添加阶段
const addStage = () => {
  if (newStageType.value == 4) {
    getUserList();
  }
  const newStage: any = {
    uuid: "step-" + Date.now(),
    order: newStageOrder.value,
    name: `阶段${newStageOrder.value}`,
    type: newStageType.value,
    data:
      newStageType.value === 1
        ? {
            address: "",
            branchName: "",
            username: "",
            password: "",
            token: "",
            email: "",
          }
        : newStageType.value === 2
        ? {
            taskName: "主机部署",
            script: "",
            executionLocation: "",
          }
        : newStageType.value === 3
        ? {
            taskName: "分支集成",
            count: 1,
            exclusionBranchList: [],
          }
        : newStageType.value === 4
        ? {
            taskName: newStageTaskName.value || "人工认证",
            remark: newStageRemark.value,
          }
        : {
            taskName: "代码检查",
            remark: "",
            checkType: "lint",
            severity: "medium",
          },
  };

  pipelineSteps.value.push(newStage);
  addStageModalVisible.value = false;
  selectStep(newStage);

  // 重置人工认证相关字段
  newStageTaskName.value = "";
  newStageRemark.value = "";

  // 重置任务类型为默认值
  newStageType.value = 2;

  if (newStageType.value == 3) {
    // 创建分支集成 搜索并缓存gir分支列表
    const data = pipelineSteps.value[0];
    if (data.address && data.username && data.password) {
      cacheBranch({
        gitAddress: data.address,
        gitUsername: data.username,
        gitPassword: data.password,
      });
    }
  }
};

// 显示删除确认模态框
const showDeleteConfirm = (step: any) => {
  // 禁止删除流水线源（第一个步骤）
  if (step.order === 0 && step.type === 1) {
    message.warning("无法删除流水线源");
    return;
  }

  stepToDelete.value = step;
  deleteModalVisible.value = true;
};

// 删除阶段
const deleteStage = () => {
  if (stepToDelete.value) {
    const index = pipelineSteps.value.findIndex(
      (step: any) => step.uuid === stepToDelete.value!.uuid
    );

    if (index !== -1) {
      // 如果删除的是当前选中的步骤，需要重新选择一个步骤
      if (selectedStep.value.uuid === stepToDelete.value.uuid) {
        // 选择下一个步骤，如果没有下一个则选择上一个
        const nextStep =
          pipelineSteps.value[index + 1] || pipelineSteps.value[index - 1];
        if (nextStep) {
          selectStep(nextStep);
        }
      }

      pipelineSteps.value.splice(index, 1);
      message.success("删除成功");
    }
  }

  deleteModalVisible.value = false;
  stepToDelete.value = null;
};

// 保存模板
const saveTemplateHandle = () => {
  if (route.query.id) {
    Modal.confirm({
      title: "确定要修改吗？",
      okText: "确定",
      cancelText: "取消",
      onOk: async () => {
        updateCurrentStepData();
        // 构造请求数据
        const requestData = {
          id: route.query.id,
          templateName: basicInfo.templateName,
          remark: basicInfo.remark,
          host: basicInfo.host, // 添加主机信息
          hostUsername: basicInfo.hostUsername, // 添加主机用户名
          hostPassword: basicInfo.hostPassword, // 添加主机密码
          dataList: pipelineSteps.value,
        };
        await saveTemplate(requestData);
        message.success("修改成功");
        router.push("/tools/devops");
      },
    });
  } else {
    Modal.confirm({
      title: "确定要创建吗？",
      okText: "确定",
      cancelText: "取消",
      onOk: async () => {
        updateCurrentStepData();
        // 构造请求数据
        const requestData = {
          templateName: basicInfo.templateName,
          remark: basicInfo.remark,
          host: basicInfo.host, // 添加主机信息
          hostUsername: basicInfo.hostUsername, // 添加主机用户名
          hostPassword: basicInfo.hostPassword, // 添加主机密码
          dataList: pipelineSteps.value,
        };
        await saveTemplate(requestData);
        message.success("保存成功");
        router.push("/tools/devops");
      },
    });
  }
};

// 获取指定顺序的步骤
const getStepsByOrder = (order: number) => {
  return pipelineSteps.value.filter((step: any) => step.order === order);
};

// 获取所有唯一的顺序值
const uniqueOrders = () => {
  const orders = pipelineSteps.value.map((step: any) => step.order);
  return [...new Set(orders)].sort((a: any, b: any) => a - b);
};

const getTemplate = async () => {
  const data = await detailTemplate(route.query.id);
  basicInfo.templateName = data.templateName;
  basicInfo.remark = data.remark;
  basicInfo.host = data.host || "主机公网IP"; // 加载主机信息
  basicInfo.hostUsername = data.hostUsername || ""; // 加载主机用户名
  basicInfo.hostPassword = data.hostPassword || ""; // 加载主机密码
  pipelineSteps.value = data.templateData;

  // 如果有步骤数据，选择第一个步骤
  if (pipelineSteps.value.length > 0) {
    selectStep(pipelineSteps.value[0]);
  }
};

const addUserOptions = ref([]);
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

onMounted(() => {
  if (route.query.id) {
    getTemplate();
  }
});
</script>

<template>
  <div class="devops-template-layout">
    <!-- 顶部栏 -->
    <div class="header-content">
      <!-- Tab栏 -->
      <div class="tab-container">
        <a-tabs v-model:activeKey="activeTab">
          <a-tab-pane key="basic" tab="基本信息" />
          <a-tab-pane key="process" tab="流程配置" />
        </a-tabs>
      </div>
      <a-button type="primary" @click="saveTemplateHandle">{{
        route.query.id ? "修改" : "创建"
      }}</a-button>
    </div>
    <!-- 基本信息界面 -->
    <div v-if="activeTab === 'basic'" class="basic-info">
      <div style="color: #999;mar">
        如需备份打包数据
        请把打包后的数据放入服务器的/opt/backup，部署成功之后会自动备份该文件夹内的文件，然后清空文件夹
      </div>
      <a-form :model="basicInfo" layout="vertical">
        <a-form-item label="模板名称">
          <a-input v-model:value="basicInfo.templateName" />
        </a-form-item>
        <a-form-item label="备注">
          <a-textarea v-model:value="basicInfo.remark" :rows="4" />
        </a-form-item>
        <a-form-item label="主机">
          <a-input v-model:value="basicInfo.host" />
        </a-form-item>
        <a-form-item label="主机用户名">
          <a-input v-model:value="basicInfo.hostUsername" />
        </a-form-item>
        <a-form-item label="主机密码">
          <a-input-password v-model:value="basicInfo.hostPassword" />
        </a-form-item>
      </a-form>
    </div>

    <!-- 流程配置界面 -->
    <div v-if="activeTab === 'process'" class="process-config">
      <div class="pipeline-container">
        <!-- 步骤列表 -->
        <div class="steps-list">
          <div v-for="order in uniqueOrders()" :key="order" class="order-group">
            <div class="order-label">顺序 {{ order }}</div>
            <div
              v-for="step in getStepsByOrder(order)"
              :key="step.uuid"
              class="step-item"
              :class="{
                active: selectedStep.uuid === step.uuid,
                'manual-approval-item': step.type === 4,
              }"
              @click="selectStep(step)"
            >
              <div
                class="step-index"
                :class="{ 'manual-approval-index': step.type === 4 }"
              >
                {{ order }}
              </div>
              <div class="step-info">
                <div
                  class="step-name"
                  :class="{ 'manual-approval-name': step.type === 4 }"
                >
                  {{ step.name }}
                </div>
                <div
                  class="step-type"
                  :class="{ 'manual-approval-type': step.type === 4 }"
                >
                  {{
                    step.type === 1
                      ? "流水线源"
                      : step.type === 2
                      ? "主机部署"
                      : step.type === 3
                      ? "分支集成"
                      : step.type === 4
                      ? "人工认证"
                      : "代码检查"
                  }}
                </div>
              </div>
              <!-- 删除按钮 -->
              <div class="step-actions">
                <a-button
                  v-if="!(step.order === 0 && step.type === 1)"
                  type="text"
                  danger
                  @click.stop="showDeleteConfirm(step)"
                >
                  删除
                </a-button>
              </div>
            </div>
          </div>

          <a-button
            type="dashed"
            @click="showAddStageModal"
            style="margin-top: 10px"
          >
            添加阶段
          </a-button>
        </div>

        <!-- 配置详情 -->
        <div class="config-detail">
          <div v-if="selectedStep.type === 1" class="source-config">
            <h3>流水线源配置</h3>
            <a-form :model="pipelineSourceForm" layout="vertical">
              <a-form-item label="代码地址">
                <a-input v-model:value="pipelineSourceForm.address" />
              </a-form-item>
              <a-form-item label="分支名称">
                <a-input v-model:value="pipelineSourceForm.branchName" />
              </a-form-item>
              <a-form-item label="用户名">
                <a-input v-model:value="pipelineSourceForm.username" />
              </a-form-item>
              <a-form-item label="密码">
                <a-input-password v-model:value="pipelineSourceForm.password" />
              </a-form-item>
              <a-form-item label="密钥">
                <a-input v-model:value="pipelineSourceForm.token" />
              </a-form-item>
              <a-form-item label="邮箱">
                <a-input v-model:value="pipelineSourceForm.email" />
              </a-form-item>
            </a-form>
          </div>

          <div v-else-if="selectedStep.type === 2" class="deployment-config">
            <h3>主机部署配置</h3>
            <a-form :model="hostDeploymentForm" layout="vertical">
              <a-form-item label="任务名称">
                <a-input v-model:value="hostDeploymentForm.taskName" />
              </a-form-item>
              <a-form-item
                label="部署脚本(只需要填写git拉取代码之后的逻辑，前面的逻辑会根据流水线的配置进行拉取)"
              >
                <a-textarea
                  v-model:value="hostDeploymentForm.script"
                  :rows="4"
                />
              </a-form-item>
              <a-form-item label="脚本执行位置">
                <a-input v-model:value="hostDeploymentForm.executionLocation" />
              </a-form-item>
            </a-form>
          </div>

          <div v-else-if="selectedStep.type === 3" class="branch-merge-config">
            <h3>分支集成配置</h3>
            <a-form :model="branchMergeForm" layout="vertical">
              <a-form-item label="任务名称">
                <a-input v-model:value="branchMergeForm.taskName" />
              </a-form-item>
              <a-form-item label="分支集成最大数量">
                <a-input-number
                  v-model:value="branchMergeForm.count"
                  :min="1"
                  :max="100"
                  style="width: 100%"
                />
              </a-form-item>
              <a-form-item label="禁止集成的分支">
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
                    @select="addExclusionBranch"
                  >
                    <template #suffix>
                      <a-spin v-if="branchSearchLoading" size="small" />
                    </template>
                  </a-auto-complete>

                  <!-- 已选择的禁止分支列表 -->
                  <div class="exclusion-branches-list">
                    <a-tag
                      v-for="branch in branchMergeForm.exclusionBranchList"
                      :key="branch"
                      closable
                      @close="removeExclusionBranch(branch)"
                      style="margin: 2px 4px 2px 0"
                    >
                      {{ branch }}
                    </a-tag>
                    <div
                      v-if="branchMergeForm.exclusionBranchList.length === 0"
                      class="no-branches"
                    >
                      暂无禁止集成的分支
                    </div>
                  </div>
                </div>
              </a-form-item>
            </a-form>
          </div>

          <div
            v-else-if="selectedStep.type === 4"
            class="manual-approval-config"
          >
            <a-form layout="vertical">
              <a-form-item label="任务名称" required>
                <a-input
                  v-model:value="selectedStep.data.taskName"
                  placeholder="请输入任务名称"
                  :maxlength="50"
                  show-count
                  @blur="validateTaskName(selectedStep.data.taskName)"
                />
              </a-form-item>
              <a-form-item required label="授权用户">
                <a-select
                  v-model:value="selectedStep.data.userIds"
                  :options="addUserOptions"
                  mode="multiple"
                  allow-clear
                  placeholder="请选择用户"
                />
              </a-form-item>
              <a-form-item label="备注">
                <a-textarea
                  v-model:value="selectedStep.data.remark"
                  placeholder="请输入备注信息（可选）"
                  :rows="4"
                  :maxlength="200"
                  show-count
                />
              </a-form-item>
            </a-form>
          </div>

          <div
            v-else-if="selectedStep.type === 5"
            class="code-check-config"
          >
            <h3>代码检查配置</h3>
            <a-form :model="codeCheckForm" layout="vertical">
              <a-form-item label="任务名称" required>
                <a-input
                  v-model:value="codeCheckForm.taskName"
                  placeholder="请输入任务名称"
                  :maxlength="50"
                  show-count
                  @blur="validateTaskName(codeCheckForm.taskName)"
                />
              </a-form-item>
              <a-form-item label="检查类型">
                <a-select v-model:value="codeCheckForm.checkType">
                  <a-select-option value="lint">代码规范检查</a-select-option>
                  <a-select-option value="security">安全漏洞检查</a-select-option>
                  <a-select-option value="quality">代码质量检查</a-select-option>
                </a-select>
              </a-form-item>
              <a-form-item label="严重程度">
                <a-select v-model:value="codeCheckForm.severity">
                  <a-select-option value="low">低</a-select-option>
                  <a-select-option value="medium">中</a-select-option>
                  <a-select-option value="high">高</a-select-option>
                  <a-select-option value="critical">严重</a-select-option>
                </a-select>
              </a-form-item>
              <a-form-item label="备注">
                <a-textarea
                  v-model:value="codeCheckForm.remark"
                  placeholder="请输入备注信息（可选）"
                  :rows="4"
                  :maxlength="200"
                  show-count
                />
              </a-form-item>
            </a-form>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加阶段模态框 -->
    <a-modal
      v-model:open="addStageModalVisible"
      title="添加阶段"
      @ok="addStage"
      @cancel="addStageModalVisible = false"
      okText="确定"
      cancelText="取消"
    >
      <a-form layout="vertical">
        <a-form-item label="阶段顺序">
          <a-input-number v-model:value="newStageOrder" :min="0" />
        </a-form-item>
        <a-form-item label="任务类型">
          <a-select v-model:value="newStageType">
            <a-select-option :value="1">流水线源</a-select-option>
            <a-select-option :value="2">主机部署</a-select-option>
            <a-select-option :value="3">分支集成</a-select-option>
            <a-select-option :value="4">人工认证</a-select-option>
            <a-select-option :value="5">代码检查</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 删除确认模态框 -->
    <a-modal
      v-model:open="deleteModalVisible"
      title="确认删除"
      @ok="deleteStage"
      @cancel="deleteModalVisible = false"
      okText="确定"
      cancelText="取消"
    >
      <p>确定要删除这个阶段吗？此操作不可撤销。</p>
    </a-modal>
  </div>
</template>

<style scoped>
.devops-template-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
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
  background-color: #fff;
  padding: 0 20px;
  border-bottom: 1px solid #e0e0e0;
}

.tab-container {
  flex: 1;
  background-color: #fff;
}

.main-content {
  flex: 1 1 auto;
  overflow: auto;
  height: 82vh;
}

.basic-info {
  background-color: #fff;
  padding: 20px;
  border-radius: 4px;
}

.process-config {
  background-color: #fff;
  padding: 20px;
  border-radius: 4px;
  height: 82vh;
}

.pipeline-container {
  display: flex;
  height: 75vh;
  overflow-y: auto;
}

.steps-list {
  width: 300px;
  border-right: 1px solid #e0e0e0;
  padding-right: 20px;
  margin-right: 20px;
}

.order-group {
  margin-bottom: 20px;
}

.order-label {
  font-weight: bold;
  margin-bottom: 8px;
  color: #1890ff;
}

.step-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  margin-bottom: 10px;
  cursor: pointer;
  position: relative;
}

.step-item:hover,
.step-item.active {
  border-color: #1890ff;
  background-color: #e6f7ff;
}

.step-index {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background-color: #1890ff;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  flex-shrink: 0;
}

.step-info {
  flex: 1;
}

.step-name {
  font-weight: 500;
}

.step-type {
  font-size: 12px;
  color: #888;
}

.step-actions {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
}

.config-detail {
  flex: 1;
}

.config-detail h3 {
  margin-bottom: 20px;
  color: #333;
}

.branch-exclusion-container {
  width: 100%;
}

.exclusion-branches-list {
  min-height: 40px;
  padding: 8px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background-color: #fafafa;
}

.no-branches {
  color: #999;
  font-style: italic;
  text-align: center;
  padding: 10px;
}

.manual-approval-config {
  padding: 20px;
}

.manual-approval-config h3 {
  color: #1890ff;
  margin-bottom: 20px;
}

.manual-approval-type {
  color: #fa8c16 !important;
  font-weight: 500;
}

.manual-approval-name {
  color: #fa8c16;
  font-weight: 600;
}

.manual-approval-index {
  background-color: #fa8c16 !important;
}

.manual-approval-item {
  border-left: 4px solid #fa8c16;
}

.manual-approval-item:hover {
  border-color: #fa8c16;
  background-color: #fff7e6;
}

.manual-approval-item.active {
  border-color: #fa8c16;
  background-color: #fff7e6;
}
</style>
