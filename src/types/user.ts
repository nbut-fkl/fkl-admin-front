// 用户数据接口
export interface User {
  id: number;
  username: string;
  nickName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  avatarType: number;
  createTime: string;
  disabled: boolean;
  lastLoginTime: string;
  loginCount: number;
  bitrthday: string;
  gender: number;
  description: string;
}

// 查询参数接口
export interface UserQueryParams {
  pageNum: number;
  pageSize: number;
  username?: string;
  nickName?: string;
  gender?: number | null;
  filterMySelf?: boolean;
  role?:string
}

// 分页响应接口
export interface UserListResponse {
  records: User[];
  total: number;
  size: number;
  current: number;
  pages: number;
} 