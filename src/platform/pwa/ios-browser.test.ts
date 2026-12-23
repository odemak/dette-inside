import { expect, test } from 'vitest'
import { describeIosBrowser } from './ios-browser'

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '

test.each([
  [`${iphone}Version/26.0 Mobile/15E148 Safari/604.1`, 'Safari'],
  [`${iphone}CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`, 'Chrome'],
  [`${iphone}FxiOS/143.0 Mobile/15E148 Safari/605.1.15`, 'Firefox'],
  [`${iphone}Version/18.0 EdgiOS/140.0.0.0 Mobile/15E148 Safari/604.1`, 'Edge'],
  [`${iphone}Mobile/15E148`, 'ce navigateur'],
])('names the iPhone browser of %s', (userAgent, browser) => {
  expect(describeIosBrowser(userAgent)).toEqual({ browser, system: 'iOS' })
})

test('ignores other systems', () => {
  expect(describeIosBrowser('Mozilla/5.0 (Linux; Android 16) Chrome/140.0 Mobile')).toBeNull()
})
