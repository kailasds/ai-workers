import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Pager } from './pager'

/**
 * In-component paging for a list (content-rules.md §3). Returns the visible slice.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useListPage<T>(rows: T[], size: number) {
  // The page belongs to the list at its current length; a filter that changes the length starts over.
  const [state, setState] = useState({ page: 1, length: rows.length })
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const current = state.length === rows.length ? Math.min(state.page, pages) : 1
  const setPage = (page: number) => setState({ page, length: rows.length })
  return { page: current, setPage, size, total: rows.length, visible: rows.slice((current - 1) * size, current * size) }
}

/** The list's pager in a bordered footer, shown only when the list runs past one page. */
export function ListPager({ p, label, className, order = 'ranked' }: { p: { page: number; setPage: (n: number) => void; size: number; total: number }; label: string; className?: string; order?: 'time' | 'ranked' }) {
  if (p.total <= p.size) return null
  return (
    <div className={cn('border-t px-5 py-3', className)}>
      <Pager page={p.page} pageSize={p.size} total={p.total} onPage={p.setPage} order={order} label={label} />
    </div>
  )
}
