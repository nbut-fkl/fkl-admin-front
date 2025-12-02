<script setup lang="ts">
import { ref } from 'vue';
import { onMounted } from 'vue';
import { shareSpaceLog } from '@/api/shareSpace';

// 操作类型映射
const actionTypeMap = {
    1: { label: '上传文件', color: '#67c23a' },
    2: { label: '下载文件', color: '#409eff' },
    3: { label: '文件详情', color: '#909399' },
    4: { label: '删除文件', color: '#f56c6c' },
    5: { label: '修改文件', color: '#e6a23c' },
    6: { label: '移动文件', color: '#9c27b0' },
    7: { label: '复制文件', color: '#ff9800' },
    8: { label: '分享文件', color: '#4caf50' },
    10: { label: '创建文件夹', color: '#2196f3' },
    16: { label: '上传文件初始化', color: '#607d8b' },
    17: { label: '查询层级列表数据', color: '#795548' }
}

// 结果状态映射
const resultMap = {
    0: { label: '成功', color: '#67c23a' },
    1: { label: '失败', color: '#f56c6c' }
}

const dataList = ref([])
const total = ref(0)
const loading = ref(false)
const expandedRows = ref(new Set()) // 记录展开的行

const queryData = ref({
    actionList: [],
    startTime: null,
    endTime: null,
    keyword: '',
    clientIp: '',
    sort: 1, // 1.按照时间降序  2.按照时间升序
    pageSize: 10,
    pageNum: 1
})

// 切换日志数据展开状态
const toggleLogData = (id: string) => {
    if (expandedRows.value.has(id)) {
        expandedRows.value.delete(id)
    } else {
        expandedRows.value.add(id)
    }
}

// 格式化时间
const formatTime = (time: string) => {
    if (!time) return '-'
    return new Date(time).toLocaleString('zh-CN')
}

// 获取操作类型信息
const getActionTypeInfo = (type: number) => {
    return actionTypeMap[type] || { label: '未知', color: '#909399' }
}

// 获取结果状态信息
const getResultInfo = (result: number) => {
    return resultMap[result] || { label: '未知', color: '#909399' }
}

const handLogs = async () => {
    loading.value = true
    try {
        const data = await shareSpaceLog(queryData.value)
        dataList.value = data.dataList
        total.value = data.total
    } catch (error) {
        console.error('获取日志失败:', error)
    } finally {
        loading.value = false
    }
}

// 分页变化
const handlePageChange = (page: number) => {
    queryData.value.pageNum = page
    handLogs()
}

// 每页显示数量变化
const handlePageSizeChange = () => {
    queryData.value.pageNum = 1 // 重置到第一页
    handLogs()
}

// 搜索
const handleSearch = () => {
    queryData.value.pageNum = 1
    handLogs()
}

// 重置搜索
const handleReset = () => {
    queryData.value = {
        actionList: [],
        startTime: null,
        endTime: null,
        keyword: '',
        clientIp: '',
        sort: 1,
        pageSize: 10,
        pageNum: 1
    }
    handLogs()
}

onMounted(() => {
    handLogs()
})
</script>

<template>
    <div class="share-space-log">
        <!-- 搜索区域 -->
        <div class="search-area">
            <!-- 操作类型单独一行 -->
            <div class="action-type-row">
                <label class="action-type-label">操作类型:</label>
                <div class="action-checkboxes">
                    <label v-for="(info, type) in actionTypeMap" :key="type" class="checkbox-item">
                        <input 
                            type="checkbox" 
                            :value="Number(type)"
                            v-model="queryData.actionList"
                        >
                        <span>{{ info.label }}</span>
                    </label>
                </div>
            </div>
            
            <!-- 其他搜索条件一行 -->
            <div class="other-search-row">
                <div class="form-item">
                    <label>关键词:</label>
                    <input 
                        type="text" 
                        v-model="queryData.keyword" 
                        placeholder="请输入关键词"
                        class="input-field"
                    >
                </div>
                <div class="form-item">
                    <label>客户端IP:</label>
                    <input 
                        type="text" 
                        v-model="queryData.clientIp" 
                        placeholder="请输入IP地址"
                        class="input-field"
                    >
                </div>
                <div class="form-item">
                    <label>排序:</label>
                    <select v-model="queryData.sort" class="select-field">
                        <option :value="1">时间降序</option>
                        <option :value="2">时间升序</option>
                    </select>
                </div>
                <div class="search-buttons">
                    <button @click="handleSearch" class="btn btn-primary">搜索</button>
                    <button @click="handleReset" class="btn btn-default">重置</button>
                </div>
            </div>
        </div>

        <!-- 日志列表 -->
        <div v-load="loading" class="log-list">
            <div v-if="dataList.length === 0" class="empty">暂无数据</div>
            <div v-else class="log-items">
                <div 
                    v-for="item in dataList" 
                    :key="item.id" 
                    class="log-item"
                >
                    <div class="log-header">
                        <div class="log-info">
                            <span class="user-name">{{ item.nickName || '未知用户' }}</span>
                            <span 
                                class="action-type" 
                                :style="{ backgroundColor: getActionTypeInfo(item.actionType).color }"
                            >
                                {{ getActionTypeInfo(item.actionType).label }}
                            </span>
                            <span 
                                class="result-status"
                                :style="{ backgroundColor: getResultInfo(item.result).color }"
                            >
                                {{ getResultInfo(item.result).label }}
                            </span>
                            <span class="time">{{ formatTime(item.createTime) }}</span>
                        </div>
                        <div class="log-meta">
                            <span class="ip">IP: {{ item.clientIp || '-' }}</span>
                            <span class="user-agent">{{ item.userAgent || '-' }}</span>
                        </div>
                    </div>

                    <!-- 失败原因 -->
                    <div v-if="item.failReason" class="fail-reason">
                        <strong>失败原因:</strong> {{ item.failReason }}
                    </div>

                    <!-- 日志数据 -->
                    <div v-if="item.logData" class="log-data">
                        <div class="log-data-header">
                            <strong>日志数据:</strong>
                            <button 
                                @click="toggleLogData(item.id)"
                                class="toggle-btn"
                            >
                                {{ expandedRows.has(item.id) ? '收起' : '展开' }}
                            </button>
                        </div>
                        <div 
                            v-if="expandedRows.has(item.id)"
                            class="log-data-content"
                        >
                            <pre class="log-data-text">{{ item.logData }}</pre>
                        </div>
                        <div v-else class="log-data-preview">
                            <pre class="log-data-text">{{ item.logData.substring(0, 200) }}{{ item.logData.length > 200 ? '...' : '' }}</pre>
                        </div>
                    </div>

                    <!-- 高亮日志数据 -->
                    <div v-if="item.highlightLogData" class="highlight-log-data">
                        <div class="log-data-header">
                            <strong>高亮数据:</strong>
                            <button 
                                @click="toggleLogData(item.id + '_highlight')"
                                class="toggle-btn"
                            >
                                {{ expandedRows.has(item.id + '_highlight') ? '收起' : '展开' }}
                            </button>
                        </div>
                        <div 
                            v-if="expandedRows.has(item.id + '_highlight')"
                            class="log-data-content"
                        >
                            <div class="log-data-text" v-html="item.highlightLogData"></div>
                        </div>
                        <div v-else class="log-data-preview">
                            <div class="log-data-text" v-html="item.highlightLogData.substring(0, 200) + (item.highlightLogData.length > 200 ? '...' : '')"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 分页 -->
        <div v-if="total > 0" class="pagination">
            <div class="pagination-left">
                <span class="page-size-label">每页显示:</span>
                <select v-model="queryData.pageSize" @change="handlePageSizeChange" class="page-size-select">
                    <option :value="10">10条</option>
                    <option :value="20">20条</option>
                    <option :value="50">50条</option>
                    <option :value="100">100条</option>
                </select>
                <span class="total-info">共 {{ total }} 条记录</span>
            </div>
            <div class="pagination-center">
                <button 
                    @click="handlePageChange(queryData.pageNum - 1)"
                    :disabled="queryData.pageNum <= 1"
                    class="btn btn-default btn-sm"
                >
                    上一页
                </button>
                <span class="page-info">
                    第 {{ queryData.pageNum }} 页，共 {{ Math.ceil(total / queryData.pageSize) }} 页
                </span>
                <button 
                    @click="handlePageChange(queryData.pageNum + 1)"
                    :disabled="queryData.pageNum >= Math.ceil(total / queryData.pageSize)"
                    class="btn btn-default btn-sm"
                >
                    下一页
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.share-space-log {
    padding: 20px;
}

.search-area {
    background: #f5f7fa;
    padding: 20px;
    border-radius: 8px;
    margin-bottom: 20px;
}

/* 操作类型行 */
.action-type-row {
    display: flex;
    align-items: flex-start;
    gap: 15px;
    margin-bottom: 20px;
    padding-bottom: 15px;
    border-bottom: 1px solid #e4e7ed;
}

.action-type-label {
    font-weight: 500;
    min-width: 80px;
    margin-top: 8px;
    color: #303133;
}

.action-checkboxes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 8px;
    flex: 1;
}

.checkbox-item {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    font-size: 13px;
    padding: 4px 6px;
    border-radius: 3px;
    transition: background-color 0.2s;
}

.checkbox-item:hover {
    background-color: #f0f2f5;
}

.checkbox-item input[type="checkbox"] {
    margin: 0;
    width: 14px;
    height: 14px;
}

.checkbox-item span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* 其他搜索条件行 */
.other-search-row {
    display: flex;
    align-items: center;
    gap: 15px;
    flex-wrap: wrap;
}

.form-item {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 200px;
}

.form-item label {
    font-weight: 500;
    min-width: 70px;
    color: #303133;
}

.input-field, .select-field {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    font-size: 14px;
    min-width: 120px;
}

.search-buttons {
    display: flex;
    gap: 10px;
    margin-left: auto;
}

.btn {
    padding: 8px 16px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s;
}

.btn-primary {
    background: #409eff;
    color: white;
}

.btn-primary:hover {
    background: #337ecc;
}

.btn-default {
    background: #f5f7fa;
    color: #606266;
    border: 1px solid #dcdfe6;
}

.btn-default:hover {
    background: #ecf5ff;
    color: #409eff;
}

.btn-default:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.log-list {
    margin-bottom: 20px;
    overflow-y: auto;
    max-height: 40vh;
}


.log-items {
    display: flex;
    flex-direction: column;
    gap: 15px;
}

.log-item {
    background: white;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.log-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 15px;
    flex-wrap: wrap;
    gap: 10px;
}

.log-info {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

.user-name {
    font-weight: 600;
    color: #303133;
}

.action-type, .result-status {
    padding: 4px 8px;
    border-radius: 4px;
    color: white;
    font-size: 12px;
    font-weight: 500;
}

.time {
    color: #909399;
    font-size: 14px;
}

.log-meta {
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 12px;
    color: #909399;
}

.fail-reason {
    background: #fef0f0;
    border: 1px solid #fbc4c4;
    border-radius: 4px;
    padding: 10px;
    margin-bottom: 15px;
    color: #f56c6c;
}

.log-data, .highlight-log-data {
    margin-bottom: 15px;
}

.log-data-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
}

.toggle-btn {
    background: none;
    border: 1px solid #dcdfe6;
    padding: 4px 8px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    color: #606266;
}

.toggle-btn:hover {
    background: #f5f7fa;
}

.log-data-content, .log-data-preview {
    background: #f8f9fa;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 15px;
}

.log-data-text {
    margin: 0;
    font-family: 'Courier New', monospace;
    font-size: 13px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-all;
    color: #606266;
}

/* 高亮样式 */
.log-data-text :deep(.highlight) {
    background-color: #ffeb3b;
    color: #333;
    padding: 2px 4px;
    border-radius: 3px;
    font-weight: bold;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 20px;
    padding: 15px 0;
    border-top: 1px solid #e4e7ed;
}

.pagination-left {
    display: flex;
    align-items: center;
    gap: 10px;
}

.page-size-label {
    font-size: 14px;
    color: #606266;
}

.page-size-select {
    padding: 4px 8px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    font-size: 14px;
    background: white;
    cursor: pointer;
}

.total-info {
    font-size: 14px;
    color: #909399;
}

.pagination-center {
    display: flex;
    align-items: center;
    gap: 15px;
}

.page-info {
    color: #606266;
    font-size: 14px;
}

.btn-sm {
    padding: 6px 12px;
    font-size: 13px;
}
</style>
