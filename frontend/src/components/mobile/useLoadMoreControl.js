import { useCallback, useEffect, useState } from 'react';

export const useLoadMoreControl = ({ hasMore, loading, onLoadMore, scopeKey = null }) => {
    const [armedScope, setArmedScope] = useState(null);
    const armed = armedScope?.key === scopeKey;

    useEffect(() => {
        if (!hasMore || (armedScope && armedScope.key !== scopeKey)) {
            setArmedScope(null);
        }
    }, [hasMore, armedScope, scopeKey]);

    const requestLoad = useCallback(() => {
        if (!hasMore || loading) return;
        setArmedScope({ key: scopeKey });
    }, [hasMore, loading, scopeKey]);

    const triggerLoad = useCallback(() => {
        if (!hasMore || loading || !armed) return;
        setArmedScope(null);
        onLoadMore?.();
    }, [hasMore, loading, armed, onLoadMore]);

    return { armed, requestLoad, triggerLoad };
};
