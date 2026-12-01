// Follows the device's light or dark setting before the first paint, so there is no flash.
// Kept as its own file (not an inline <script> in index.html) so the site's security headers
// can require every script to come from this origin, with no inline-script exception needed.
document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
document.documentElement.classList.add('js')
// The background shade used to be a visitor's choice. It is fixed now; clear any old pick.
try { localStorage.removeItem('resolve.bg') } catch (e) {}
