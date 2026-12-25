import { motion } from 'framer-motion'
import { GripVertical } from 'lucide-react'
import type { DragControls } from 'framer-motion'

interface CardToggleItemProps {
  card: { id: string; name: string; visible: boolean }
  onToggle: () => void
  dragControls?: DragControls
}

export function CardToggleItem({ card, onToggle, dragControls }: CardToggleItemProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '12px 14px',
      background: 'var(--bg-surface)',
      borderRadius: '12px',
      border: '1px solid var(--border-subtle)',
      touchAction: 'pan-y',
    }}>
      <GripVertical
        style={{
          width: '16px',
          height: '16px',
          color: 'var(--text-muted)',
          cursor: 'grab',
          touchAction: 'none',
          userSelect: 'none',
        }}
        onPointerDown={(e) => dragControls?.start(e)}
      />
      <span style={{
        flex: 1,
        fontSize: '14px',
        fontWeight: 500,
        color: card.visible ? 'var(--text-primary)' : 'var(--text-muted)'
      }}>
        {card.name}
      </span>
      <button
        onClick={onToggle}
        style={{
          position: 'relative',
          width: '44px',
          height: '24px',
          borderRadius: '12px',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          background: card.visible ? 'var(--accent)' : 'var(--border-subtle)'
        }}
      >
        <motion.div
          animate={{ x: card.visible ? 20 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          style={{
            position: 'absolute',
            top: '2px',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: 'white',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}
        />
      </button>
    </div>
  )
}
