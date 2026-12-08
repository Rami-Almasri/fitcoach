import { Box } from '@mui/material'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslation } from 'react-i18next'

function Row({ id, disabled, children }) {
  const { t } = useTranslation()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled })
  return (
    <Box ref={setNodeRef} sx={{ transform: CSS.Transform.toString(transform), transition, position: 'relative', zIndex: isDragging ? 2 : 'auto', opacity: isDragging ? 0.85 : 1, display: 'flex', alignItems: 'stretch' }}>
      <Box
        {...attributes}
        {...listeners}
        aria-label={t('admin.common.dragToReorder')}
        sx={{ display: 'grid', placeItems: 'center', px: 0.5, cursor: disabled ? 'not-allowed' : 'grab', color: disabled ? 'text.disabled' : 'text.secondary', touchAction: 'none', '&:active': { cursor: disabled ? 'not-allowed' : 'grabbing' } }}
      >
        <DragIndicatorRoundedIcon fontSize="small" />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Box>
  )
}

/**
 * Vertical drag-to-reorder list (mouse, touch and keyboard).
 * @param {{ items: object[], getId?: (item) => any, isDisabled?: (item) => boolean, onReorder: (items: object[]) => void, renderItem: (item) => React.ReactNode }} props
 */
export default function SortableList({ items, getId = (x) => x.id, isDisabled = () => false, onReorder, renderItem }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const ids = items.map(getId)
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(active.id)
    const to = ids.indexOf(over.id)
    if (from < 0 || to < 0) return
    onReorder(arrayMove(items, from, to))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.map((item) => (
          <Row key={getId(item)} id={getId(item)} disabled={isDisabled(item)}>
            {renderItem(item)}
          </Row>
        ))}
      </SortableContext>
    </DndContext>
  )
}
