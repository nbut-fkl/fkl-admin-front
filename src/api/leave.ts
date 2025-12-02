import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function createLeave(data: any): any {
    return request<ResponseResult>({
        url: '/leave/application/create',
        method: 'post',
        data
    })
}
export function getLeaveList(data: any): any {
    return request<ResponseResult>({
        url: '/leave/application/list',
        method: 'post',
        data
    })
}
export function getHighlightedDiagram(processInstanceId: any): any {
    return request<ResponseResult>({
        url: '/leave/application/highlightedDiagram',
        method: 'get',
        params: {
            processInstanceId
        }
    })
}
export function getLeaveLogList(applicationId: any): any {
    return request<ResponseResult>({
        url: '/leave/log/list',
        method: 'get',
        params: {
            applicationId
        }
    })
}
export function cancelLeave(applicationId: any): any {
    return request<ResponseResult>({
        url: '/leave/application/cancel',
        method: 'get',
        params: {
            applicationId
        }
    })
}
export function removeLeave(applicationId: any): any {
    return request<ResponseResult>({
        url: '/leave/application/remove',
        method: 'get',
        params: {
            applicationId
        }
    })
}

export function getApprovalList(data:any): any {
    return request<ResponseResult>({
        url: '/leave/approval/list',
        method: 'post',
        data
    })
}

export function getApprovalDetail(id:any): any {
    return request<ResponseResult>({
        url: '/leave/approval/detail',
        method: 'get',
        params: {
            id
        }
    })
}

export function approvalHandle(id:any,isPass:any): any {
    return request<ResponseResult>({
        url: '/leave/approval/handle',
        method: 'get',
        params: {
            id,
            isPass
        }
    })
}

export function getLeaveDataOfTime(date:any): any {
    return request<ResponseResult>({
        url: '/leave/application/day',
        method: 'get',
        params: {
            date
        }
    })
}

