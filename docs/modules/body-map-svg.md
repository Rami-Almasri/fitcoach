# Body map SVG / 3D contract (module M03)

The interactive anatomy map is **data-driven**. The backend owns the clickable regions (`body_regions`), which
muscles each region maps to (`body_region_muscle`), and per-region exercise counts. The frontend ships one
anatomical SVG per view whose shape ids **exactly match** `body_regions.svg_id`.

## Naming rule

```
{view}-{muscle-key}[-{side}]
view  = front | back            (left | right reserved for future side views)
side  = left | right            omitted for midline shapes (side = "center")
```

- `side` is the **figure's anatomical side** (the model's left), *not* the viewer's. In the front view the figure's
  left side is drawn on the viewer's right. In the back view it is drawn on the viewer's left.
- Ids are lowercase kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`). The region `slug` equals its `svg_id`.
- One SVG element (a `<path>` or a `<g>` of paths) per id. Anything without an id is decoration and is not clickable.
- Admins can add regions (Admin → Body regions). The frontend should ignore API regions that have no matching
  shape, and log a warning when it finds one.

## Seeded ids (platform, 50)

**Front (26):**
`front-neck`, `front-traps-left`, `front-traps-right`, `front-delts-left`, `front-delts-right`,
`front-chest-left`, `front-chest-right`, `front-biceps-left`, `front-biceps-right`, `front-forearms-left`,
`front-forearms-right`, `front-abs`, `front-obliques-left`, `front-obliques-right`, `front-hip-flexors-left`,
`front-hip-flexors-right`, `front-abductors-left`, `front-abductors-right`, `front-adductors-left`,
`front-adductors-right`, `front-quads-left`, `front-quads-right`, `front-tibialis-left`, `front-tibialis-right`,
`front-calves-left`, `front-calves-right`

**Back (24):**
`back-neck`, `back-traps-left`, `back-traps-right`, `back-rear-delts-left`, `back-rear-delts-right`,
`back-rhomboids-left`, `back-rhomboids-right`, `back-lats-left`, `back-lats-right`, `back-triceps-left`,
`back-triceps-right`, `back-forearms-left`, `back-forearms-right`, `back-lower-back`, `back-glutes-left`,
`back-glutes-right`, `back-abductors-left`, `back-abductors-right`, `back-adductors-left`, `back-adductors-right`,
`back-hamstrings-left`, `back-hamstrings-right`, `back-calves-left`, `back-calves-right`

The muscle mapping lives in `backend/database/seeders/Modules/Data/ExerciseLibrary/taxonomy.php`. For example,
`front-chest-*` maps to chest, upper-chest, middle-chest and lower-chest, and `back-abductors-*` maps to
gluteus-medius and abductors.

## Runtime usage

1. `GET /api/v1/body-map?view=front` (or `/public/body-map?gym=slug`) returns
   `regions[{id, slug, name, view, side, svg_id, model_identifier, muscles[{id,name,slug,color,model_identifier}], muscle_ids, exercise_count}]`.
2. Bind each region to `document.getElementById(svg_id)`. Use `muscles[0].color` (or a theme colour) for
   highlighting, `name` for the tooltip, and `exercise_count` for a badge or heat level.
3. On click, call `GET /body-map/regions/{id|slug}/exercises?role=primary|secondary`. Each item carries
   `target: {muscle_id, role, activation}`.
4. To highlight an exercise's muscles, take `primary_muscles` / `secondary_muscles` ids from the exercise detail.
   Highlight every region whose `muscle_ids` contains one of them. `muscle_ids` already includes child muscles.

## 3D upgrade path

- `body_regions.model_identifier` is a mesh name using the Blender convention `{mesh}.{L|R|C}`, for example
  `pectoralis_major.L`, `latissimus_dorsi.R` or `rectus_abdominis.C`.
- `muscle_groups.model_identifier` is the side-less anatomical mesh key, for example `pectoralis_major_clavicular`
  or `gluteus_medius`.
- A glTF model should name its meshes or nodes with the region `model_identifier`. A raycast hit then resolves
  `mesh.name` to a region through the same API payload, so no backend change is needed. Admins can remap names in
  Admin → Body regions / Muscle groups.
