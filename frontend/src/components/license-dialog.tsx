// The Open Game License in the app. The catalogs the editor displays are Open
// Game Content compiled by osrlib, and the OGL requires a copy of the license
// with every display of that content, so each screen that shows catalog
// entries offers this button in its header. The text is osrlib's packaged
// copy, served by the backend; the editor keeps no copy of its own.
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { loadCatalogLicense } from '@/lib/catalogs'

function LicenseText() {
  const [text, setText] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    loadCatalogLicense().then(
      (loaded) => {
        if (live) setText(loaded)
      },
      () => {
        if (live) setFailed(true)
      },
    )
    return () => {
      live = false
    }
  }, [])
  if (failed) {
    return (
      <p className="text-destructive text-sm">
        The editor could not load the license. Close this dialog and try again.
      </p>
    )
  }
  if (text === null) return <p className="text-sm text-muted-foreground">Loading the license…</p>
  return (
    <ScrollArea className="max-h-[60vh] overflow-y-auto rounded-md border bg-muted/50 p-3">
      <div className="text-xs whitespace-pre-wrap" data-testid="license-text">
        {text}
      </div>
    </ScrollArea>
  )
}

export function OpenGameLicenseButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Open Game License
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Open Game License</DialogTitle>
            <DialogDescription>
              The monsters, items, treasure types, and encounter tables the editor displays are Open
              Game Content from osrlib, compiled from the Old-School Essentials System Reference
              Document and used under this license.
            </DialogDescription>
          </DialogHeader>
          <LicenseText />
        </DialogContent>
      </Dialog>
    </>
  )
}
