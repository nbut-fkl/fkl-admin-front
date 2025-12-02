import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function handleCheckIn(data:any):any {
    return request<ResponseResult>({
        url: '/checkIn/handle',
        method: 'post',
        data
    })
}

export function getDayCheckInData(date:any):any {
    return request<ResponseResult>({
        url: '/checkIn/day',
        method: 'get',
        params: {
            date
        }
    })
}

export function checkInside(longitude:any,latitude:any):any {
    return request<ResponseResult>({
        url: '/checkIn/inside',
        method: 'get',
        params:{
            longitude,
            latitude
        }
    })
}

export function getStaticeList(date:any,mode:any):any {
    return request<ResponseResult>({
        url: '/checkIn/static',
        method: 'get',
        params:{
            date,
            mode
        }
    })
}

