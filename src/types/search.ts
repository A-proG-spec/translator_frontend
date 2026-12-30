export interface SearchResult {
  meeting_id: string
  meeting_title: string
  segment_id: string
  seq: number
  original_text: string
  translated_text: string | null
  edited_text: string | null
  speaker: string | null
  start_ms: number
  end_ms: number
}

export interface SearchResponse {
  results: SearchResult[]
  limit: number
  offset: number
}