<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from "vue";
import { message } from "ant-design-vue";
import {
  handleCheckIn,
  getDayCheckInData,
  checkInside,
  getStaticeList,
} from "@/api/checkIn";
import { getLeaveDataOfTime } from "@/api/leave";
import AMapLoader from "@amap/amap-jsapi-loader";
import { h } from "vue";
import { CalendarOutlined, ReloadOutlined, ClockCircleOutlined, InfoCircleOutlined } from "@ant-design/icons-vue";

const activeTab = ref("1");
const checkTime = ref<string | null>(null);
const currentTime = ref("");
const currentPosition = ref("");
const currentLocation = ref("");
const currentDayList = ref<any[]>([]);
declare global {
  interface Window {
    _AMapSecurityConfig: any;
  }
}
const updateTime = () => {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString(); // 只显示时分秒
};
const inside = ref(false);
const loadingLocation = ref(false); // 位置获取中

let timer: number | null = null;

const activeChange = () => {
  if (activeTab.value == "1") {
  } else if (activeTab.value == "2") {
    handleStaticeList(dayjs(new Date()), "month");
  }
};
onUnmounted(() => {
  if (timer) clearInterval(timer);
});

// 用户选择的请假ID
const selectedLeaveId = ref<number | null>(null);

// 判断当前请假是否需要签到还是签退
const currentLeaveOperation = computed(() => {
  // 如果没有选择请假，返回正常签到签退
  if (!selectedLeaveId.value) {
    return { type: 'normal', leave: null };
  }
  
  // 查找选中的请假记录
  const selectedLeave = activeLeaveList.value.find((leave: any) => leave && leave.id === selectedLeaveId.value);
  if (!selectedLeave) {
    return { type: 'normal', leave: null };
  }
  
  // 查找该请假记录对应的签到记录
  if (!currentDayList.value || !Array.isArray(currentDayList.value)) {
    return { type: 'checkIn', leave: selectedLeave };
  }
  
  const leaveCheckIns = currentDayList.value.filter((checkIn: any) => 
    checkIn && checkIn.leaveId === selectedLeaveId.value
  );
  
  // 如果没有签到记录，需要签到
  if (leaveCheckIns.length === 0) {
    return { type: 'checkIn', leave: selectedLeave };
  }
  
  // 检查是否有签到记录（类型：1,3,5,7）
  const hasCheckIn = leaveCheckIns.some((checkIn: any) => [1, 3, 5, 7].includes(checkIn.type));
  
  // 检查是否有签退记录（类型：2,4,6,8）
  const hasCheckOut = leaveCheckIns.some((checkIn: any) => [2, 4, 6, 8].includes(checkIn.type));
  
  // 如果有签到但没有签退，需要签退
  if (hasCheckIn && !hasCheckOut) {
    return { type: 'checkOut', leave: selectedLeave };
  }
  
  // 如果已经有签到和签退记录，不需要操作
  if (hasCheckIn && hasCheckOut) {
    return { type: 'completed', leave: selectedLeave };
  }
  
  // 如果只有签退没有签到，需要签到
  if (!hasCheckIn && hasCheckOut) {
    return { type: 'checkIn', leave: selectedLeave };
  }
  
  // 默认情况，需要签到
  return { type: 'checkIn', leave: selectedLeave };
});

const handleCheck = async () => {
  if (!currentLocation.value || !currentPosition.value) {
    message.error("暂未获取当前定位，请稍后重试");
    return;
  }
  
  // 构建签到数据
  const checkInData: any = {
    position: currentPosition.value,
    location: currentLocation.value,
  };
  
  // 如果选择了请假，则添加到签到数据中
  if (selectedLeaveId.value) {
    checkInData.leaveId = selectedLeaveId.value;
    
    // 根据当前操作类型设置flag字段
    if (currentLeaveOperation.value && currentLeaveOperation.value.type === 'checkIn') {
      checkInData.flag = true; // 签到
    } else if (currentLeaveOperation.value && currentLeaveOperation.value.type === 'checkOut') {
      checkInData.flag = false; // 签退
    }
  }
  
  await handleCheckIn(checkInData);
  handleDayCheckInData();
  
  if (!currentDayList.value || currentDayList.value.length == 0) {
    message.success("签到成功");
  } else {
    message.success("签退成功");
  }
};

const getLocationJs = async () => {
  loadingLocation.value = true;
  try {
    window._AMapSecurityConfig = {
      securityJsCode: "9e1bf91454c1875bc421482bacea678c",
    };
    // 初始化地图
    const AMap = await AMapLoader.load({
      key: "72bfaa85e6c8f4dec8f74ba0e6325326",
      version: "2.0",
      plugins: ["AMap.Geolocation", "AMap.Geocoder"], // 加载定位和地址解析插件
    });

    // 使用高德地图内置的Geolocation插件来获取当前定位
    const geolocation = new AMap.Geolocation({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
      convert: true,
      showButton: true,
      buttonPosition: "LB",
      showMarker: true,
      showCircle: true,
      panToLocation: true,
      zoomToAccuracy: true,
    });

    // 获取位置信息
    geolocation.getCurrentPosition(async (status: string, result: any) => {
      if (status === "complete") {
        // 获取经纬度成功
        const latitude = result.position.lat; // 纬度
        const longitude = result.position.lng; // 经度

        // 使用高德地图 Geocoder 进行逆地理编码获取地址信息
        const geocoder = new AMap.Geocoder({
          city: "全国", // 指定行政区划
        });

        const lnglat = new AMap.LngLat(longitude, latitude);
        geocoder.getAddress(lnglat, (status: string, result: any) => {
          if (status === "complete" && result.regeocode) {
            // 获取地址信息成功
            const address = result.regeocode.formattedAddress; // 完整地址
            currentLocation.value = longitude + "," + latitude;
            currentPosition.value = address; // 设置当前位置信息

            // 检查是否在范围内
            inside.value = checkInside(longitude, latitude);
            loadingLocation.value = false;
          } else {
            console.error("获取地址信息失败:", result);
            message.error("获取地址信息失败");
            loadingLocation.value = false;
          }
        });
      } else {
        console.error("获取位置失败:", result.message);
        message.error("获取地理位置失败: " + result.message);
        loadingLocation.value = false;
      }
    });
  } catch (e) {
    console.error("地图加载失败:", e);
    loadingLocation.value = false;
  }
};

const handleDayCheckInData = async () => {
  try {
    currentDayList.value = await getDayCheckInData(null);
  } catch (error) {
    console.error('获取打卡数据失败:', error);
    currentDayList.value = [];
  }
};

const leaveList = ref<any[]>([])
const leaveLoading = ref(false)
const handleLeaveDataOfTime = async () => {
  leaveLoading.value = true
  try {
    leaveList.value = await getLeaveDataOfTime(dayjs().format('YYYY-MM-DD'))
    

  } catch (error) {
    console.error('获取请假数据失败:', error)
    leaveList.value = []
    message.error('获取请假数据失败')
  } finally {
    leaveLoading.value = false
  }
}

onMounted(() => {
  // 确保数据初始化
  currentDayList.value = [];
  leaveList.value = [];
  
  getLocationJs();
  handleDayCheckInData();
  updateTime();
  timer = window.setInterval(updateTime, 1000);
  handleLeaveDataOfTime()
});

// 计算最后一条打卡数据
const lastCheckInData: any = computed(() => {
  if (!currentDayList.value || !Array.isArray(currentDayList.value) || currentDayList.value.length === 0) {
    return null;
  }
  return currentDayList.value[currentDayList.value.length - 1];
});
// 获取进行中的请假列表
const activeLeaveList = computed(() => {
  if (!leaveList.value || !Array.isArray(leaveList.value)) {
    return [];
  }
  return leaveList.value.filter((leave: any) => leave && !leave.finish);
});



// 按钮文案逻辑
const checkButtonText = computed(() => {
  // 如果是请假操作
  if (currentLeaveOperation.value && currentLeaveOperation.value.leave) {
    const operation = currentLeaveOperation.value.type;
    if (operation === 'checkIn') {
      return inside.value ? "请假签到" : "请假场外签到";
    } else {
      return inside.value ? "请假签退" : "请假场外签退";
    } 
  }
  
  // 如果是正常签到签退
  if (!lastCheckInData.value) {
    return inside.value ? "签到" : "场外签到";
  }
  
  // 检查是否有签到记录
  if (!currentDayList.value || !Array.isArray(currentDayList.value)) {
    return inside.value ? "签到" : "场外签到";
  }
  
  const hasCheckIn = currentDayList.value.some((checkIn: any) => [1, 3, 5, 7].includes(checkIn.type));
  
  // 如果没有签到记录，需要签到
  if (!hasCheckIn) {
    return inside.value ? "签到" : "场外签到";
  }
  
  // 如果有签到记录，继续签退
  return inside.value ? "签退" : "场外签退";
});

function typeText(type: number) {
  switch (type) {
    case 1:
      return "签到";
    case 2:
      return "签退";
    case 3:
      return "场外签到";
    case 4:
      return "场外签退";
    case 5:
      return "签到（迟到）";
    case 6:
      return "签退（早退）";
    case 7:
      return "场外签到（迟到）";
    case 8:
      return "场外签退（早退）";
    default:
      return "未知";
  }
}

// ------------------------------------------------统计-----------------------------------------------------
import dayjs, { Dayjs } from "dayjs";
import isBetween from "dayjs/plugin/isBetween";

dayjs.extend(isBetween);

const staticMap: any = ref(new Map());
const date = ref(dayjs());
const currentMode = ref("month");
const onPanelChange = (value: Dayjs, mode: string) => {
  date.value = value;
  handleStaticeList(date.value, mode);
};

const handleStaticeList = async (date: any, mode: any) => {
  const staticList = await getStaticeList(date, mode);
  currentMode.value = mode;
  if (mode == "year") {
    staticMap.value = new Map(
      staticList.map((item: any) => [item.month, item])
    );
  } else if (mode == "month") {
    staticMap.value = new Map(staticList.map((item: any) => [item.day, item]));
  }
};

const onSelect = async (date: any, { source }: any) => {
  if (source === "date") {
    if (currentMode.value == "month") {
      const dayData = await getDayCheckInData(dayjs(date));
      currentDayList.value = dayData || [];
      showDayModal.value = true;
    }
  }
};

const showDayModal = ref(false);

</script>

<template>
  <a-tabs style="max-height: 80vh;overflow-y: auto;" @change="activeChange" v-model:activeKey="activeTab">
    <a-tab-pane key="1" tab="签到/签出">
      <div style="margin-bottom: 24px; text-align: center">
        <div style="font-size: 16px; color: #888; margin-bottom: 8px">
          当前位置：
          <span v-if="loadingLocation" style="color: #222">
            <a-spin size="small" /> 正在获取位置...
          </span>
          <span v-else style="color: #222">
            {{ currentPosition || "（待获取）" }}
          </span>
        </div>
        <div
          style="
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 24px;
            letter-spacing: 1px;
          "
        >
          当前时间：{{ currentTime }}
        </div>
        <!-- 请假选择器 -->
        <div v-if="activeLeaveList.length > 0" style="margin-bottom: 16px; text-align: center">
          <div style="margin-bottom: 8px; color: #666; font-size: 14px">
            <InfoCircleOutlined style="margin-right: 4px" />
            请选择操作类型：
          </div>
          <a-select
            v-model:value="selectedLeaveId"
            placeholder="请选择请假记录或正常签到"
            style="width: 350px"
            :options="[
              { label: '正常签到/签退', value: null },
              ...activeLeaveList.map((leave: any) => ({
                label: `${dayjs(leave.startTime).format('MM-DD HH:mm')} - ${dayjs(leave.endTime).format('MM-DD HH:mm')} (${leave.reason || '无原因'})`,
                value: leave.id
              }))
            ]"
            allowClear
          />
          
          <!-- 选中请假详情 -->
          <div v-if="currentLeaveOperation && currentLeaveOperation.leave" style="margin-top: 12px; padding: 12px; background: #f0f8ff; border-radius: 6px; border: 1px solid #d6e4ff; display: inline-block;">
            <div style="font-weight: 500; color: #1890ff; margin-bottom: 8px;">
              <ClockCircleOutlined style="margin-right: 4px" />
              请假详情
            </div>
            <div style="font-size: 13px; color: #666; line-height: 1.6;">
              <div>请假ID：{{ currentLeaveOperation.leave.id }}</div>
              <div>开始时间：{{ currentLeaveOperation.leave.startTime ? dayjs(currentLeaveOperation.leave.startTime).format('YYYY-MM-DD HH:mm') : '-' }}</div>
              <div>结束时间：{{ currentLeaveOperation.leave.endTime ? dayjs(currentLeaveOperation.leave.endTime).format('YYYY-MM-DD HH:mm') : '-' }}</div>
              <div>总时长：{{ currentLeaveOperation.leave.totalHours ? `${currentLeaveOperation.leave.totalHours}小时` : '-' }}</div>
              <div>请假原因：{{ currentLeaveOperation.leave.reason || '无原因' }}</div>
              <div style="margin-top: 8px; font-weight: 500; color: #1890ff;">
                当前操作：{{ 
                  currentLeaveOperation.type === 'checkIn' ? '需要签到 (flag: true)' : 
                  currentLeaveOperation.type === 'checkOut' ? '需要签退 (flag: false)' : 
                  '已完成签到签退'
                }}
              </div>
            </div>
          </div>
        </div>
        
        <div style="position: relative; display: inline-block" class="check-in-button">
          <a-button
            type="primary"
            shape="circle"
            size="large"
            style="
              width: 120px;
              height: 120px;
              font-size: 28px;
              margin-bottom: 16px;
              position: relative;
              overflow: hidden;
            "
            @click="handleCheck"
          >
            <template v-if="loadingLocation">
              <div
                style="
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  height: 100%;
                "
              >
                <a-spin size="large" />
                <span style="font-size: 16px; color: #666; margin-top: 8px"
                  >定位中</span
                >
              </div>
            </template>
            <template v-else>
              <div style="display: flex; flex-direction: column; align-items: center;">
                <div>{{ checkButtonText }}</div>
                <div v-if="currentLeaveOperation && currentLeaveOperation.leave" style="font-size: 12px; margin-top: 4px; opacity: 0.8;">
                  请假{{ currentLeaveOperation.leave.id }}
                </div>
                <div v-else-if="selectedLeaveId === null" style="font-size: 12px; margin-top: 4px; opacity: 0.8;">
                  正常签到
                </div>
              </div>
            </template>
          </a-button>
          <div
            v-if="loadingLocation"
            style="
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              height: 100%;
              background: rgba(255, 255, 255, 0.5);
              border-radius: 50%;
              z-index: 2;
            "
          ></div>
        </div>
      </div>
      <!-- 新增：当天打卡情况表格 -->
      <div style="margin: 0 auto; width: 100%">
        <h3 style="margin: 16px 0 8px 0">当天打卡情况</h3>
        <a-table
          :dataSource="currentDayList"
          :pagination="false"
          rowKey="id"
          bordered
          size="small"
        >
          <a-table-column
            title="签到时间"
            dataIndex="createTime"
            key="createTime"
          />
          <a-table-column
            title="类型"
            key="type"
            :customRender="({ text }) => typeText(text)"
            dataIndex="type"
          />
          <a-table-column 
            title="请假ID" 
            dataIndex="leaveId" 
            key="leaveId"
            :customRender="({ text }) => text ? `请假${text}` : '-'"
          />
          <a-table-column 
            title="请假状态" 
            dataIndex="flag" 
            key="flag"
            :customRender="({ text, record }) => {
              if (!record.leaveId) return '-';
              if (text === true) {
                return h('span', { style: { color: '#52c41a', fontWeight: '500' } }, '签到');
              } else if (text === false) {
                return h('span', { style: { color: '#1890ff', fontWeight: '500' } }, '签退');
              }
              return '-';
            }"
          />
          <a-table-column title="位置" dataIndex="position" key="position" />
          <a-table-column title="经纬度" dataIndex="location" key="location" />
        </a-table>
      </div>
      <!-- end -->
      
      <!-- 新增：当天请假情况表格 -->
      <div style="margin: 24px auto; width: 100%">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px">
          <h3 style="margin: 0; color: #1890ff; font-weight: 500">
            <CalendarOutlined style="margin-right: 8px" />
            当天请假情况
            <span v-if="leaveList.length > 0" style="font-size: 12px; color: #666; margin-left: 8px">
              (共 {{ leaveList.length }} 条记录)
            </span>
          </h3>
          <a-button 
            type="link" 
            size="small" 
            @click="handleLeaveDataOfTime"
            :loading="leaveLoading"
          >
            <ReloadOutlined />
            刷新
          </a-button>
        </div>
        <a-table
          :dataSource="leaveList"
          :pagination="false"
          rowKey="id"
          bordered
          size="small"
          :loading="leaveLoading"
          :row-class-name="(record, index) => (index % 2 === 0 ? 'even-row' : 'odd-row')"
          :locale="{
            emptyText: '暂无请假记录'
          }"
        >
          <a-table-column
            title="请假开始时间"
            dataIndex="startTime"
            key="startTime"
            :customRender="({ text }) => text ? dayjs(text).format('YYYY-MM-DD HH:mm') : '-'"
          />
          <a-table-column
            title="请假结束时间"
            dataIndex="endTime"
            key="endTime"
            :customRender="({ text }) => text ? dayjs(text).format('YYYY-MM-DD HH:mm') : '-'"
          />
          <a-table-column
            title="请假总小时数"
            dataIndex="totalHours"
            key="totalHours"
            :customRender="({ text }) => text ? `${text}小时` : '-'"
          />
          <a-table-column
            title="请假原因"
            dataIndex="reason"
            key="reason"
            :ellipsis="{ showTitle: false }"
            :customRender="({ text }) => h('span', { title: text }, text || '-')"
          />
          <a-table-column
            title="状态"
            key="finish"
            :customRender="({ text }) => {
              const statusMap = {
                true: { text: '已结束', color: '#52c41a' },
                false: { text: '进行中', color: '#1890ff' }
              };
              const statusInfo = statusMap[text] || { text: '未知', color: '#999' };
              return h('span', { style: { color: statusInfo.color, fontWeight: '500' } }, statusInfo.text);
            }"
            dataIndex="finish"
          />
          <a-table-column
            title="创建时间"
            dataIndex="createTime"
            key="createTime"
            :customRender="({ text }) => text ? dayjs(text).format('YYYY-MM-DD HH:mm') : '-'"
          />
          <a-table-column
            title="签到记录"
            key="checkInCount"
            :customRender="({ record }) => {
              if (!currentDayList.value || !Array.isArray(currentDayList.value)) {
                return '0次';
              }
              const count = currentDayList.value.filter((checkIn: any) => checkIn && checkIn.leaveId === record.id).length;
              return count > 0 ? `${count}次` : '0次';
            }"
          />
          <a-table-column
            title="当前状态"
            key="currentStatus"
            :customRender="({ record }) => {
              if (record.finish) return h('span', { style: { color: '#52c41a' } }, '已结束');
              
              const now = dayjs();
              const startTime = dayjs(record.startTime);
              const endTime = dayjs(record.endTime);
              
              // 如果当前时间不在请假时间范围内
              if (!now.isBetween(startTime, endTime, null, '[]')) {
                return h('span', { style: { color: '#999' } }, '未到时间');
              }
              
              // 安全检查currentDayList
              if (!currentDayList.value || !Array.isArray(currentDayList.value)) {
                return h('span', { style: { color: '#1890ff', fontWeight: '500' } }, '需要签到');
              }
              
              // 查找该请假记录对应的签到记录
              const leaveCheckIns = currentDayList.value.filter((checkIn: any) => 
                checkIn && checkIn.leaveId === record.id
              );
              
              if (leaveCheckIns.length === 0) {
                return h('span', { style: { color: '#1890ff', fontWeight: '500' } }, '需要签到');
              } else if (leaveCheckIns.length === 1) {
                return h('span', { style: { color: '#fa8c16', fontWeight: '500' } }, '需要签退');
              } else {
                return h('span', { style: { color: '#52c41a' } }, '已完成');
              }
            }"
          />
          <a-table-column
            title="操作"
            key="action"
            :customRender="({ record }) => {
              if (record.finish) return '-';
              return h('a-button', {
                type: 'link',
                size: 'small',
                onClick: () => {
                  selectedLeaveId.value = record.id;
                  // 滚动到签到按钮位置
                  document.querySelector('.check-in-button')?.scrollIntoView({ behavior: 'smooth' });
                }
              }, '选择此请假');
            }"
          />

        </a-table>
      </div>
      <!-- end -->
    </a-tab-pane>
    <a-tab-pane key="2" tab="统计">
      <div style="width: 100%; height: 70vh; overflow-y: auto">
        <a-calendar
          :mode="currentMode"
          @select="onSelect"
          :value="date"
          @panelChange="onPanelChange"
        >
          <template #dateCellRender="{ current }">
            <div v-if="staticMap.get(dayjs(current).date())">
              <template v-if="staticMap.get(dayjs(current).date()).firstData">
                <div style="font-weight: bold">签到</div>
                <div>
                  时间：{{
                    staticMap.get(dayjs(current).date()).firstData.createTime
                  }}
                </div>
                <div>
                  类型：{{
                    typeText(
                      staticMap.get(dayjs(current).date()).firstData.type
                    )
                  }}
                </div>
                <div>
                  位置：{{
                    staticMap.get(dayjs(current).date()).firstData.position
                  }}
                </div>
                <div>
                  经纬度：{{
                    staticMap.get(dayjs(current).date()).firstData.location
                  }}
                </div>
              </template>
              <div v-else>暂无签到记录</div>
              <template v-if="staticMap.get(dayjs(current).date()).lastData">
                <div style="font-weight: bold; margin-top: 4px">签退</div>
                <div>
                  时间：{{
                    staticMap.get(dayjs(current).date()).lastData.createTime
                  }}
                </div>
                <div>
                  类型：{{
                    typeText(staticMap.get(dayjs(current).date()).lastData.type)
                  }}
                </div>
                <div>
                  位置：{{
                    staticMap.get(dayjs(current).date()).lastData.position
                  }}
                </div>
                <div>
                  经纬度：{{
                    staticMap.get(dayjs(current).date()).lastData.location
                  }}
                </div>
              </template>
              <div v-else>暂无签退</div>
            </div>
            <div v-else>无</div>
          </template>
          <template #monthCellRender="{ current }">
            <template v-if="staticMap.get(dayjs(current).month() + 1)">
              <div>
                正常：{{
                  staticMap.get(dayjs(current).month() + 1).normal ?? 0
                }}
              </div>
              <div>
                迟到：{{ staticMap.get(dayjs(current).month() + 1).late ?? 0 }}
              </div>
              <div>
                早退：{{ staticMap.get(dayjs(current).month() + 1).early ?? 0 }}
              </div>
              <div>
                未打卡次数：{{
                  staticMap.get(dayjs(current).month() + 1).absent ?? 0
                }}
              </div>
            </template>
            <template v-else>
              <div>无数据</div>
            </template>
          </template>
        </a-calendar>
      </div>
    </a-tab-pane>
    <a-tab-pane key="3" tab="设置">
      <!-- 设置内容，后续实现 -->
    </a-tab-pane>
  </a-tabs>

  <!-- 日期签到记录弹窗 -->
  <a-modal
    v-model:open="showDayModal"
    title="签到记录详情"
    :footer="null"
    width="900px"
    :bodyStyle="{ padding: '24px' }"
  >
    <div v-if="currentDayList.length > 0">
      <div style="margin-bottom: 16px; color: #666; font-size: 14px">
        共 {{ currentDayList.length }} 条签到记录
      </div>
      <a-table
        :dataSource="currentDayList"
        :pagination="false"
        rowKey="id"
        bordered
        size="middle"
        :row-class-name="
          (record, index) => (index % 2 === 0 ? 'even-row' : 'odd-row')
        "
      >
        <a-table-column
          title="签到时间"
          dataIndex="createTime"
          key="createTime"
          width="180"
          :customRender="
            ({ text }) => dayjs(text).format('YYYY-MM-DD HH:mm:ss')
          "
        />
        <a-table-column
          title="类型"
          key="type"
          width="120"
          :customRender="
            ({ text }) => {
              const typeMap = {
                1: { text: '签到', color: '#52c41a' },
                2: { text: '签退', color: '#1890ff' },
                3: { text: '场外签到', color: '#fa8c16' },
                4: { text: '场外签退', color: '#722ed1' },
                5: { text: '签到（迟到）', color: '#f5222d' },
                6: { text: '签退（早退）', color: '#eb2f96' },
                7: { text: '场外签到（迟到）', color: '#fa541c' },
                8: { text: '场外签退（早退）', color: '#a0d911' },
              };
              const typeInfo = typeMap[text] || { text: '未知', color: '#999' };
              return h(
                'span',
                { style: { color: typeInfo.color, fontWeight: '500' } },
                typeInfo.text
              );
            }
          "
          dataIndex="type"
        />
        <a-table-column
          title="位置"
          dataIndex="position"
          key="position"
          :ellipsis="{ showTitle: false }"
          :customRender="({ text }) => h('span', { title: text }, text)"
        />
        <a-table-column
          title="经纬度"
          dataIndex="location"
          key="location"
          width="150"
          :customRender="
            ({ text }) =>
              h(
                'code',
                {
                  style: {
                    background: '#f5f5f5',
                    padding: '2px 4px',
                    borderRadius: '3px',
                  },
                },
                text
              )
          "
        />
      </a-table>
    </div>
    <div v-else style="text-align: center; padding: 40px; color: #999">
      <a-empty description="暂无签到记录" />
    </div>
  </a-modal>
</template>

<style scoped>
.even-row {
  background-color: #fafafa;
}

.odd-row {
  background-color: #ffffff;
}

.even-row:hover,
.odd-row:hover {
  background-color: #e6f7ff !important;
}
</style>

