import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function savePipeline(data:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/save',
        method: 'post',
        data
    })
}

export function listPipeline(data:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/list',
        method: 'post',
        data
    })
}

export function deletePipeline(id:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/delete',
        method: 'get',
        params: { id }
    })
}

export function copyPipeline(id:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/copy',
        method: 'get',
        params: { id }
    })
}


export function mergeConflict(pipelineId:any,pipelineLogId:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/mergeConflict',
        method: 'get',
        params: { pipelineId,pipelineLogId }
    })
}

export function detailPipeline(id:any,pipelineLogId:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/detail',
        method: 'get',
        params: { 
            id,
            pipelineLogId
         }
    })
}

export function manualAuthentication(data:any):any {
    return request<ResponseResult>({
        url: '/devopsPipeline/manualAuthentication',
        method: 'post',
        data
    })
}