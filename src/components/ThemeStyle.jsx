import { useContent } from '../context/ContentContext'
import { palette, tones, defaults } from '../data/palette'

export default function ThemeStyle() {
  const { data } = useContent()
  const colors = palette(data.theme)
  const value = key => /^#[a-f0-9]{6}$/i.test(colors[key]) ? colors[key] : defaults[key]
  const rules = []
  for (const mode of ['dark','light']) {
    const opposite = mode === 'dark' ? 'light' : 'dark'
    function paint(selector, tone) {
      const bg = value(tone === 'dark' ? 'ink' : 'sand')
      const text = value(tone + 'Text')
      const card = value(tone + 'Card')
      rules.push('[data-theme="' + mode + '"]' + selector +
        '{--bg:' + bg + ';--text:' + text + ';--bg-card:' + card +
        ';--logo-blend:' + (tone === 'light' ? 'multiply' : 'normal') + ';--accent:' + value('sand') + ';--bg-soft:' + card +
        ';--fg-strong:' + text + ';--fg-strong-ink:' + bg + ';}')
    }
    paint('', mode)
    for (const id of Object.keys(tones)) {
      const custom = data.theme?.sections?.[id]
      const tone = custom === 'dark' || custom === 'light' ? custom :
        (tones[id] === 'dark' ? mode : opposite)
      paint(' .story section#' + id, tone)
    }
  }
  return <style>{rules.join('\n')}</style>
}
