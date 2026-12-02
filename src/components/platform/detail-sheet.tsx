import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { PageContainer } from './page-container'

// Deep detail opens as its own page (content-rules.md §3), never a right-hand panel: the current
// page is set aside, the detail fills the content area with a back button, and closing it returns
// to the same scroll position. Each caller keeps control of `open` (often a URL parameter), so the
// browser's Back works wherever the caller already puts the detail in the URL.

const ROOT_ID = 'detail-root'
let openCount = 0

function setPageHidden(hidden: boolean) {
  openCount = Math.max(0, openCount + (hidden ? 1 : -1))
  if (openCount > 0) document.body.dataset.detailOpen = 'true'
  else delete document.body.dataset.detailOpen
}

/** The slot in the app shell the detail page renders into (next to `#main`). */
export function DetailRoot() {
  return <div id={ROOT_ID} />
}

export function DetailSheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'md',
  mode = 'page',
  bare = false,
}: {
  open: boolean
  onClose: () => void
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  /** Actions for the item; shown at the top right of the page. */
  footer?: React.ReactNode
  /** How wide a `panel` is; a page always uses the full content area. */
  width?: 'md' | 'lg' | '2xl'
  /** `panel` keeps a right-hand panel: only for a preview beside a canvas that must stay in view. */
  mode?: 'page' | 'panel'
  /** The content brings its own panels: no card or padding around it, so it lines up like any page. */
  bare?: boolean
}) {
  if (mode === 'panel') return <SidePanel open={open} onClose={onClose} title={title} description={description} footer={footer} width={width}>{children}</SidePanel>
  return <DetailPage open={open} onClose={onClose} title={title} description={description} footer={footer} width={width} bare={bare}>{children}</DetailPage>
}

type Props = { open: boolean; onClose: () => void; title: React.ReactNode; description?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width: 'md' | 'lg' | '2xl' }

function SidePanel({ open, onClose, title, description, children, footer, width }: Props) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent showCloseButton={false} className={cn('w-full gap-0', width === 'md' && 'data-[side=right]:sm:max-w-md', width === 'lg' && 'data-[side=right]:sm:max-w-lg', width === '2xl' && 'data-[side=right]:sm:max-w-2xl')}>
        <SheetHeader className="flex-row items-center gap-4 border-b px-6 py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <SheetTitle className="text-section">{title}</SheetTitle>
            {description ? <SheetDescription>{description}</SheetDescription> : <SheetDescription className="sr-only">Details</SheetDescription>}
          </div>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-sm" className="shrink-0" aria-label="Close"><X aria-hidden="true" /></Button>
          </SheetClose>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1 [&_[data-radix-scroll-area-viewport]>div]:!block">
          <div className="px-6 py-5">{children}</div>
        </ScrollArea>
        {footer && <SheetFooter className="flex-row border-t px-6">{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}

function DetailPage({ open, onClose, title, description, children, footer, bare = false }: Props & { bare?: boolean }) {
  const [root, setRoot] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => setRoot(document.getElementById(ROOT_ID)), [])

  useEffect(() => {
    if (!open) return
    const y = window.scrollY
    setPageHidden(true)
    window.scrollTo(0, 0)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      setPageHidden(false)
      requestAnimationFrame(() => window.scrollTo(0, y))
    }
    // onClose changes identity every render; the page should not re-open for that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open || !root) return null
  return createPortal(
    <PageContainer role="region" aria-label={typeof title === 'string' ? title : 'Details'}>
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="outline" size="icon" className="shrink-0" aria-label="Back" title="Back" onClick={onClose}>
            <ArrowLeft aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-page text-balance">{title}</h1>
            {description && <p className="mt-1 text-meta text-muted-foreground">{description}</p>}
          </div>
        </div>
        {footer && <div className="flex shrink-0 flex-wrap items-center gap-2">{footer}</div>}
      </header>
      {/* A full page: the content uses the whole content area, like any other page. */}
      {bare ? children : <div className="w-full rounded-xl border bg-card p-6">{children}</div>}
    </PageContainer>,
    root,
  )
}
