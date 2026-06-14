'use client';
import {
  BarChart as RBarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart as RAreaChart, Area, Cell, PieChart as RPieChart, Pie, Legend
} from 'recharts';

export const FunnelChart = ({ data, colors, tooltipStyle }) => (
  <ResponsiveContainer width="100%" height={220}>
    <RBarChart data={data} barSize={28} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
      <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
      <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
      <Tooltip {...tooltipStyle} />
      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
        {data.map((_, i) => (
          <Cell key={i} fill={colors[i]} opacity={0.9} />
        ))}
      </Bar>
    </RBarChart>
  </ResponsiveContainer>
);

export const PhasePieChart = ({ data, colors, tooltipStyle }) => (
  <ResponsiveContainer width="100%" height={200}>
    <RPieChart>
      <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
        {data.map((_, i) => <Cell key={i} fill={colors[i]} />)}
      </Pie>
      <Tooltip {...tooltipStyle} />
      <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
    </RPieChart>
  </ResponsiveContainer>
);

export const TimelineAreaChart = ({ data, tooltipStyle }) => (
  <ResponsiveContainer width="100%" height={200}>
    <RAreaChart data={data} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
      <defs>
        <linearGradient id="timelineGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
        </linearGradient>
      </defs>
      <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
      <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
      <Tooltip {...tooltipStyle} />
      <Area type="monotone" dataKey="count" name="Applications" stroke="#6366f1" strokeWidth={2} fill="url(#timelineGrad)" dot={false} />
    </RAreaChart>
  </ResponsiveContainer>
);
