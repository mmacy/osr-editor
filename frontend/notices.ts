// Completes the third-party notices file that Vite's build.license option
// writes. Vite copies each bundled package's LICENSE file, but a package that
// declares a license in package.json without including a LICENSE file gets a
// heading and no text. The license still requires its notice to travel with
// the code, so this plugin fills those entries from SUPPLEMENTS and fails the
// build when a bundled package has neither a LICENSE file nor a supplement.
import type { Plugin } from 'vite'

export const NOTICES_FILE_NAME = 'THIRD-PARTY-NOTICES.md'

// Keyed by npm package name. Each text is the license the package declares in
// package.json, with the author the package names there.
export const SUPPLEMENTS: Record<string, string> = {
  'react-remove-scroll-bar': `MIT License

Copyright (c) Anton Korzunov <thekashey@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
}

// Vite writes each entry as "## <name> - <version> (<license>)", followed by
// the license text when it found a LICENSE file.
const ENTRY_HEADING = /^## (.+?) - \S+(?: \(.*\))?$/

export function completeNotices(markdown: string, supplements: Record<string, string>): string {
  const lines = markdown.split('\n')
  const output: string[] = []
  const missing: string[] = []
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    output.push(line)
    const heading = ENTRY_HEADING.exec(line)
    if (!heading) continue
    let next = index + 1
    while (next < lines.length && lines[next].trim() === '') next++
    const hasText = next < lines.length && !lines[next].startsWith('## ')
    if (hasText) continue
    const supplement = supplements[heading[1]]
    if (supplement === undefined) {
      missing.push(heading[1])
      continue
    }
    output.push('', supplement.trim())
  }
  if (missing.length > 0) {
    throw new Error(
      `${NOTICES_FILE_NAME}: no license text for ${missing.join(', ')}. ` +
        'Add the license each package declares to SUPPLEMENTS in frontend/notices.ts.',
    )
  }
  return output.join('\n')
}

export function completeNoticesPlugin(): Plugin {
  return {
    name: 'osr-editor:complete-notices',
    // Post order runs after Vite's own license plugin has emitted the file.
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const asset = bundle[NOTICES_FILE_NAME]
        if (asset?.type !== 'asset') {
          this.error(`the build did not emit ${NOTICES_FILE_NAME}`)
        }
        const source =
          typeof asset.source === 'string' ? asset.source : new TextDecoder().decode(asset.source)
        asset.source = completeNotices(source, SUPPLEMENTS)
      },
    },
  }
}
