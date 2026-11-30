import { memo, useState, type CSSProperties, type DragEventHandler, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown, GripVertical, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { createFamilyComponent } from '@koma/ui/themes/family-skins';
import { AioSectionNoir } from './aio-noir/AioSectionNoir';

export interface AioSectionDragHandleProps {
  readonly label: string;
  readonly onDragStart?: DragEventHandler<HTMLSpanElement>;
  readonly onDragEnd?: DragEventHandler<HTMLSpanElement>;
  readonly onSectionDragOver?: DragEventHandler<HTMLDivElement>;
  readonly onSectionDrop?: DragEventHandler<HTMLDivElement>;
  readonly onMoveBy?: (delta: -1 | 1) => void;
}

interface AioSectionProps {
  style?: CSSProperties;
  dragHandle?: AioSectionDragHandleProps;
  icon: LucideIcon;
  title: string;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

const AioSectionClassic = memo(function AioSectionClassic({
  icon: Icon,
  title,
  badge,
  defaultOpen = true,
  children,
  style,
  dragHandle,
}: AioSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={cn('koma-aio-section', open && 'koma-aio-section--open')}
      style={style}
      onDragOver={dragHandle?.onSectionDragOver}
      onDrop={dragHandle?.onSectionDrop}
    >
      <button
        type="button"
        className="koma-aio-section__header"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span className="koma-aio-section__header-icon" aria-hidden="true">
          <Icon size={12} />
        </span>
        <span className="koma-aio-section__title">{title}</span>
        {badge}
        {dragHandle && (
          <span
            className="koma-aio-section__drag-handle"
            draggable
            role="button"
            tabIndex={0}
            aria-label={dragHandle.label}
            title={dragHandle.label}
            onDragStart={dragHandle.onDragStart}
            onDragEnd={dragHandle.onDragEnd}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event: KeyboardEvent<HTMLSpanElement>) => {
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                event.stopPropagation();
                dragHandle.onMoveBy?.(-1);
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                event.stopPropagation();
                dragHandle.onMoveBy?.(1);
              }
            }}
          >
            <GripVertical size={13} />
          </span>
        )}
        <ChevronDown size={12} className="koma-aio-section__chevron" />
      </button>

      {open && <div className="koma-aio-section__body">{children}</div>}
    </div>
  );
});

export const AioSection = memo(
  createFamilyComponent(AioSectionClassic, AioSectionNoir),
);