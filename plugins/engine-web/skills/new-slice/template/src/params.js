// The page's URL parameters, read by one pure function so node can test them. index.html lists what
// each one is for.
export function readParams(search = '') {
  const params = new URLSearchParams(search)
  const seed = Number.parseInt(params.get('seed') ?? '', 10)
  // Anything that is not <width>x<height> with both above zero is ignored: the overlays then stay
  // visible, which shows at a glance that the page is not in capture mode.
  // shortcut: no upper limit, and a browser gives a smaller canvas than asked when the size is beyond what the GPU allows; add a limit if a saved frame ever comes out smaller than the capture size.
  const size = /^([1-9]\d*)x([1-9]\d*)$/.exec(params.get('capture') ?? '')
  return {
    seed: Number.isFinite(seed) ? seed : 1,
    selftest: params.get('selftest') === '1',
    shadows: params.get('shadows') !== '0',
    capture: size ? { width: Number(size[1]), height: Number(size[2]) } : null,
  }
}
