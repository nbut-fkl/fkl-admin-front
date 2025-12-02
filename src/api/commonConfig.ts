import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function checkInHandle(data:any):any {
    return request<ResponseResult>({
        url: '/common-config/checkIn',
        method: 'post',
        data
    })
}
