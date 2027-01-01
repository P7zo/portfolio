export const defaults = {
  sand:'#eae8df', ink:'#101010', darkText:'#eae8df', lightText:'#101010',
  darkCard:'#212121', lightCard:'#dedcd1'
}
export const tones = {
  home:'dark', about:'light', fields:'dark', work:'light',
  clients:'light', process:'dark', career:'light', contact:'dark'
}
export function palette(theme) {
  return { ...defaults, ...theme?.palette }
}
