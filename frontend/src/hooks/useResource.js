import { useEffect, useState } from 'react'

export function useResource(load, { enabled = true, interval = 0, active } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    let timer
    setState({ data: null, error: null, loading: true })
    async function read() {
      try {
        const data = await load(controller.signal)
        if (controller.signal.aborted) return
        setState({ data, error: null, loading: false })
        if (interval && (!active || active(data))) timer = setTimeout(read, interval)
      } catch (error) {
        if (controller.signal.aborted) return
        setState(previous => ({ ...previous, error, loading: false }))
        if (interval) timer = setTimeout(read, interval)
      }
    }
    read()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [load, enabled, revision, interval, active])
  return { ...state, reload: () => setRevision(value => value + 1) }
}
