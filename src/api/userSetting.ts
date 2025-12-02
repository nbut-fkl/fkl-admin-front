import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function getUserSetting():any {
    return request<ResponseResult>({
        url: '/user-setting/data',
        method: 'get',
    })
}
