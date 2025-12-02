import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function createApprovalCustomApplication(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustomApplication/create',
        method: 'post',
        data,
        headers: {
            'Content-Type': 'application/json'
        },
    })
}


export function listApprovalCustomApplication(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustomApplication/list',
        method: 'post',
        data,
    })
}
export function cancelApprovalCustomApplication(id:any):any {
    return request<ResponseResult>({
        url: '/approvalCustomApplication/cancel',
        method: 'get',
        params: { id },
    })
}

export function removeApprovalCustomApplication(id:any):any {
    return request<ResponseResult>({
        url: '/approvalCustomApplication/remove',
        method: 'get',
        params: { id }
    })
}
