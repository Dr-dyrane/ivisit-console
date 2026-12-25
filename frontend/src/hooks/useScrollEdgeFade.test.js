import { getScrollEdgeFade } from './useScrollEdgeFade';

test('short content and reached edges stay fully opaque', () => {
  expect(getScrollEdgeFade(0, 200, 300)).toEqual({start:0,end:0});
  expect(getScrollEdgeFade(0, 500, 300)).toEqual({start:0,end:16});
  expect(getScrollEdgeFade(200, 500, 300)).toEqual({start:16,end:0});
});
test('the whole clipped edge feathers only over the genuinely hidden distance', () => {
  expect(getScrollEdgeFade(70, 500, 300)).toEqual({start:16,end:16});
  expect(getScrollEdgeFade(7, 500, 300)).toEqual({start:7,end:16});
  expect(getScrollEdgeFade(195, 500, 300)).toEqual({start:16,end:5});
  expect(getScrollEdgeFade(-3,500,300)).toEqual({start:0,end:16});
  expect(getScrollEdgeFade(205,500,300)).toEqual({start:16,end:0});
});
