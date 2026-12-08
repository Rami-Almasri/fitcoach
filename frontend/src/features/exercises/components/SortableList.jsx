import { Box, IconButton } from '@mui/material'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslation } from 'react-i18next'

function SortableItem({ id, disabled, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled })
  const { t } = useTranslation()
  const handle = disabled ? null : (
    <IconButton size="small" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t('exercises.lookups.dragToReorder')} sx={{ cursor: 'grab', touchAction: 'none', color: 'text.disabled', '&:active': { cursor: 'grabbing' } }}>
      <DragIndicatorRoundedIcon fontSize="small" />
    </IconButton>
  )
  return (
    <Box
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      sx={{ position: 'relative', zIndex: isDragging ? 5 : 'auto', opacity: isDragging ? 0.85 : 1, '& > *': isDragging ? { boxShadow: '0 18px 40px -16px rgba(0,0,0,.6)' } : undefined }}
    >
      {children(handle)}
    </Box>
  )
}

/**
 * Drag & drop sortable list (keyboard accessible) built on @dnd-kit.
 * @param {{ items: {id: any}[], onReorder: (items) => void, renderItem: (item, handle: React.ReactNode, index: number) => React.ReactNode,
 *   grid?: boolean, disabled?: boolean | ((item) => boolean), gap?: number, sx?: object }} props
 */
export default function SortableList({ items, onReorder, renderItem, grid = false, disabled = false, gap = 1, sx }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const ids = items.map((i) => String(i.id))
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(items, from, to))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        <Box sx={grid ? { display: 'grid', gap, ...sx } : { display: 'grid', gap, ...sx }}>
          {items.map((item, index) => (
            <SortableItem key={String(item.id)} id={String(item.id)} disabled={typeof disabled === 'function' ? disabled(item) : disabled}>
              {(handle) => renderItem(item, handle, index)}
            </SortableItem>
          ))}
        </Box>
      </SortableContext>
    </DndContext>
  )
}
