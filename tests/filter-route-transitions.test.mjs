import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isLeavingFilterExcludedPage } from '../docs/.vitepress/theme/utils/filterRouteTransitions.ts'

describe('isLeavingFilterExcludedPage', () => {
  test('leaving excluded to normal page', () => {
    assert.equal(
      isLeavingFilterExcludedPage('/video', '/other/contributing'),
      true
    )
    assert.equal(
      isLeavingFilterExcludedPage('/ai', '/other/contributing.html'),
      true
    )
    assert.equal(
      isLeavingFilterExcludedPage('/video', '/other/contributing/'),
      true
    )
    assert.equal(
      isLeavingFilterExcludedPage('/video', '/other/contributing', '/'),
      true
    )
    assert.equal(
      isLeavingFilterExcludedPage(
        '/other/contributing/foo',
        '/other/contributing'
      ),
      true
    )
  })

  test('not leaving when previousPath is nullish', () => {
    assert.equal(isLeavingFilterExcludedPage('/video', null), false)
    assert.equal(isLeavingFilterExcludedPage('/video', undefined), false)
    assert.equal(isLeavingFilterExcludedPage('/video', ''), false)
  })

  test('not leaving when previous page was not excluded', () => {
    assert.equal(isLeavingFilterExcludedPage('/video', '/ai'), false)
    assert.equal(isLeavingFilterExcludedPage('/video', '/other/FAQ'), false)
    assert.equal(
      isLeavingFilterExcludedPage('/video', '/other/contributing-extra'),
      false
    )
  })

  test('not leaving when currently excluded', () => {
    assert.equal(
      isLeavingFilterExcludedPage('/other/contributing', '/video'),
      false
    )
    assert.equal(
      isLeavingFilterExcludedPage('/other/contributing', '/other/contributing'),
      false
    )
    assert.equal(
      isLeavingFilterExcludedPage(
        '/other/contributing/',
        '/other/contributing'
      ),
      false
    )
    assert.equal(
      isLeavingFilterExcludedPage(
        '/other/contributing.html',
        '/other/contributing'
      ),
      false
    )
  })

  test('uses configured base with segment boundary', () => {
    assert.equal(
      isLeavingFilterExcludedPage(
        '/edit/video',
        '/edit/other/contributing',
        '/edit'
      ),
      true
    )
    assert.equal(
      isLeavingFilterExcludedPage(
        '/edit/video',
        '/edit/other/contributing.html',
        '/edit/'
      ),
      true
    )
    assert.equal(
      isLeavingFilterExcludedPage(
        '/editother/video',
        '/editother/other/contributing',
        '/edit'
      ),
      false
    )
    assert.equal(
      isLeavingFilterExcludedPage(
        '/edit/video',
        '/editother/other/contributing',
        '/edit'
      ),
      false
    )
  })
})
