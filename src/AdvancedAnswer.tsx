export type InputKind = 'multi' | 'rank' | 'rating' | 'budget'
type Props = { kind: InputKind; options:string[]; value:string; change:(value:string)=>void; submit:(value:string)=>void }
export default function AdvancedAnswer({kind,options,value,change,submit}:Props) {
  const selected = value ? value.split(' · ') : []
  const order = selected.length === options.length && selected.every(v => options.includes(v)) ? selected : options
  function move(index:number, offset:number) {
    const next = [...order]
    next.splice(index + offset, 0, ...next.splice(index,1))
    change(next.join(' · '))
  }
  if (kind === 'rank') return <div className="advanced-answer"><ol>{order.map((item,i) => <li key={item}>{item}
    <button disabled={!i} aria-label={item+' önceliğini yükselt'} onClick={() => move(i,-1)}>↑</button>
    <button disabled={i===order.length-1} aria-label={item+' önceliğini düşür'} onClick={() => move(i,1)}>↓</button></li>)}</ol>
    <button className="button-primary" onClick={() => submit(order.join(' · '))}>Sıralamayı kaydet</button></div>
  if (kind === 'multi') {
    function toggle(option:string) {
      const none = options[0]
      const next = option === none ? [none] : selected.includes(option) ? selected.filter(v => v!==option) : [...selected.filter(v => v!==none),option]
      change(next.join(' · '))
    }
    return <div className="advanced-answer">{options.map(option => <label key={option}><input type="checkbox" checked={selected.includes(option)} onChange={() => toggle(option)}/>{option}</label>)}
      <button className="button-primary" disabled={!value} onClick={() => submit(value)}>Seçimleri kaydet</button></div>
  }
  return <div className="advanced-answer">{options.map(option => <label key={option}><input type="radio" name="advanced-choice" checked={value===option} onChange={() => change(option)}/>{option}</label>)}
    <button className="button-primary" disabled={!value} onClick={() => submit(value)}>Yanıtla ve devam et</button></div>
}
