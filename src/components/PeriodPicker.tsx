import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel, shiftMonth } from '../finance'

type Props = {
  month: string
  comparison: string | null
  onMonth: (month: string) => void
  onComparison: (month: string | null) => void
  showComparison: boolean
}

export function PeriodPicker({ month, comparison, onMonth, onComparison, showComparison }: Props) {
  function choose(value: string, change: (month: string) => void) {
    if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)) change(value + '-01')
  }
  return <section className="period-picker" aria-label="Periodi del riepilogo">
    <div><label htmlFor="selected-month">Mese selezionato</label><div className="month-controls">
      <button aria-label="Mese precedente" onClick={() => onMonth(shiftMonth(month, -1))}><ChevronLeft size={17} /></button>
      <input id="selected-month" type="month" value={month.slice(0, 7)} onChange={e => choose(e.target.value, onMonth)} />
      <button aria-label="Mese successivo" onClick={() => onMonth(shiftMonth(month, 1))}><ChevronRight size={17} /></button>
    </div></div>
    {showComparison && <div><label htmlFor="comparison-mode">Confronta con</label><div className="compare-controls">
      <select id="comparison-mode" value={comparison ? 'custom' : 'previous'} onChange={e => onComparison(e.target.value === 'previous' ? null : shiftMonth(month, -1))}>
        <option value="previous">Mese precedente · {monthLabel(shiftMonth(month, -1), true)}</option><option value="custom">Scegli un mese</option>
      </select>
      {comparison && <input aria-label="Mese di confronto" type="month" value={comparison.slice(0, 7)} onChange={e => choose(e.target.value, onComparison)} />}
    </div></div>}
  </section>
}
