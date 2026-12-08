import { uid } from './builderState'

export const RULE_TYPES = {
  double_progression: { increase_kg: 2.5, when: 'all_sets_hit_max_reps' },
  linear: { increase_kg: 2.5 },
  rpe_cap: { max_rpe: 9, action: 'hold' },
  repeat_on_fail: {},
}

export const emptyDay = (n) => ({ uid: uid(), day_number: n, name: '', is_rest_day: false, workouts: [] })
export const emptyWeek = (n) => ({ uid: uid(), week_number: n, deload: false, notes: '', days: [] })
export const emptyPhase = (name = '') => ({ uid: uid(), name, notes: '', weeks: [emptyWeek(1)] })

/** API program → editable state. Days are stored sparsely (only days with content). */
export function programFromApi(p) {
  const tr = p.translations || {}
  return {
    name: { en: tr.name?.en ?? p.name ?? '', ar: tr.name?.ar ?? '' },
    description: tr.description?.en ?? p.description ?? '',
    goal_id: p.goal_id ?? null,
    difficulty: p.difficulty || 'intermediate',
    is_template: p.is_template ?? true,
    notes: p.notes ?? '',
    progression_rules: (p.progression_rules || []).map((r) => ({ uid: uid(), ...r })),
    status: p.status,
    phases: (p.phases || []).map((ph) => ({
      uid: uid(),
      name: ph.translations?.name?.en ?? ph.name ?? '',
      notes: ph.notes ?? '',
      weeks: (ph.weeks || []).map((wk) => ({
        uid: uid(),
        week_number: wk.week_number,
        deload: Boolean(wk.deload),
        notes: wk.notes ?? '',
        id: wk.id,
        days: (wk.days || []).map((d) => ({
          uid: uid(),
          day_number: d.day_number,
          name: d.name ?? '',
          is_rest_day: Boolean(d.is_rest_day),
          workouts: (d.workouts || []).map((x) => ({ uid: uid(), workout_id: x.workout_id, workout: x.workout })),
        })),
      })),
    })),
  }
}

export function programToApi(s) {
  let weekNo = 0
  return {
    name: s.name.ar ? s.name : s.name.en,
    description: s.description || null,
    goal_id: s.goal_id || null,
    difficulty: s.difficulty,
    is_template: s.is_template,
    notes: s.notes || null,
    progression_rules: s.progression_rules.map(({ uid: _u, ...r }) => r),
    phases: s.phases.map((ph) => ({
      name: ph.name || null,
      notes: ph.notes || null,
      weeks: ph.weeks.map((wk) => ({
        week_number: ++weekNo,
        deload: wk.deload,
        notes: wk.notes || null,
        days: wk.days
          .filter((d) => d.is_rest_day || d.workouts.length)
          .sort((a, b) => a.day_number - b.day_number)
          .map((d) => ({ day_number: d.day_number, name: d.name || null, is_rest_day: d.is_rest_day, workouts: d.is_rest_day ? [] : d.workouts.map((x, i) => ({ workout_id: x.workout_id, order: i })) })),
      })),
    })),
  }
}

export const totalWeeks = (s) => s.phases.reduce((n, ph) => n + ph.weeks.length, 0)
