<script setup lang="ts">
import { ref, onMounted, reactive, watch } from "vue";
import { getMenuTree, addMenu, getMenuDetail, editMenu,getFilterMenuTree ,rmeoveMenu,exportMenu } from "@/api/menus";
import { h, resolveComponent } from "vue";
import { message } from "ant-design-vue";
import { Modal } from "ant-design-vue";
import { getIcons } from "@/utils/icon";
import type { FormInstance } from "ant-design-vue";
import {
  PlusOutlined,
  UnorderedListOutlined,
  VerticalAlignTopOutlined,
  ReloadOutlined,
  ExportOutlined,
  SettingOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
} from "@ant-design/icons-vue";
import { useCommonStore } from "@/stores/common";

const commonStore = useCommonStore();
const treeList = ref([]);
const columns = [
  {
    title: "序号",
    key: "index",
    width: 80,
    customRender: ({ index }: any) => index + 1
  },
  {
    title: "菜单名称",
    dataIndex: "label",
    key: "label",
    customRender: ({ record }: any) => {
      let iconName = record.icon;
      if (typeof iconName === "string") {
        iconName = iconName.replace(/^<|\/>$/g, "").trim();
      }

      const iconComponent = resolveComponent(iconName);
      if (!iconComponent) {
        return record.label;
      }

      return h("span", [h(iconComponent), " ", record.label]);
    },
  },
  {
    title: "类型",
    dataIndex: "menuType",
    key: "menuType",
    customRender: ({ text }: any) => {
      if (text === "M") return "目录";
      if (text === "C") return "菜单";
      if (text === "F") return "按钮";
      return text;
    },
  },
  { title: "路由地址", dataIndex: "key", key: "key" },
  { title: "排序", dataIndex: "sort", key: "sort" },
  {
    title: "可见",
    dataIndex: "visible",
    key: "visible",
    customRender: ({ text }: any) => {
      return text ? "是" : "否";
    },
  },
  { title: "操作", key: "action" },
];

const modalVisible = ref(false);
const modalType = ref("add"); // add edit
const currentRecord = ref(null);
const iconList: any = ref([]);
const actionFormRef = ref<FormInstance>();
const expandedRowKeys = ref<string[]>([]);
const loading = ref(false);

const actionForm = reactive({
  id: null,
  parentId: null,
  menuType: "M",
  menuName: "",
  icon: "",
  path: "",
  sort: 1,
  component: "",
  visible: true,
  params: "",
  perms: "",
});

const addRules = {
  menuName: [{ required: true, message: "请输入菜单名称", trigger: "blur" }],
  path: [{ required: true, message: "请输入路由地址", trigger: "blur" }],
  sort: [{ required: true, message: "请输入排序号", trigger: "blur" }],
};

const handleAdd = (record: any) => {
  currentRecord.value = record;
  modalVisible.value = true;
  modalType.value = "add";
  if (record) {
    actionForm.parentId = record.id;
  } else {
    actionForm.parentId = null;
  }
};
const handleDelete = (record: any) => {
  if (record.children && record.children.length > 0) {
    message.error("请先删除子数据");
    return;
  }
  Modal.confirm({
    title: "删除确认",
    content: "确定要删除该菜单吗？",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      loading.value = true;
      await rmeoveMenu(record.id);
      message.success("删除成功");
      getTreeList();
      loading.value = false;
    },
  });
};
const handleEdit = async (record: any) => {
  const data = await getMenuDetail(record.id);
  setFormValue(data);
  modalVisible.value = true;
  modalType.value = "edit";
};

const setFormValue = (data: any) => {
  actionForm.id = data.id;
  actionForm.parentId = data.parentId;
  actionForm.menuType = data.menuType;
  actionForm.menuName = data.menuName || "";
  actionForm.icon = data.icon || "";
  actionForm.path = data.path || "";
  actionForm.sort = data.sort || 1;
  actionForm.component = data.component || "";
  actionForm.visible = data.visible !== undefined ? data.visible : true;
  actionForm.params = data.params || "";
  actionForm.perms = data.perms || "";
};

const onOk = () => {
  loading.value = true;
  actionFormRef.value?.validate().then(async () => {
    if (modalType.value == "add") {
      await addMenu(actionForm);
    } else {
      await editMenu(actionForm);
    }
    message.success("操作成功");
    getTreeList();
    modalVisible.value = false;
    resetactionForm();
  }).finally(() => {
    loading.value = false;
  });
};
const onCancel = () => {
  modalVisible.value = false;
  resetactionForm();
};
const filterForm = reactive({
  menuName: '',
  path: '',
  perms: ''
});

const handleReset = () => {
  filterForm.menuName = '';
  filterForm.path = '';
  filterForm.perms = '';
  getTreeList()
};

const getTreeList = async () => {
  loading.value = true;
  const data = await getMenuTree();
  treeList.value = data;
  loading.value = false;
};

const getFileterTreeList = async ()=>{
  loading.value = true;
  const data = await getFilterMenuTree(filterForm)
  treeList.value = data;
  loading.value = false;
}

const handleIconFilter = (input: string, option: any) => {
  return option.value.toLowerCase().indexOf(input.toLowerCase()) >= 0;
};

watch(
  () => actionForm.menuType,
  (val) => {
    if (val === "M") {
      actionForm.component = "";
      actionForm.perms = "";
    }
  }
);

const resetactionForm = () => {
  actionForm.parentId = null;
  actionForm.menuType = "M";
  actionForm.menuName = "";
  actionForm.icon = "";
  actionForm.path = "";
  actionForm.sort = 1;
  actionForm.component = "";
  actionForm.visible = true;
  actionForm.params = "";
  actionForm.perms = "";
  // 清除校验
  actionFormRef.value?.resetFields?.();
};

const getAllRowKeys = (list: any[]): string[] => {
  let keys: string[] = [];
  list.forEach((item) => {
    keys.push(item.id);
    if (item.children && item.children.length > 0) {
      keys = keys.concat(getAllRowKeys(item.children));
    }
  });
  return keys;
};

const expandAllRows = () => {
  loading.value = true;
  expandedRowKeys.value = getAllRowKeys(treeList.value);
  loading.value = false;
};
const collapseAllRows = () => {
  loading.value = true;
  expandedRowKeys.value = [];
  loading.value = false;
};
const onExpand = (expanded: boolean, record: any) => {
  if (expanded) {
    if (!expandedRowKeys.value.includes(record.id)) {
      expandedRowKeys.value.push(record.id);
    }
  } else {
    expandedRowKeys.value = expandedRowKeys.value.filter(
      (id) => id !== record.id
    );
  }
};
const fullscreenHandle = async () => {
  commonStore.setContentFullScreen(!commonStore.contentFullScreen);
};

const settingHandle = ()=>{
  message.warning("功能开发中")
}

const exportHandle = async ()=>{
  loading.value = true
  const data = await exportMenu()
  window.open(data, "_blank");
  loading.value = false
}

onMounted(() => {
  getTreeList();
  iconList.value = getIcons();
});
</script>

<template>
  <div style="margin-bottom: 16px;">
    <a-form :model="filterForm" layout="inline">
      <a-form-item label="菜单名称">
        <a-input v-model:value="filterForm.menuName" placeholder="请输入菜单名称" allow-clear style="width: 160px" />
      </a-form-item>
      <a-form-item label="路由地址">
        <a-input v-model:value="filterForm.path" placeholder="请输入路由地址" allow-clear style="width: 160px" />
      </a-form-item>
      <a-form-item label="权限标识">
        <a-input v-model:value="filterForm.perms" placeholder="请输入权限标识" allow-clear style="width: 160px" />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="getFileterTreeList" :loading="loading">查询</a-button>
      </a-form-item>
      <a-form-item>
        <a-button @click="handleReset" :loading="loading">重置</a-button>
      </a-form-item>
    </a-form>
  </div>
  <div
    style="
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    "
  >
    <!-- 左侧按钮 -->
    <div>
      <a-button
        type="primary"
        @click="handleAdd(null)"
        style="margin-right: 8px"
        :icon="h(PlusOutlined)"
        :loading="loading"
      >
        添加
      </a-button>
      <a-button
        @click="expandAllRows"
        style="margin-right: 8px"
        :icon="h(UnorderedListOutlined)"
        :loading="loading"
      >
        展开全部
      </a-button>
      <a-button @click="collapseAllRows" :icon="h(VerticalAlignTopOutlined)" :loading="loading">
        折叠全部
      </a-button>
    </div>
    <!-- 右侧图标按钮 -->
    <div>
      <a-tooltip title="刷新">
        <a-button
          type="text"
          shape="circle"
          :icon="h(ReloadOutlined)"
          @click="getTreeList"
          style="margin-right: 8px"
          :loading="loading"
        />
      </a-tooltip>
      <a-tooltip title="导出">
        <a-button
        @click="exportHandle"
          type="text"
          shape="circle"
          :icon="h(ExportOutlined)"
          style="margin-right: 8px"
        />
      </a-tooltip>
      <a-tooltip title="设置">
        <a-button
        @click="settingHandle"
          type="text"
          shape="circle"
          :icon="h(SettingOutlined)"
          style="margin-right: 8px"
        />
      </a-tooltip>
      <a-tooltip :title="commonStore.contentFullScreen ? '退出全屏' : '全屏'">
        <a-button
          @click="fullscreenHandle"
          type="text"
          shape="circle"
          :icon="
            h(
              commonStore.contentFullScreen
                ? FullscreenExitOutlined
                : FullscreenOutlined
            )
          "
        />
      </a-tooltip>
    </div>
  </div>
  <a-spin :spinning="loading">
    <a-table
      :columns="columns"
      :dataSource="treeList"
      :pagination="false"
      rowKey="id"
      :defaultExpandAllRows="true"
      :expandedRowKeys="expandedRowKeys"
      @expand="onExpand"
      style="max-height: 74vh;overflow-y: auto;"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <a-button type="link" @click="handleAdd(record)" :loading="loading">添加</a-button>
          <a-button type="link" danger @click="handleDelete(record)" :loading="loading"
            >删除</a-button
          >
          <a-button type="link" @click="handleEdit(record)" :loading="loading">修改</a-button>
        </template>
      </template>
    </a-table>
  </a-spin>

  <a-modal
    v-model:open="modalVisible"
    :title="modalType == 'add' ? '新增菜单' : '修改菜单'"
    @ok="onOk"
    cancelText="取消"
    okText="确定"
    @cancel="onCancel"
    :confirmLoading="loading"
    style="width: 70%"
  >
    <a-form
      ref="actionFormRef"
      :model="actionForm"
      :label-col="{ span: 8 }"
      :wrapper-col="{ span: 16 }"
      :rules="addRules"
    >
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="上级菜单" name="parentId">
            <a-tree-select
              v-model:value="actionForm.parentId"
              :tree-data="treeList"
              placeholder="请选择上级菜单"
              treeDefaultExpandAll
              allowClear
              :replaceFields="{
                label: 'label',
                value: 'id',
                children: 'children',
                key: 'id',
              }"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="菜单类型" name="menuType">
            <a-radio-group v-model:value="actionForm.menuType">
              <a-radio value="M">目录</a-radio>
              <a-radio value="C">菜单</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
      </a-row>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="菜单名称" name="menuName">
            <a-input
              v-model:value="actionForm.menuName"
              placeholder="请输入菜单名称"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="菜单图标" name="icon">
            <a-select
              v-model:value="actionForm.icon"
              placeholder="请选择图标"
              allowClear
              show-search
              :filter-option="handleIconFilter"
              :customRow="
                () => ({ style: { display: 'flex', alignItems: 'center' } })
              "
            >
              <a-select-option
                v-for="item in iconList"
                :key="item"
                :value="item"
              >
                <span>
                  <component :is="resolveComponent(item)" />
                  <span style="margin-left: 8px">{{ item }}</span>
                </span>
              </a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
      </a-row>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item
            label="路由地址"
            name="path"
            extra="例如：/system/menu"
          >
            <a-input
              v-model:value="actionForm.path"
              placeholder="请输入路由地址"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="排序号" name="sort">
            <a-input-number
              v-model:value="actionForm.sort"
              :min="1"
              style="width: 100%"
            />
          </a-form-item>
        </a-col>
      </a-row>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item
            label="组件路径"
            name="component"
            :extra="'在view/system目录下面，例如：/menu/index.vue'"
          >
            <a-input
              v-model:value="actionForm.component"
              placeholder="请输入组件路径"
              :disabled="actionForm.menuType === 'M'"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="权限标识" name="perms">
            <a-input
              v-model:value="actionForm.perms"
              placeholder="请输入权限标识"
              :disabled="actionForm.menuType === 'M'"
            />
          </a-form-item>
        </a-col>
      </a-row>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="是否可见" name="visible">
            <a-switch
              v-model:checked="actionForm.visible"
              checked-children="是"
              un-checked-children="否"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="路由参数" name="params">
            <a-input
              v-model:value="actionForm.params"
              placeholder="请输入路由参数"
            />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </a-modal>
</template>
