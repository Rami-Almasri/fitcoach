export const POSES = ['front', 'back', 'left', 'right', 'custom']
export const VISIBILITIES = ['private', 'coach', 'gym']
export const poseLabel = (t, p) => (p.pose === 'custom' && p.custom_label ? p.custom_label : t(`progress.photos.pose.${p.pose}`))
