import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function shareSpaceAction(data:any):any {
    return request<ResponseResult>({
        url: '/shareSpace/action',
        method: 'post',
        data
    })
}

export function shareSpaceLog(data:any):any {
    return request<ResponseResult>({
        url: '/shareSpace/log',
        method: 'post',
        data
    })
}