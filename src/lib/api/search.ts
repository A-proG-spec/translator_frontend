import { api } from '../http'
import type { SearchResponse } from '../../types/search'

export function searchSegments(
  q: string,
  limit: number,
  offset: number,
): Promise<SearchResponse> {
  return api<SearchResponse>(
    `/search?q=${encodeURIComponent(q)}&limit=${limit}&offset=${offset}`,
  )
}