import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function listPipelieLog(data:any):any {
    return request<ResponseResult>({
        url: '/devopsLog/list',
        method: 'post',
        data
    })
}


export function backPipeline(data:any):any {
    return request<ResponseResult>({
        url: '/devopsLog/back',
        method: 'post',
        data
    })
}
