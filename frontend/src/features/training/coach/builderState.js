/** Pure helpers converting between the API workout shape and the builder's editable state. */

let seq = 0
export const uid = () => `u${Date.now().toString(36)}${(seq++).toString(36)}`

export const GROUP_TYPES = ['superset', 'giant_set', 'circuit', 'emom', 'amrap']
export const SET_TYPES = ['warmup', 'working', 'failure', 'dropset', 'amrap', 'backoff']

/** Prescription columns per tracking type (subset of backend TrackingFields::PRESCRIPTION). */
export const PRESCRIPTION_COLUMNS = {
  weight_reps: ['reps', 'weight', 'rpe', 'rir'],
  reps: ['reps', 'rpe'],
  time: ['duration'],
  distance: ['distance'],
  distance_time: ['distance', 'duration'],
  weight_time: ['weight', 'duration'],
}

const repsText = (s) => (s.reps != null ? String(s.reps) : s.min_reps != null || s.max_reps != null ? [s.min_reps, s.max_reps].filter((v) => v != null).join('-') : '')

export function emptySet(type = 'working') {
  return { uid: uid(), set_type: type, reps: '', weight: '', rpe: '', rir: '', duration: '', distance: '', rest_seconds: '' }
}

export function exerciseItem(exercise, sets = 3) {
  return {
    uid: uid(),
    id: null,
    exercise_id: exercise.id,
    exercise,
    group_key: null,
    notes: '',
    coach_instructions: '',
    rest_seconds: '',
    tempo: '',
    allow_substitution: null,
    sets: Array.from({ length: sets }, () => emptySet()),
  }
}

/** API workout → builder state. `w` = weight-unit helpers from useWeightUnit(). */
export function fromApi(workout, w) {
  const tr = workout.translations || {}
  const toDist = (m) => (m == null ? '' : w.distanceUnit === 'mi' ? +(m / 1609.344).toFixed(2) : +(m / 1000).toFixed(2))
  return {
    name: { en: tr.name?.en ?? (typeof workout.name === 'string' ? workout.name : ''), ar: tr.name?.ar ?? '' },
    description: tr.description?.en ?? workout.description ?? '',
    goal_id: workout.goal_id ?? workout.goal?.id ?? null,
    difficulty: workout.difficulty || 'intermediate',
    estimated_duration_minutes: workout.estimated_duration_minutes ?? '',
    notes: workout.notes ?? '',
    is_template: Boolean(workout.is_template),
    template_category: workout.template_category ?? '',
    status: workout.status || 'active',
    groups: (workout.groups || []).map((g) => ({ key: g.key, type: g.type, rounds: g.rounds ?? '', rest_seconds: g.rest_seconds ?? '', time_cap_seconds: g.time_cap_seconds ?? '', emom_interval_seconds: g.emom_interval_seconds ?? '' })),
    exercises: (workout.exercises || []).map((e) => ({
      uid: uid(),
      id: e.id,
      exercise_id: e.exercise_id,
      exercise: e.exercise,
      group_key: e.group_key ?? null,
      notes: e.notes ?? '',
      coach_instructions: e.coach_instructions ?? '',
      rest_seconds: e.rest_seconds ?? '',
      tempo: e.tempo ?? '',
      allow_substitution: e.allow_substitution ?? null,
      sets: (e.sets || []).map((s) => ({
        uid: uid(),
        set_type: s.set_type || 'working',
        reps: repsText(s),
        weight: s.weight_kg != null ? w.toDisplay(s.weight_kg) : '',
        rpe: s.rpe ?? '',
        rir: s.rir ?? '',
        duration: s.duration_seconds ?? '',
        distance: toDist(s.distance_m),
        rest_seconds: s.rest_seconds ?? '',
      })),
    })),
  }
}

const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v))

/** Builder state → API payload (only fields that apply to each exercise's tracking type). */
export function toApi(state, w) {
  const usedKeys = new Set(state.exercises.map((e) => e.group_key).filter(Boolean))
  return {
    name: state.name.ar ? state.name : state.name.en,
    description: state.description || null,
    goal_id: state.goal_id || null,
    difficulty: state.difficulty,
    estimated_duration_minutes: num(state.estimated_duration_minutes),
    notes: state.notes || null,
    is_template: state.is_template,
    template_category: state.template_category || null,
    status: state.status,
    groups: state.groups
      .filter((g) => usedKeys.has(g.key))
      .map((g) => ({ key: g.key, type: g.type, rounds: num(g.rounds), rest_seconds: num(g.rest_seconds), time_cap_seconds: num(g.time_cap_seconds), emom_interval_seconds: num(g.emom_interval_seconds) })),
    exercises: state.exercises.map((e) => {
      const cols = PRESCRIPTION_COLUMNS[e.exercise?.tracking_type] || PRESCRIPTION_COLUMNS.weight_reps
      return {
        id: e.id || null,
        exercise_id: e.exercise_id,
        group_key: e.group_key || null,
        notes: e.notes || null,
        coach_instructions: e.coach_instructions || null,
        rest_seconds: num(e.rest_seconds),
        tempo: e.tempo || null,
        allow_substitution: e.allow_substitution,
        sets: e.sets.map((s) => {
          const out = { set_type: s.set_type, rest_seconds: num(s.rest_seconds) }
          if (cols.includes('reps')) {
            const m = String(s.reps || '').match(/^\s*(\d+)\s*[-–]\s*(\d+)\s*$/)
            if (m) {
              out.min_reps = Number(m[1])
              out.max_reps = Number(m[2])
            } else out.reps = num(s.reps)
          }
          if (cols.includes('weight')) out.weight_kg = num(s.weight) == null ? null : +w.toKg(s.weight).toFixed(3)
          if (cols.includes('rpe')) out.rpe = num(s.rpe)
          if (cols.includes('rir')) out.rir = num(s.rir)
          if (cols.includes('duration')) out.duration_seconds = num(s.duration)
          if (cols.includes('distance')) out.distance_m = num(s.distance) == null ? null : Math.round(num(s.distance) * (w.distanceUnit === 'mi' ? 1609.344 : 1000))
          return out
        }),
      }
    }),
  }
}

/** Next unused group letter (A, B, C…). */
export function nextGroupKey(groups) {
  const used = new Set(groups.map((g) => g.key))
  for (let i = 0; i < 26; i++) {
    const k = String.fromCharCode(65 + i)
    if (!used.has(k)) return k
  }
  return `G${groups.length + 1}`
}

/** Display labels A, B1, B2… computed client-side for live preview (server derives the same). */
export function labels(exercises) {
  const out = {}
  let letter = 0
  let i = 0
  while (i < exercises.length) {
    const key = exercises[i].group_key
    const L = String.fromCharCode(65 + (letter % 26))
    if (key) {
      let j = i
      let n = 1
      while (j < exercises.length && exercises[j].group_key === key) {
        out[exercises[j].uid] = `${L}${n++}`
        j++
      }
      i = j
    } else {
      out[exercises[i].uid] = L
      i++
    }
    letter++
  }
  return out
}

/** Map 422 errors (`exercises.0.sets.1.weight_kg`) onto builder uids. */
export function mapErrors(errors, state) {
  const out = {}
  Object.entries(errors || {}).forEach(([key, msgs]) => {
    const m = key.match(/^exercises\.(\d+)(?:\.sets\.(\d+))?\.?(.*)$/)
    const msg = Array.isArray(msgs) ? msgs[0] : String(msgs)
    if (m) {
      const ex = state.exercises[+m[1]]
      if (!ex) return
      if (m[2] !== undefined) {
        const set = ex.sets[+m[2]]
        if (set) out[`${set.uid}`] = msg
      } else out[ex.uid] = msg
    } else out[key] = msg
  })
  return out
}
