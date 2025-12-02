// 发送请求的响应结构
export interface ResponseResult<T = any> {
    code: number;
    message: string;
    data: T;
  }