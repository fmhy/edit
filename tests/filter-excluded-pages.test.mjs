/**
 *  Copyright (c) 2025 taskylizard. Apache License 2.0.
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

let isFilterExcludedPage

try {
  ;({ isFilterExcludedPage } =
    await import('../docs/.vitepress/theme/utils/filterExcludedPages.ts'))
} catch (error) {
  // Older Node builds cannot load .ts without type stripping. Skip the suite
  // there, but let a genuinely missing helper fail the test run.
  if (error?.code !== 'ERR_UNKNOWN_FILE_EXTENSION') throw error
}

const cases = [
  ['matches the exact Contribution Guide route', '/other/contributing', true],
  ['matches a trailing slash', '/other/contributing/', true],
  ['matches repeated trailing slashes', '/other/contributing///', true],
  ['matches the .html route', '/other/contributing.html', true],
  [
    'matches the .html route with a trailing slash',
    '/other/contributing.html/',
    true
  ],
  [
    'matches a route under the configured base',
    '/edit/other/contributing',
    true,
    '/edit'
  ],
  [
    'matches a .html route under a trailing-slash base',
    '/edit/other/contributing.html',
    true,
    '/edit/'
  ],
  [
    'normalizes repeated trailing slashes on the base',
    '/edit/other/contributing',
    true,
    '/edit///'
  ],
  ['treats a root base as a no-op', '/other/contributing', true, '/'],
  ['rejects a resource page', '/video', false],
  ['rejects another tool page', '/system-tools', false],
  ['rejects the other index', '/other', false],
  ['rejects another docs page', '/other/FAQ', false],
  ['rejects a name prefix', '/other/contributing-extra', false],
  ['rejects a nested path', '/other/contributing/foo', false],
  ['rejects a nested index file', '/other/contributing/index.html', false],
  ['rejects the markdown source path', '/other/contributing.md', false],
  [
    'requires a segment boundary when stripping the base',
    '/editother/other/contributing',
    false,
    '/edit'
  ],
  [
    'rejects a hyphenated base prefix',
    '/edit-other/other/contributing',
    false,
    '/edit'
  ],
  ['rejects the base route itself', '/edit', false, '/edit'],
  ['rejects the base root route', '/edit/', false, '/edit'],
  ['rejects a resource under the base', '/edit/video', false, '/edit'],
  ['rejects the root route', '/', false, '/']
]

describe('filterExcludedPages', () => {
  if (!isFilterExcludedPage) {
    test(
      'route matcher',
      { skip: 'Node cannot load TypeScript source files' },
      () => {}
    )
    return
  }

  for (const [name, path, expected, base] of cases) {
    test(name, () => {
      assert.equal(isFilterExcludedPage(path, base), expected)
    })
  }
})
