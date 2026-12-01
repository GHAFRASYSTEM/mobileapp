import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors }        from '@/constants/Colors';
import { api }              from '@/services/api';
import { usePayDues }       from '@/hooks/dues/usePayDues';
import { DuesSummaryCard }  from '../Cards/DuesSummaryCard';
import { AllCaughtUp }      from '../Cards/AllCaughtUp';
import { PayButton }        from '../Buttons/PayButton';

type YM = { year: number; month: number };

type DuesStatus = {
  paid:               boolean;
  label:              string;
  amount:             number;
  amount_per_month?:  number;
  currency:           string;
  month:              number;
  year:               number;
  payment:            unknown;
  paid_through?:      YM | null;
  paid_through_label?: string | null;
  months_paid_ahead?: number;
  advance_months?:    YM[];
  max_advance_months?: number;
};

const QUICK = [1, 3, 6, 12];
const key = (m: YM) => m.year * 100 + m.month;
const next = (m: YM): YM => (m.month === 12 ? { year: m.year + 1, month: 1 } : { year: m.year, month: m.month + 1 });
const short = (m: YM) => new Date(Date.UTC(m.year, m.month - 1, 1)).toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export function DuesTab() {
  const C = useColors();

  const [status,   setStatus]   = useState<DuesStatus | null>(null);
  const [fetching, setFetching] = useState(true);
  const [months,   setMonths]   = useState(1);
  const [payAhead, setPayAhead] = useState(false);

  const { pay, loading, error, success } = usePayDues();

  const load = useCallback(() =>
    api.get<DuesStatus>('/dues/status').then(setStatus).catch(console.error).finally(() => setFetching(false)), []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (success) { load(); setMonths(1); setPayAhead(false); } }, [success, load]);

  const perMonth = status?.amount_per_month ?? status?.amount ?? 0;
  const max = status?.max_advance_months ?? 12;

  // Preview which months a payment covers (the server decides the same way)
  const covered = useMemo(() => {
    if (!status) return [] as YM[];
    const paid = new Set((status.advance_months ?? []).map(key));
    if (status.paid) paid.add(key({ year: status.year, month: status.month }));
    const out: YM[] = [];
    let cur: YM = { year: status.year, month: status.month };
    for (let i = 0; i < 36 && out.length < months; i++) {
      if (!paid.has(key(cur))) out.push(cur);
      cur = next(cur);
    }
    return out;
  }, [status, months]);

  if (fetching) {
    return <ActivityIndicator style={{ flex: 1, marginTop: 40 }} color={C.primary} />;
  }

  const showPicker = !status?.paid || payAhead;
  const total = perMonth * months;
  const coveredLabel = covered.length === 0 ? '' : covered.length === 1
    ? short(covered[0])
    : `${short(covered[0])} – ${short(covered[covered.length - 1])}`;

  const nextMonthLabel = status
    ? new Date(status.year, status.month, 1).toLocaleString('en-GB', { month: 'long', year: 'numeric' })
    : '';

  const choose = (n: number) => { Haptics.selectionAsync().catch(() => {}); setMonths(Math.max(1, Math.min(max, n))); };

  return (
    <View style={styles.root}>
      {status && (
        <DuesSummaryCard paid={status.paid} amount={perMonth} currency={status.currency} label={status.label} />
      )}

      {!!status?.months_paid_ahead && status.paid_through_label && (
        <View style={[styles.aheadBanner, { backgroundColor: C.primarySubtle, borderColor: C.borderFocus }]}>
          <Ionicons name="shield-checkmark" size={18} color={C.primary} />
          <Text style={[styles.aheadText, { color: C.textPrimary }]}>
            You're paid up through <Text style={{ fontWeight: '800' }}>{status.paid_through_label}</Text>
          </Text>
        </View>
      )}

      {status?.paid && !payAhead && (
        <>
          <AllCaughtUp nextMonth={nextMonthLabel} />
          <TouchableOpacity
            onPress={() => setPayAhead(true)}
            style={[styles.aheadBtn, { borderColor: C.primary }]}
            accessibilityRole="button"
          >
            <Ionicons name="calendar" size={16} color={C.primary} />
            <Text style={[styles.aheadBtnText, { color: C.primary }]}>Pay future months in advance</Text>
          </TouchableOpacity>
        </>
      )}

      {showPicker && status && (
        <View style={[styles.picker, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[styles.pickerTitle, { color: C.textPrimary }]}>How many months?</Text>
          <Text style={[styles.pickerSub, { color: C.textMuted }]}>Pay once and skip the monthly reminders.</Text>

          <View style={styles.quickRow}>
            {QUICK.filter(n => n <= max).map(n => {
              const active = months === n;
              return (
                <TouchableOpacity
                  key={n}
                  onPress={() => choose(n)}
                  style={[styles.quick, { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.primary : C.background }]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.quickNum, { color: active ? '#fff' : C.textPrimary }]}>{n}</Text>
                  <Text style={[styles.quickLabel, { color: active ? 'rgba(255,255,255,0.85)' : C.textMuted }]}>{n === 1 ? 'month' : 'months'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.stepperRow}>
            <TouchableOpacity onPress={() => choose(months - 1)} disabled={months <= 1} style={[styles.stepBtn, { backgroundColor: C.background, opacity: months <= 1 ? 0.4 : 1 }]}>
              <Ionicons name="remove" size={18} color={C.textPrimary} />
            </TouchableOpacity>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={[styles.stepValue, { color: C.textPrimary }]}>{months} {months === 1 ? 'month' : 'months'}</Text>
              {!!coveredLabel && <Text style={[styles.stepCovers, { color: C.textMuted }]}>Covers {coveredLabel}</Text>}
            </View>
            <TouchableOpacity onPress={() => choose(months + 1)} disabled={months >= max} style={[styles.stepBtn, { backgroundColor: C.background, opacity: months >= max ? 0.4 : 1 }]}>
              <Ionicons name="add" size={18} color={C.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.totalRow, { borderTopColor: C.border }]}>
            <Text style={[styles.totalLabel, { color: C.textSecondary }]}>{status.currency} {perMonth.toFixed(2)} × {months}</Text>
            <Text style={[styles.totalValue, { color: C.textPrimary }]}>{status.currency} {total.toFixed(2)}</Text>
          </View>
        </View>
      )}

      {showPicker && (
        <PayButton
          label={`Pay ${status?.currency} ${total.toFixed(2)}${months > 1 ? ` · ${months} months` : ''}`}
          onPress={() => pay('dues', undefined, months)}
          loading={loading}
          error={error}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:         { gap: 16 },
  aheadBanner:  { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  aheadText:    { flex: 1, fontSize: 13 },
  aheadBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 14, paddingVertical: 13 },
  aheadBtnText: { fontSize: 14, fontWeight: '800' },
  picker:       { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  pickerTitle:  { fontSize: 16, fontWeight: '800' },
  pickerSub:    { fontSize: 12, marginTop: -8 },
  quickRow:     { flexDirection: 'row', gap: 8 },
  quick:        { flex: 1, borderWidth: 1.5, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  quickNum:     { fontSize: 20, fontWeight: '900' },
  quickLabel:   { fontSize: 10, fontWeight: '600' },
  stepperRow:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn:      { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  stepValue:    { fontSize: 16, fontWeight: '800' },
  stepCovers:   { fontSize: 12, marginTop: 2 },
  totalRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: 12 },
  totalLabel:   { fontSize: 13 },
  totalValue:   { fontSize: 22, fontWeight: '900' },
});
