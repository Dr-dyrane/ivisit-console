import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useLoadMoreControl } from './useLoadMoreControl';

test('load more is armed only for its originating scope; ordinary callers still work', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'); document.body.appendChild(host); const root=createRoot(host);
  const onLoadMore=jest.fn(); let current;
  const View=props=>{current=useLoadMoreControl({hasMore:true,loading:false,onLoadMore,...props});return null;};
  const render=props=>act(async()=>root.render(<View {...props}/>));
  try {
    await render({scopeKey:'A'}); expect(current.armed).toBe(false);
    await act(async()=>current.requestLoad()); expect(current.armed).toBe(true);
    await render({scopeKey:'B'}); expect(current.armed).toBe(false);
    await act(async()=>current.triggerLoad()); expect(onLoadMore).not.toHaveBeenCalled();
    await render({scopeKey:'A'}); expect(current.armed).toBe(false);
    await act(async()=>current.requestLoad()); await act(async()=>current.triggerLoad()); expect(onLoadMore).toHaveBeenCalledTimes(1);
    await render({}); await act(async()=>current.requestLoad()); await act(async()=>current.triggerLoad()); expect(onLoadMore).toHaveBeenCalledTimes(2);
  } finally { await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
