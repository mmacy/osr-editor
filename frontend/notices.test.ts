import { expect, test } from 'vitest'

import { completeNotices } from './notices.ts'

const HEADER = '# Licenses\n\nThe app bundles dependencies which contain the following licenses:\n'

test('an entry without license text takes its supplement', () => {
  const markdown = `${HEADER}\n## alpha - 1.0.0 (MIT)\n\nAlpha text\n\n## bravo - 2.0.0 (MIT)\n\n## charlie - 3.0.0 (ISC)\n\nCharlie text\n`
  const completed = completeNotices(markdown, { bravo: 'Bravo supplement' })
  expect(completed).toBe(
    `${HEADER}\n## alpha - 1.0.0 (MIT)\n\nAlpha text\n\n## bravo - 2.0.0 (MIT)\n\nBravo supplement\n\n## charlie - 3.0.0 (ISC)\n\nCharlie text\n`,
  )
})

test('the last entry without license text takes its supplement too', () => {
  const completed = completeNotices(`${HEADER}\n## bravo - 2.0.0 (MIT)\n`, {
    bravo: 'Bravo supplement',
  })
  expect(completed).toContain('## bravo - 2.0.0 (MIT)\n\nBravo supplement')
})

test('an entry with neither license text nor a supplement fails the build', () => {
  const markdown = `${HEADER}\n## @scope/delta - 1.0.0 (MIT)\n\n## echo - 1.0.0\n`
  expect(() => completeNotices(markdown, {})).toThrow(/no license text for @scope\/delta, echo/)
})

test('entries that already have text pass through unchanged', () => {
  const markdown = `${HEADER}\n## alpha - 1.0.0 (MIT)\n\nAlpha text\n`
  expect(completeNotices(markdown, { alpha: 'unused' })).toBe(markdown)
})
