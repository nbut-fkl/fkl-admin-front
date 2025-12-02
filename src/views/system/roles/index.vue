<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { h, resolveComponent } from "vue";
import {
  getRolesList,
  saveRoles,
  removeRoles,
  getMenuList,
  editRolesMenu,
  exportRoles,
} from "@/api/roles.ts";
import { message, Modal } from "ant-design-vue";
import {
  ReloadOutlined,
  ExportOutlined,
  SettingOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
} from "@ant-design/icons-vue";
import { useCommonStore } from "@/stores/common";

const commonStore = useCommonStore();
const searchData = ref({
  roleName: "",
  roleCode: "",
});
const rolesList = ref([]);
const selectedRowKeys = ref([]);

const isEditModalVisible = ref(false);
const editFormRef = ref();
const editForm = reactive({
  id: "",
  roleName: "",
  roleCode: "",
  description: "",
  disabled: false, // 新增字段，默认未禁用
});
const treeList = ref([]);
const isEditMode = ref(true); // true: 编辑，false: 新增
const isPermissionModalVisible = ref(false);
const checkedMenuKeys: any = ref([]);
const editFormRules = {
  roleName: [{ required: true, message: "请输入角色名称", trigger: "blur" }],
  roleCode: [{ required: true, message: "请输入角色编码", trigger: "blur" }],
};
const currentRoleId = ref(null);

const getRolesListHandle = async () => {
  rolesList.value = await getRolesList(searchData.value);
};

const onSelectChange = (keys: any) => {
  selectedRowKeys.value = keys;
};

const handleAdd = () => {
  isEditMode.value = false;
  editForm.id = "";
  editForm.roleName = "";
  editForm.roleCode = "";
  editForm.description = "";
  editForm.disabled = false; // 新增
  isEditModalVisible.value = true;
};
const handleDelete = () => {
  handleRemove(selectedRowKeys.value.join(","));
};
const handleSearch = () => {
  getRolesListHandle();
};

const handleEdit = (record: any) => {
  isEditMode.value = true;
  Object.assign(editForm, record);
  isEditModalVisible.value = true;
};

const handleEditOk = () => {
  (editFormRef.value as any).validate().then(async () => {
    await saveRoles(editForm);
    message.success("操作成功");
    isEditModalVisible.value = false;
    getRolesListHandle();
  });
};
const handleEditCancel = () => {
  isEditModalVisible.value = false;
};

const handleRemove = async (id: any) => {
  Modal.confirm({
    title: "确认删除",
    content: "确定要删除该角色吗？",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      await removeRoles(id);
      message.success("操作成功");
      getRolesListHandle();
    },
  });
};

const handlePermission = async (id: any) => {
  currentRoleId.value = id;
  treeList.value = await getMenuList(id);
  checkedMenuKeys.value = getCheckedKeys(treeList.value);
  isPermissionModalVisible.value = true;
};

// 递归获取所有 selected 的 key
function getCheckedKeys(tree: any[]): string[] {
  let keys: string[] = [];
  tree.forEach((item) => {
    if (item.selected) keys.push(item.key);
    if (item.children && item.children.length) {
      keys = keys.concat(getCheckedKeys(item.children));
    }
  });
  return keys;
}

const handlePermissionOk = async () => {
  await editRolesMenu({
    selectPathList: checkedMenuKeys.value,
    roleId: currentRoleId.value,
  });
  isPermissionModalVisible.value = false;
  message.success("修改成功");
  getRolesListHandle();
};

const onTreeCheck = (checkedKeys: any) => {
  checkedMenuKeys.value = checkedKeys.checked || checkedKeys;
};

const settingHandle = () => {
  message.warning("功能开发中");
};

const fullscreenHandle = async () => {
  commonStore.setContentFullScreen(!commonStore.contentFullScreen);
};

onMounted(() => {
  getRolesListHandle();
});

const exportHandle = async () => {
  const data = await exportRoles();
  window.open(data, "_blank");
};

const columns = [
  { title: "角色名称", dataIndex: "roleName", key: "roleName" },
  { title: "角色编码", dataIndex: "roleCode", key: "roleCode" },
  { title: "备注", dataIndex: "description", key: "description" },
  { title: "创建时间", dataIndex: "createTime", key: "createTime" },
  { title: "操作", key: "action" },
];
</script>

<template>
  <div>
    <!-- 查询表单 -->
    <a-form layout="inline" @submit.prevent="handleSearch">
      <a-form-item label="角色名称">
        <a-input
          v-model:value="searchData.roleName"
          placeholder="请输入角色名称"
          allow-clear
        />
      </a-form-item>
      <a-form-item label="角色编码">
        <a-input
          v-model:value="searchData.roleCode"
          placeholder="请输入角色编码"
          allow-clear
        />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="handleSearch">查询</a-button>
      </a-form-item>
    </a-form>

    <div style="display: flex; justify-content: space-between">
      <div style="margin: 16px 0">
        <a-button type="primary" @click="handleAdd" style="margin-right: 8px"
          >添加</a-button
        >
        <a-button
          danger
          @click="handleDelete"
          :disabled="selectedRowKeys.length === 0"
          >删除</a-button
        >
      </div>

      <div style="margin-top: 20px;" >
        <a-tooltip title="刷新">
          <a-button
            type="text"
            shape="circle"
            :icon="h(ReloadOutlined)"
            @click="getRolesListHandle"
            style="margin-right: 8px"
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

    <!-- 表格 -->
    <a-table
      :columns="columns"
      :data-source="rolesList"
      row-key="id"
      :row-selection="{ selectedRowKeys, onChange: onSelectChange }"
      bordered
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <a-button type="link" @click="handleEdit(record)">修改</a-button>
          <a-button type="link" @click="handlePermission(record.id)"
            >分配权限</a-button
          >
          <a-button type="link" danger @click="handleRemove(record.id)"
            >删除</a-button
          >
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="isEditModalVisible"
      :title="isEditMode ? '编辑角色' : '创建角色'"
      @ok="handleEditOk"
      @cancel="handleEditCancel"
      okText="确定"
      cancelText="取消"
      destroyOnClose
    >
      <a-form
        ref="editFormRef"
        :model="editForm"
        :rules="editFormRules"
        :label-col="{ span: 5 }"
        :wrapper-col="{ span: 19 }"
      >
        <a-form-item
          label="角色名称"
          name="roleName"
          :rules="editFormRules.roleName"
        >
          <a-input v-model:value="editForm.roleName" />
        </a-form-item>
        <a-form-item
          label="角色编码"
          name="roleCode"
          :rules="editFormRules.roleCode"
        >
          <a-input v-model:value="editForm.roleCode" />
        </a-form-item>
        <a-form-item label="备注" name="description">
          <a-input v-model:value="editForm.description" />
        </a-form-item>
        <a-form-item label="是否禁用" name="disabled">
          <a-switch
            v-model:checked="editForm.disabled"
            checked-children="是"
            un-checked-children="否"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:visible="isPermissionModalVisible"
      title="分配权限"
      @ok="handlePermissionOk"
      @cancel="() => (isPermissionModalVisible = false)"
      okText="确定"
      cancelText="取消"
      destroyOnClose
    >
      <a-tree
        checkable
        :tree-data="treeList"
        :checkedKeys="checkedMenuKeys"
        :fieldNames="{ title: 'title', key: 'key', children: 'children' }"
        @check="onTreeCheck"
        defaultExpandAll
      />
    </a-modal>
  </div>
</template>

<style scoped>
/* 可根据需要自定义样式 */
</style>
