import { useState } from "react";
import { DndContext, DragOverlay, closestCenter } from "@dnd-kit/core";
import {
	SortableContext,
	arrayMove,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DEFAULT_DROP_ANIMATION, useAdminDndSensors } from "./dndHelpers.js";

const restrictVerticalModifier = ({ transform }) => ({ ...transform, x: 0 });

export function SortableItem({
	id,
	data,
	disabled = false,
	animateLayoutChanges,
	transition: customTransition,
	children,
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({
		id,
		data,
		disabled,
		...(animateLayoutChanges ? { animateLayoutChanges } : {}),
		...(customTransition ? { transition: customTransition } : {}),
	});

	return children({
		setNodeRef,
		style: {
			transform: CSS.Translate.toString(transform),
			transition,
		},
		isDragging,
		handleProps: {
			ref: setActivatorNodeRef,
			...attributes,
			...listeners,
		},
	});
}

export function SortableList({
	items,
	onReorder,
	disabled = false,
	restrictVertical = false,
	onDragStart: onDragStartProp,
	renderOverlay,
	children,
}) {
	const [activeId, setActiveId] = useState(null);
	const sensors = useAdminDndSensors(6);

	const activeItem = activeId
		? items.find((item) => item.id === activeId) || null
		: null;

	function handleDragStart(event) {
		setActiveId(event.active.id);
		onDragStartProp?.(event);
	}

	async function handleDragEnd(event) {
		const { active, over } = event;
		setActiveId(null);

		if (!over || active.id === over.id || disabled) return;

		const oldIndex = items.findIndex((item) => item.id === active.id);
		const newIndex = items.findIndex((item) => item.id === over.id);
		if (oldIndex < 0 || newIndex < 0) return;

		await onReorder(arrayMove(items, oldIndex, newIndex), {
			activeId: active.id,
			oldIndex,
			newIndex,
		});
	}

	return (
		<DndContext
			collisionDetection={closestCenter}
			modifiers={restrictVertical ? [restrictVerticalModifier] : undefined}
			onDragCancel={() => setActiveId(null)}
			onDragEnd={handleDragEnd}
			onDragStart={handleDragStart}
			sensors={sensors}
		>
			<SortableContext
				disabled={disabled}
				items={items.map((item) => item.id)}
				strategy={verticalListSortingStrategy}
			>
				{children}
			</SortableContext>

			{renderOverlay && (
				<DragOverlay dropAnimation={DEFAULT_DROP_ANIMATION}>
					{activeItem ? renderOverlay(activeItem) : null}
				</DragOverlay>
			)}
		</DndContext>
	);
}
