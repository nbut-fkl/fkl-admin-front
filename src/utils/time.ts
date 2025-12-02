/**
 * 时间格式化工具函数
 */

/**
 * 格式化时间戳
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的时间字符串
 */
export function formatTime(timestamp: number | string): string {
  if (!timestamp) return '-';
  
  const date = new Date(Number(timestamp));
  
  // 检查日期是否有效
  if (isNaN(date.getTime())) return '-';
  
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  const oneHour = 60 * 60 * 1000;
  const oneMinute = 60 * 1000;
  
  // 如果是今天
  if (diff < oneDay && date.toDateString() === now.toDateString()) {
    if (diff < oneHour) {
      const minutes = Math.floor(diff / oneMinute);
      return `${minutes}分钟前`;
    } else {
      const hours = Math.floor(diff / oneHour);
      return `${hours}小时前`;
    }
  }
  
  // 如果是昨天
  const yesterday = new Date(now.getTime() - oneDay);
  if (date.toDateString() === yesterday.toDateString()) {
    return `昨天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
  
  // 其他情况显示完整日期
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

/**
 * 格式化日期（仅显示日期部分）
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的日期字符串
 */
export function formatDate(timestamp: number | string): string {
  if (!timestamp) return '-';
  
  const date = new Date(Number(timestamp));
  
  if (isNaN(date.getTime())) return '-';
  
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

/**
 * 格式化时间（仅显示时间部分）
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的时间字符串
 */
export function formatTimeOnly(timestamp: number | string): string {
  if (!timestamp) return '-';
  
  const date = new Date(Number(timestamp));
  
  if (isNaN(date.getTime())) return '-';
  
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  
  return `${hours}:${minutes}:${seconds}`;
}

