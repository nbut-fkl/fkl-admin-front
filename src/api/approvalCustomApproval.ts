import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function listApprovalCustomApproval(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustomApproval/list',
        method: 'post',
        data,
    })
}

export function approvalCustomApproval(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustomApproval/handle',
        method: 'post',
        data,
    })
}
