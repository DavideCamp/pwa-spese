import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'

const trend = [
  { month: 'Jul', income: 4450, spent: 2390 },
  { month: 'Aug', income: 4720, spent: 2810 },
  { month: 'Sep', income: 4590, spent: 2550 },
  { month: 'Oct', income: 5120, spent: 2960 },
  { month: 'Nov', income: 4890, spent: 2680 },
  { month: 'Dec', income: 5230, spent: 2470 },
]

export default function CashFlowChart() {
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
