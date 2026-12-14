import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Carga datos y vuelve a cargar cuando cambian `deps` (valores serializables).
 * Mientras recarga conserva los datos anteriores (útil al paginar).
 *
 * @param {(opts: {signal: AbortSignal}) => Promise<any>} fetcher
 * @param {any[]} deps
 * @returns {{data, error, loading, reload: () => void, setData: (updater) => void}}
 *
 * @example
 * const { data, loading, error } = useFetch(
 *   ({ signal }) => catalogService.getProducts({ page }, { signal }),
 *   [page],
 * )
 */
export function useFetch(fetcher, deps = []) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, data: null, error: null })
  const fetcherRef = useRef(fetcher)

  const requestKey = `${JSON.stringify(deps)}#${reloadCount}`

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    const controller = new AbortController()

    Promise.resolve()
      .then(() => fetcherRef.current({ signal: controller.signal }))
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, data, error: null })
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return
        setResult((prev) => ({ key: requestKey, data: prev.data, error }))
      })

    return () => controller.abort()
  }, [requestKey])

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  const setData = useCallback((updater) => {
    setResult((prev) => ({
      ...prev,
      data: typeof updater === 'function' ? updater(prev.data) : updater,
    }))
  }, [])

  const loading = result.key !== requestKey

  return { data: result.data, error: loading ? null : result.error, loading, reload, setData }
}
