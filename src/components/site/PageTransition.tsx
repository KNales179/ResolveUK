import { Suspense, useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { PageSkeleton } from '../ui/Skeleton'

const scrollForLocation = (hash: string) => {
  if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  else window.scrollTo(0, 0)
}

// Renders the current route. A page simply appears when it has arrived: no entrance animation (the
// homepage hero keeps its own). Handles the scroll-to-top (or to a #hash target) on every navigation.
export function PageTransition() {
  const location = useLocation()
  const outlet = useOutlet()

  useEffect(() => {
    scrollForLocation(location.hash)
    // location.key changes on every navigation, including a hash-only change (e.g. /#how from
    // /), which location.pathname alone would miss.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key])

  // Like Fico: each page has its own loading boundary, so while a page's code is still on its way
  // the header and footer stay put and only this area shows a skeleton.
  return (
    <Suspense
      key={location.pathname}
      fallback={
        <div className="min-h-svh pt-24">
          <PageSkeleton />
        </div>
      }
    >
      {outlet}
    </Suspense>
  )
}
