import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function saveApprovalCustom(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustom/save',
        method: 'post',
        data
    })
}

export function getApprovalCustomDetail(id:any,path:any):any {
    return request<ResponseResult>({
        url: `/approvalCustom/detail`,
        method: 'get',
        params: {
            id,
            path
        }
    })
}

export function getApprovalCustomList(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustom/list',
        method: 'post',
        data
    })
}

export function generateApprovalCustom(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustom/generate',
        method: 'post',
        data
    })
}

export function removeApprovalCustom(id:any):any {
    return request<ResponseResult>({
        url: '/approvalCustom/remove',
        method: 'get',
        params: { id }
    })
}

export function enableApprovalCustom(id:any):any {
    return request<ResponseResult>({
        url: '/approvalCustom/enable',
        method: 'get',
        params: { id }
    })
}

export function saveApprovalCustomConfigData(data:any):any {
    return request<ResponseResult>({
        url: '/approvalCustom/configData',
        method: 'post',
        data
    })
}


