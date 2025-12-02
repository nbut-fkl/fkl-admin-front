<script setup lang="ts">
import { onMounted, ref, nextTick, watch } from "vue";
import { getSessionList } from "@/api/message";
import { PlusOutlined } from "@ant-design/icons-vue";
import { h } from "vue";
import { getUsersList } from "@/api/users";
import { addSession, getMessageList } from "@/api/message";
import { message } from "ant-design-vue";
import { useUserStore } from "@/stores/users";
import { onBeforeUnmount } from "vue";
import {
  Table as ATable,
  TableColumn as ATableColumn,
  Pagination as APagination,
} from "ant-design-vue";

const sessionList: any = ref([]);
const searchData = ref({
  sessionName: "",
});
const selectedSessionId = ref<string | null>(null);
const currentSession = ref<any | null>(null);
const showAddUserDialog = ref(false);

const addUserInput = ref("");
const addUserOptions = ref<any[]>([]);
const addUserLoading = ref(false);
const addUserValue = ref(null);
const addUserType = ref<"single" | "group">("single");
const mySocket = ref<any>(null);
const userStore = useUserStore();
const headers = ref({});
const fileList = ref([]);
const messageList: any = ref([]);
const pageSize = ref(50);
const pageNum = ref(1);
const total = ref(0);
const messageListContainer = ref<HTMLElement | null>(null);
const readList: any = ref([]);
const unReadList: any = ref([]);

const initWebsocket = () => {
  mySocket.value = new WebSocket(
    "ws://127.0.0.1:8000/api/v1/websocket/message/" + userStore.token
  );
  mySocket.value.onmessage = (e: any) => {
    const response = JSON.parse(e.data);
    console.log(response);
    const data = JSON.parse(response.data);
    if (response.type == 1) {
      // 发送消息
      if (response.sessionId == selectedSessionId.value) {
        messageList.value.push(data);
      }
      sessionList.value.forEach((session: any) => {
        if (session.id == response.sessionId) {
          session.lastMessage = data.lastMessage;
        }

        nextTick(() => {
          handleScroll();
        });
      });
    } else if (response.type == 2) {
      // 创建会话完成
      handleSessionList();
    } else if (response.type == 3) {
      // 已读消息
      if (response.sessionId == selectedSessionId.value) {
        messageList.value.forEach((message: any) => {
          if (data.messageIds.includes(message.id)) {
            message.readUserIds.push(data.userId);
          }
        });
      }
    } else if (response.type == 4) {
      readList.value = data.readList;
      unReadList.value = data.unReadList;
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

const handleAddUserSearch = async (value: string) => {
  addUserInput.value = value;
  if (!value) {
    addUserOptions.value = [];
    return;
  }
  addUserLoading.value = true;
  try {
    const res: any = await getUsersList({
      pageNum: 1,
      pageSize: 500,
      nickName: value,
      filterMySelf: true,
    });

    addUserOptions.value = res.dataList.map((u: any) => {
      return {
        value: u.id,
        label: u.nickName,
        avatar: u.avatarUrl,
      };
    });
  } finally {
    addUserLoading.value = false;
  }
};

const handleAddUser = async () => {
  if (!addUserValue.value) return;

  if (addUserType.value === "single") {
    const sessionId = await addSession({
      userId: [addUserValue.value],
      type: addUserType.value,
    });
    let i = 0;
    for (i = 0; i < sessionList.value.length; i++) {
      if (sessionList.value[i].id === sessionId) {
        selectSession(sessionId);
        break;
      }
    }
    if (i == sessionList.value.length) {
      message.success("添加成功");
    }
    handleSessionList();
  }

  closeAddUserDialog();
};

// 获取会话列表
const handleSessionList = async () => {
  sessionList.value = await getSessionList(searchData.value);
};

const getHistoryMessages = async (sessionId: string) => {
  const data = await getMessageList({
    sessionId: sessionId,
    pageNum: 1,
    pageSize: pageSize.value,
  });
  // 只在首次加载时清空，后续加载更多时追加
  if (messageList.value.length === 0) {
    messageList.value = data.dataList;
  } else {
    // 新数据在前面
    messageList.value = [...data.dataList, ...messageList.value];
  }
  total.value = data.total;
  nextTick(() => {
    handleScroll();
  });
};

const scrollToBottom = () => {
  nextTick(() => {
    if (messageListContainer.value) {
      messageListContainer.value.scrollTop =
        messageListContainer.value.scrollHeight;
    }
  });
};

const handleScroll = () => {
  if (!messageListContainer.value) return;
  if (
    messageListContainer.value.scrollTop === 0 &&
    messageList.value.length < total.value
  ) {
    // 增加 pageSize
    pageSize.value += 50;
    getHistoryMessages(selectedSessionId.value!);
  }

  const container = messageListContainer.value;
  const visibleMessages = Array.from(
    container.querySelectorAll("[data-message-id]")
  );

  const messageIds: any = [];

  visibleMessages.forEach((msgElement: Element) => {
    const messageId = msgElement.getAttribute("data-message-id");
    const readUserIds = JSON.parse(
      msgElement.getAttribute("data-read-user-ids") || "[]"
    );
    const userId = msgElement.getAttribute("data-user-id");

    if (userId != userStore.userId && !readUserIds.includes(userStore.userId)) {
      messageIds.push(messageId);
    }
  });
  if (messageIds.length > 0) {
    mySocket.value.send(
      JSON.stringify({
        type: 3,
        token: userStore.token,
        data: JSON.stringify(messageIds),
        sessionId: selectedSessionId.value,
      })
    );
  }
};

onMounted(() => {
  handleSessionList();
  initWebsocket();
  headers.value = {
    Satoken: userStore.token,
  };
  scrollToBottom();
});

watch(messageList, () => {
  scrollToBottom();
});

onBeforeUnmount(() => {
  mySocket.value.close();
});

// 查询输入变化
const handleSearch = () => {
  handleSessionList();
};

// 选择会话
const selectSession = (id: string, session: any = null) => {
  if (session) {
    currentSession.value = session;
  }
  selectedSessionId.value = id;
  pageSize.value = 50;
  pageNum.value = 1;
  messageList.value = [];
  getHistoryMessages(id);
};

// 打开添加用户弹窗
const openAddUserDialog = () => {
  showAddUserDialog.value = true;
};
// 关闭弹窗
const closeAddUserDialog = () => {
  showAddUserDialog.value = false;
};

const messageInput = ref("");
const handleSendMessage = () => {
  if (!messageInput.value) {
    message.error("请输入内容");
    return;
  }
  mySocket.value.send(
    JSON.stringify({
      type: 1,
      token: userStore.token,
      data: messageInput.value,
      sessionId: selectedSessionId.value,
    })
  );
  messageInput.value = "";
};

const handleUpload = (info: any) => {
  if (info.file.response) {
    const result = info.file.response;
    if (result.code == 200) {
      mySocket.value.send(
        JSON.stringify({
          type: 2,
          token: userStore.token,
          data: JSON.stringify(result.data),
          sessionId: selectedSessionId.value,
        })
      );
    } else {
      message.error("上传失败");
    }
  }
};

const usersPageNum = ref(1);
const usersPageSize = ref(10);
const usersTotal = ref(0);
const usersList = ref([]);
const usersSearch = ref("");
const selectedGroupUserIds = ref<number[]>([]);
const groupName = ref("");

const fetchUsersList = async () => {
  const res: any = await getUsersList({
    pageNum: usersPageNum.value,
    pageSize: usersPageSize.value,
    nickName: usersSearch.value,
    filterMySelf: true,
  });
  usersList.value = res.dataList;
  usersTotal.value = res.total;
};

const messageTypeChange = async () => {
  if (addUserType.value == "group") {
    usersPageNum.value = 1;
    usersSearch.value = "";
    await fetchUsersList();
  }
};

const handleUsersPageChange = async (page: number, pageSize?: number) => {
  usersPageNum.value = page;
  if (pageSize) usersPageSize.value = pageSize;
  await fetchUsersList();
};

const handleUsersSearch = async () => {
  usersPageNum.value = 1;
  await fetchUsersList();
};

const onSelectChange = (selectedRowKeys: any) => {
  selectedGroupUserIds.value = selectedRowKeys;
};

const handleAddGroup = async () => {
  if (!selectedGroupUserIds.value.length) return;
  await addSession({
    userId: selectedGroupUserIds.value,
    type: "group",
    sessionName: groupName.value || undefined,
  });
  message.success("群聊创建成功");
  showAddUserDialog.value = false;
  handleSessionList();
  groupName.value = "";
  selectedGroupUserIds.value = [];
};

const allIsRead = (readUserIds: any) => {
  return currentSession.value.participantIds.length == readUserIds.length;
};

const getGroupReadDetail = (messageId: any) => {
  mySocket.value.send(
    JSON.stringify({
      type: 4,
      token: userStore.token,
      data: messageId,
      sessionId: selectedSessionId.value,
    })
  );
};
</script>

<template>
  <div style="display: flex; height: 100%">
    <!-- 左侧会话列表 -->
    <div
      style="
        width: 200px;
        border-right: 1px solid #eee;
        display: flex;
        flex-direction: column;
      "
    >
      <div
        style="
          display: flex;
          align-items: center;
          padding: 12px 8px 12px 12px;
          gap: 6px;
        "
      >
        <a-input
          v-model:value="searchData.sessionName"
          @pressEnter="handleSearch"
          @change="handleSearch"
          placeholder="搜索会话名称"
          style="width: 90%; margin-left: -13%"
          allow-clear
        />
        <a-tooltip placement="bottom">
          <template #title>添加用户</template>
          <a-button
            type="primary"
            shape="circle"
            @click="openAddUserDialog"
            :icon="h(PlusOutlined)"
          />
        </a-tooltip>
      </div>
      <div style="flex: 1; overflow-y: auto; margin-left: -5%">
        <div
          v-for="session in sessionList"
          :key="session.id"
          @click="selectSession(session.id, session)"
          :style="{
            padding: '8px 8px',
            cursor: 'pointer',
            background: selectedSessionId === session.id ? '#f0f7ff' : '#fff',
            borderBottom: '1px solid #f5f5f5',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }"
        >
          <a-avatar :src="session.avatarUrl" />
          <div style="flex: 1">
            <a-tooltip :title="session.sessionName">
              <div
                style="
                  font-weight: 500;
                  font-size: 12px;
                  max-width: 120px;
                  white-space: nowrap;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  cursor: pointer;
                "
              >
                {{ session.sessionName }}
              </div>
            </a-tooltip>
            <div
              style="
                font-size: 12px;
                color: #888;
                white-space: nowrap;
                overflow-x: hidden;
                text-overflow: ellipsis;
                width: 40px;
              "
            >
              {{ session.lastMessage }}
            </div>
          </div>
          <div
            style="
              font-size: 12px;
              color: #bbb;
              min-width: 60px;
              text-align: right;
            "
          >
            {{
              session.lastUpdated
                ? new Date(session.lastUpdated).toLocaleString()
                : ""
            }}
          </div>
        </div>
        <div
          v-if="!sessionList.length"
          style="text-align: center; color: #bbb; padding: 32px 0"
        >
          暂无会话
        </div>
      </div>
    </div>
    <!-- 右侧内容区域 -->
    <div
      style="
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      "
    >
      <div v-if="!selectedSessionId" style="color: #bbb; font-size: 18px">
        请选择会话
      </div>
      <template v-else>
        <!-- 历史消息区域 -->
        <div
          ref="messageListContainer"
          style="
            flex: 1;
            width: 100%;
            overflow-y: auto;
            padding: 24px;
            display: flex;
            flex-direction: column;
          "
          @scroll.passive=""
        >
          <div
            v-for="msg in messageList"
            :key="msg.messageId"
            :style="{
              display: 'flex',
              flexDirection:
                userStore.userId == msg.userId ? 'row-reverse' : 'row',
              alignItems: 'flex-start',
              marginBottom: '16px',
            }"
            :data-message-id="msg.messageId"
            :data-read-user-ids="msg.readUserIds"
            :data-user-id="msg.userId"
          >
            <a-avatar :src="msg.avatarUrl" />
            <div style="max-width: 60%; margin: 0 8px">
              <div
                v-if="userStore.userId == msg.userId"
                style="
                  display: flex;
                  justify-content: right;
                  gap: 6px;
                  margin-bottom: 2px;
                "
              >
                <div style="font-size: 12px; color: #bbb; min-width: 80px">
                  {{ new Date(msg.timestamp).toLocaleString() }}
                </div>
                <span style="font-size: 12px; color: #888">{{
                  msg.nickName
                }}</span>
              </div>
              <div
                v-else
                style="
                  display: flex;
                  align-items: center;
                  gap: 6px;
                  margin-bottom: 2px;
                "
              >
                <span style="font-size: 12px; color: #888">{{
                  msg.nickName
                }}</span>
                <div style="font-size: 12px; color: #bbb; min-width: 80px">
                  {{ new Date(msg.timestamp).toLocaleString() }}
                </div>
              </div>
              <div v-if="msg.messageType === 'message'">
                <div
                  style="
                    background: #f5f5f5;
                    border-radius: 6px;
                    padding: 8px 12px;
                    word-break: break-all;
                  "
                >
                  {{ msg.messageContent }}
                </div>
                <div v-if="msg.userId == userStore.userId">
                  <div v-if="currentSession.type == 'single'">
                    <div style="color: #999" v-if="allIsRead(msg.readUserIds)">
                      已读
                    </div>
                    <div style="color: blue" v-else>未读</div>
                  </div>
                  <div v-else>
                    <div v-if="allIsRead(msg.readUserIds)">全部已读</div>
                    <a-popover
                      @mouseenter="getGroupReadDetail(msg.messageId)"
                      title="消息接收人列表"
                    >
                      <template #content>
                        <div
                          style="display: flex; width: 500px; max-height: 300px"
                        >
                          <div
                            style="
                              border-right: 1px solid #ccc;
                              overflow-y: auto;
                              flex: 1;
                              padding: 10px;
                            "
                          >
                            <div>{{ unReadList.length }} 人未读</div>
                            <div v-for="item in unReadList">
                              <div style="display: flex; padding-top: 5px">
                                <div>
                                  <a-avatar
                                    :src="item.avatarUrl"
                                    style="margin-right: 8px"
                                  />
                                </div>
                                <div>{{ item.nickName }}</div>
                              </div>
                            </div>
                          </div>
                          <div style="overflow-y: auto; flex: 1; padding: 10px">
                            <div>{{ readList.length }} 人已读</div>
                            <div v-for="item in readList">
                              <div style="display: flex; padding-top: 5px">
                                <div>
                                  <a-avatar
                                    :src="item.avatarUrl"
                                    style="margin-right: 8px"
                                  />
                                </div>
                                <div>{{ item.nickName }}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </template>
                      <div
                        style="cursor: pointer; color: blue"
                        v-if="!allIsRead(msg.readUserIds)"
                      >
                        {{
                          currentSession.participantIds.length -
                          msg.readUserIds.length
                        }}
                        人未读
                      </div>
                    </a-popover>
                  </div>
                </div>
              </div>

              <div v-else-if="msg.messageType === 'file'">
                <div
                  style="
                    background: #f5f5f5;
                    border-radius: 6px;
                    padding: 8px 12px;
                    word-break: break-all;
                  "
                >
                  <!-- 图片 -->
                  <template
                    v-if="
                      [
                        'jpg',
                        'jpeg',
                        'png',
                        'gif',
                        'bmp',
                        'webp',
                        'svg',
                      ].includes((msg.messageFile.suffix || '').toLowerCase())
                    "
                  >
                    <a-image
                      :src="msg.messageFile.fileUrl"
                      :alt="
                        msg.messageFile.originalName || msg.messageFile.fileName
                      "
                      style="
                        max-width: 180px;
                        max-height: 120px;
                        border-radius: 4px;
                      "
                    />
                    <div style="font-size: 12px; color: #aaa">
                      {{
                        msg.messageFile.originalName || msg.messageFile.fileName
                      }}
                      ({{ (msg.messageFile.size / 1024).toFixed(2) }} KB)
                    </div>
                  </template>
                  <!-- 视频 -->
                  <template
                    v-else-if="
                      ['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(
                        (msg.messageFile.suffix || '').toLowerCase()
                      )
                    "
                  >
                    <video
                      :src="msg.messageFile.fileUrl"
                      controls
                      style="
                        max-width: 220px;
                        max-height: 160px;
                        border-radius: 4px;
                      "
                    />
                    <div style="font-size: 12px; color: #aaa">
                      {{
                        msg.messageFile.originalName || msg.messageFile.fileName
                      }}
                      ({{ (msg.messageFile.size / 1024).toFixed(2) }} KB)
                    </div>
                  </template>
                  <!-- 音频 -->
                  <template
                    v-else-if="
                      ['mp3', 'wav', 'ogg', 'aac', 'flac'].includes(
                        (msg.messageFile.suffix || '').toLowerCase()
                      )
                    "
                  >
                    <audio
                      :src="msg.messageFile.fileUrl"
                      controls
                      style="width: 180px"
                    />
                    <div style="font-size: 12px; color: #aaa">
                      {{
                        msg.messageFile.originalName || msg.messageFile.fileName
                      }}
                      ({{ (msg.messageFile.size / 1024).toFixed(2) }} KB)
                    </div>
                  </template>
                  <!-- 其他文件 -->
                  <template v-else>
                    <a
                      :href="msg.messageFile.fileUrl"
                      target="_blank"
                      style="color: #1677ff"
                    >
                      {{
                        msg.messageFile.originalName || msg.messageFile.fileName
                      }}
                    </a>
                    <div style="font-size: 12px; color: #aaa">
                      ({{ (msg.messageFile.size / 1024).toFixed(2) }} KB)
                    </div>
                  </template>
                </div>
                <div v-if="msg.userId == userStore.userId">
                  <div v-if="currentSession.type == 'single'">
                    <div style="color: #999" v-if="allIsRead(msg.readUserIds)">
                      已读
                    </div>
                    <div style="color: blue" v-else>未读</div>
                  </div>
                  <div v-else>
                    <div v-if="allIsRead(msg.readUserIds)">全部已读</div>
                    <a-popover
                      @mouseenter="getGroupReadDetail(msg.messageId)"
                      title="消息接收人列表"
                    >
                      <template #content>
                        <div
                          style="display: flex; width: 500px; max-height: 300px"
                        >
                          <div
                            style="
                              border-right: 1px solid #ccc;
                              overflow-y: auto;
                              flex: 1;
                              padding: 10px;
                            "
                          >
                            <div style="margin-bottom: 10px;">{{ unReadList.length }} 人未读</div>
                            <div v-for="item in unReadList">
                              <div style="display: flex; padding-top: 20px">
                                <div>
                                  <a-avatar
                                    :src="item.avatarUrl"
                                    style="margin-right: 8px"
                                  />
                                </div>
                                <div>{{ item.nickName }}</div>
                              </div>
                            </div>
                          </div>
                          <div style="overflow-y: auto; flex: 1; padding: 10px">
                            <div style="margin-bottom: 10px;">{{ readList.length }} 人已读</div>
                            <div v-for="item in readList">
                              <div style="display: flex; padding-top: 20px">
                                <div>
                                  <a-avatar
                                    :src="item.avatarUrl"
                                    style="margin-right: 8px"
                                  />
                                </div>
                                <div>{{ item.nickName }}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </template>
                      <div
                        style="cursor: pointer; color: blue"
                        v-if="!allIsRead(msg.readUserIds)"
                      >
                        {{
                          currentSession.participantIds.length -
                          msg.readUserIds.length
                        }}
                        人未读
                      </div>
                    </a-popover>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <!-- 底部输入区域 -->
        <div
          style="
            width: 100%;
            padding: 16px 24px;
            border-top: 1px solid #eee;
            display: flex;
            align-items: flex-end;
            gap: 8px;
            background: #fafbfc;
          "
        >
          <a-textarea
            v-model:value="messageInput"
            placeholder="请输入消息"
            auto-size
            style="flex: 1; resize: none"
          />
          <a-upload
            v-model:file-list="fileList"
            name="file"
            :multiple="false"
            :show-upload-list="false"
            action="/api/v1/common/upload"
            :headers="headers"
            @change="handleUpload"
          >
            <a-button>选择文件</a-button>
          </a-upload>
          <a-button type="primary" @click="handleSendMessage">发送</a-button>
        </div>
      </template>
    </div>
    <!-- 添加用户弹窗 -->
    <a-modal
      v-model:open="showAddUserDialog"
      title="添加用户"
      @cancel="closeAddUserDialog"
      :footer="null"
      :width="600"
    >
      <a-radio-group
        @change="messageTypeChange"
        v-model:value="addUserType"
        style="margin-bottom: 16px"
      >
        <a-radio value="single">私聊</a-radio>
        <a-radio value="group">群聊</a-radio>
      </a-radio-group>
      <div v-if="addUserType === 'single'">
        <a-select
          show-search
          v-model:value="addUserValue"
          :options="addUserOptions"
          :loading="addUserLoading"
          placeholder="请输入用户名"
          style="width: 100%"
          @search="handleAddUserSearch"
          :filter-option="false"
          :option-label-prop="'label'"
        >
          <template #option="data">
            <div style="display: flex">
              <a-avatar
                :src="data.avatar"
                size="small"
                style="margin-right: 8px"
              />
              <div style="margin-top: 1px">
                {{ data.label }}
              </div>
            </div>
          </template>
        </a-select>
        <div style="margin-top: 16px; text-align: right">
          <a-button
            type="primary"
            :disabled="!addUserValue"
            @click="handleAddUser"
            >添加</a-button
          >
        </div>
      </div>
      <div v-else>
        <div
          style="
            margin-bottom: 12px;
            display: flex;
            gap: 8px;
            align-items: center;
          "
        >
          <a-input
            v-model:value="groupName"
            placeholder="群聊名称（可不填）"
            allow-clear
            style="width: 180px"
          />
          <a-input
            v-model:value="usersSearch"
            placeholder="搜索用户昵称"
            style="width: 200px"
            @pressEnter="handleUsersSearch"
            allow-clear
          />
          <a-button type="primary" @click="handleUsersSearch">搜索</a-button>
        </div>
        <a-table
          :dataSource="usersList"
          :rowKey="'id'"
          :pagination="false"
          size="small"
          :row-selection="{
            type: 'checkbox',
            selectedRowKeys: selectedGroupUserIds,
            onChange: onSelectChange,
          }"
        >
          <a-table-column type="selection" width="40" />
          <a-table-column title="头像" key="avatarUrl" width="48">
            <template #default="{ record }">
              <a-avatar :src="record.avatarUrl" />
            </template>
          </a-table-column>
          <a-table-column title="昵称" dataIndex="nickName" key="nickName" />
          <a-table-column
            title="描述"
            dataIndex="description"
            key="description"
          />
        </a-table>
        <div style="margin: 12px 0; text-align: right">
          <a-pagination
            :current="usersPageNum"
            :pageSize="usersPageSize"
            :total="usersTotal"
            show-size-changer
            :pageSizeOptions="['10', '20', '50']"
            @change="handleUsersPageChange"
            @showSizeChange="handleUsersPageChange"
            style="display: inline-block"
          />
        </div>
        <div style="text-align: right">
          <a-button
            type="primary"
            :disabled="!selectedGroupUserIds.length"
            @click="handleAddGroup"
            >添加</a-button
          >
        </div>
      </div>
    </a-modal>
  </div>
</template>
