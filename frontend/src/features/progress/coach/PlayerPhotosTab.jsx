import PhotosPanel from '../photos/PhotosPanel'
import '../i18n'

/** Coach player-profile tab: photos the player shared (backend hides private ones). */
export default function PlayerPhotosTab({ player }) {
  return <PhotosPanel base={`/coach/players/${player.id}`} />
}
