import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'

import type { CashFlow } from '../finance'

export default function CashFlowChart({ months }: { months: CashFlow[] }) {
  const trend = months.map(row => ({
    month: new Date(row.month + 'T12:00:00').toLocaleDateString('en-IE', { month: 'short' }),
    income: row.external_income,
    spent: row.expenses,
  }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={trend} margin={{ top: 10, right: 4, left: -22, bottom: 0 }}>
        <defs>
          <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#171717" stopOpacity={0.1} /><stop offset="100%" stopColor="#171717" stopOpacity={0} /></linearGradient>
          <linearGradient id="spentFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a7a7a3" stopOpacity={0.16} /><stop offset="100%" stopColor="#a7a7a3" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#eee" strokeDasharray="3 4" />
        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#999', fontSize: 12 }} dy={10} />
        <Tooltip formatter={(value) => `€ ${Number(value).toLocaleString('en-IE')}`} contentStyle={{ borderRadius: 12, border: '1px solid #eee', boxShadow: '0 8px 26px #0001', fontSize: 12 }} />
        <Area type="monotone" dataKey="income" stroke="#181818" strokeWidth={2.2} fill="url(#incomeFill)" />
        <Area type="monotone" dataKey="spent" stroke="#aaa9a4" strokeWidth={2} fill="url(#spentFill)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}
