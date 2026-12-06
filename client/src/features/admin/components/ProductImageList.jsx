import { useState } from "react";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, useDroppable } from "@dnd-kit/core";
import {
	SortableContext,
	arrayMove,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { IconGripVertical, IconPhoto, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/coss/button";
import { Input } from "@/components/coss/input";
import { getImageUrl } from "../../../services/api.js";
import { SortableItem } from "./SortableDnd.jsx";
import {
	DEFAULT_DROP_ANIMATION,
	pointerFirstCollision,
	useAdminDndSensors,
} from "./dndHelpers.js";

const CONTAINERS = {
	HERO: "container-hero",
	SHOWCASE: "container-showcase",
	GALLERY: "container-gallery",
};

function ImageCardView({
	image,
	label,
	onChange,
	onDelete,
	disabled,
	overlay = false,
	isDragging = false,
	nodeRef,
	style,
	handleProps,
}) {
	return (
		<div
			className={`flex items-center gap-2 rounded-lg border bg-background p-2 transition-shadow ${
				isDragging ? "opacity-25" : ""
			} ${
				overlay
					? "border-primary/60 bg-background/95 shadow-2xl ring-2 ring-primary/20 backdrop-blur-xs"
					: "border-border"
			}`}
			ref={nodeRef}
			style={style}
		>
			<button
				aria-label={`${label || "Termékkép"} áthelyezése`}
				className="admin-button-quiet grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md active:cursor-grabbing"
				disabled={disabled}
				type="button"
				{...handleProps}
			>
				<IconGripVertical aria-hidden size={17} />
			</button>

			<img
				alt={image.alt || "Termékkép előnézete"}
				className="size-16 shrink-0 rounded bg-muted object-cover"
				src={getImageUrl(image.url)}
			/>

			<div className="grid min-w-0 flex-1">
				<Input
					aria-label={`${label || "Termékkép"} leírása`}
					disabled={disabled}
					maxLength={200}
					onChange={(event) => onChange?.({ alt: event.target.value })}
					placeholder="Kép leírása"
					value={image.alt || ""}
				/>
			</div>

			{onDelete && (
				<Button
					aria-label={`${label || "Termékkép"} törlése`}
					disabled={disabled}
					onClick={onDelete}
					size="icon-sm"
					type="button"
					variant="ghost"
				>
					<IconTrash
						aria-hidden
						className="text-destructive-foreground"
						size={16}
					/>
				</Button>
			)}
		</div>
	);
}

function ImageSlotContainer({
	id,
	title,
	subtitle,
	items,
	emptyText,
	disabled,
	isHighlighted = false,
	onUpdateImage,
	onDeleteImage,
}) {
	const { setNodeRef } = useDroppable({ id, disabled });

	return (
		<div className="grid gap-1.5">
			<div className="flex items-baseline justify-between gap-2">
				<span className="font-medium text-sm">{title}</span>
				{subtitle && (
					<span className="text-[11px] text-muted-foreground">{subtitle}</span>
				)}
			</div>

			<div
				className={`relative min-h-[98px] rounded-xl border-2 border-dashed p-2 transition-colors ${
					isHighlighted
						? "border-primary/60 bg-primary/5"
						: "border-border/80 bg-muted/15"
				}`}
				ref={setNodeRef}
			>
				<SortableContext
					disabled={disabled}
					id={id}
					items={items.map((item) => item.id)}
					strategy={verticalListSortingStrategy}
				>
					{items.length > 0 ? (
						<div className="grid gap-2">
							{items.map((image, index) => (
								<SortableItem disabled={disabled} id={image.id} key={image.id}>
									{({ setNodeRef: itemRef, style, isDragging, handleProps }) => (
										<ImageCardView
											disabled={disabled}
											handleProps={handleProps}
											image={image}
											isDragging={isDragging}
											label={`${title} (${index + 1})`}
											nodeRef={itemRef}
											onChange={(changes) => onUpdateImage(image.id, changes)}
											onDelete={() => onDeleteImage(image.id)}
											style={style}
										/>
									)}
								</SortableItem>
							))}
						</div>
					) : (
						<div className="flex h-[78px] items-center justify-center gap-2 px-3 text-center text-xs text-muted-foreground">
							<IconPhoto
								aria-hidden
								className="shrink-0 opacity-60"
								size={16}
							/>
							<span>{emptyText}</span>
						</div>
					)}
				</SortableContext>
			</div>
		</div>
	);
}

export default function ProductImageList({ images, disabled, onChange }) {
	const [activeId, setActiveId] = useState(null);
	const [overContainer, setOverContainer] = useState(null);
	const sensors = useAdminDndSensors(5);

	const heroItems = images.filter((img) => img.isHero);
	const showcaseItems = images.filter((img) => !img.isHero && img.isShowcase);
	const galleryItems = images.filter((img) => !img.isHero && !img.isShowcase);

	const activeImage = images.find((img) => img.id === activeId) || null;
	const activeContainer = activeId ? findContainer(activeId) : null;

	function findContainer(id) {
		if (Object.values(CONTAINERS).includes(id)) return id;
		if (heroItems.some((img) => img.id === id)) return CONTAINERS.HERO;
		if (showcaseItems.some((img) => img.id === id)) return CONTAINERS.SHOWCASE;
		if (galleryItems.some((img) => img.id === id)) return CONTAINERS.GALLERY;
		return null;
	}

	function commitContainers(nextHero, nextShowcase, nextGallery) {
		const normalizedHero = nextHero.map((img) => ({
			...img,
			isHero: true,
			isShowcase: false,
		}));
		const normalizedShowcase = nextShowcase.map((img) => ({
			...img,
			isHero: false,
			isShowcase: true,
		}));
		const normalizedGallery = nextGallery.map((img) => ({
			...img,
			isHero: false,
			isShowcase: false,
		}));
		onChange([...normalizedHero, ...normalizedShowcase, ...normalizedGallery]);
	}

	function handleDragStart({ active }) {
		setActiveId(active.id);
		setOverContainer(findContainer(active.id));
	}

	function handleDragOver({ active, over }) {
		if (!over) {
			setOverContainer(null);
			return;
		}

		const sourceContainer = findContainer(active.id);
		const targetContainer = findContainer(over.id);
		setOverContainer(targetContainer);

		if (
			sourceContainer === CONTAINERS.GALLERY &&
			targetContainer === CONTAINERS.GALLERY &&
			active.id !== over.id
		) {
			const oldIndex = galleryItems.findIndex((img) => img.id === active.id);
			const newIndex = galleryItems.findIndex((img) => img.id === over.id);
			if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
				commitContainers(
					heroItems,
					showcaseItems,
					arrayMove(galleryItems, oldIndex, newIndex),
				);
			}
		}
	}

	function handleDragEnd({ active, over }) {
		setActiveId(null);
		setOverContainer(null);
		if (!over) return;

		const sourceContainer = findContainer(active.id);
		const targetContainer = findContainer(over.id);
		if (!sourceContainer || !targetContainer) return;

		const movingItem = images.find((img) => img.id === active.id);
		if (!movingItem) return;

		if (
			sourceContainer === targetContainer &&
			sourceContainer !== CONTAINERS.GALLERY
		) {
			return;
		}

		if (
			sourceContainer === CONTAINERS.GALLERY &&
			targetContainer === CONTAINERS.GALLERY
		) {
			if (active.id === over.id) return;
			const oldIndex = galleryItems.findIndex((img) => img.id === active.id);
			const newIndex = galleryItems.findIndex((img) => img.id === over.id);
			if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
				commitContainers(
					heroItems,
					showcaseItems,
					arrayMove(galleryItems, oldIndex, newIndex),
				);
			}
			return;
		}

		let nextHero = heroItems.filter((img) => img.id !== active.id);
		let nextShowcase = showcaseItems.filter((img) => img.id !== active.id);
		let nextGallery = galleryItems.filter((img) => img.id !== active.id);

		if (targetContainer === CONTAINERS.HERO) {
			if (nextHero.length > 0) {
				nextGallery = [...nextHero, ...nextGallery];
			}
			nextHero = [movingItem];
		} else if (targetContainer === CONTAINERS.SHOWCASE) {
			if (nextShowcase.length > 0) {
				nextGallery = [...nextShowcase, ...nextGallery];
			}
			nextShowcase = [movingItem];
		} else if (targetContainer === CONTAINERS.GALLERY) {
			const overIndex = nextGallery.findIndex((img) => img.id === over.id);
			const insertIndex = overIndex >= 0 ? overIndex : nextGallery.length;
			nextGallery = [
				...nextGallery.slice(0, insertIndex),
				movingItem,
				...nextGallery.slice(insertIndex),
			];
		}

		commitContainers(nextHero, nextShowcase, nextGallery);
	}

	function updateImage(id, changes) {
		onChange(
			images.map((image) =>
				image.id === id ? { ...image, ...changes } : image,
			),
		);
	}

	function deleteImage(id) {
		onChange(images.filter((image) => image.id !== id));
	}

	return (
		<DndContext
			collisionDetection={pointerFirstCollision}
			onDragCancel={() => {
				setActiveId(null);
				setOverContainer(null);
			}}
			onDragEnd={handleDragEnd}
			onDragOver={handleDragOver}
			onDragStart={handleDragStart}
			sensors={sensors}
		>
			<div className="grid gap-3">
				<ImageSlotContainer
					disabled={disabled}
					emptyText="Húzz ide egy termékkép blokkot a főoldali megjelenítéshez"
					id={CONTAINERS.HERO}
					isHighlighted={
						Boolean(activeId) &&
						activeContainer !== CONTAINERS.HERO &&
						overContainer === CONTAINERS.HERO
					}
					items={heroItems}
					onDeleteImage={deleteImage}
					onUpdateImage={updateImage}
					subtitle="Főoldali kiemelés / kártya"
					title="Főoldalra"
				/>

				<ImageSlotContainer
					disabled={disabled}
					emptyText="Húzz ide egy termékkép blokkot a részletes oldalhoz"
					id={CONTAINERS.SHOWCASE}
					isHighlighted={
						Boolean(activeId) &&
						activeContainer !== CONTAINERS.SHOWCASE &&
						overContainer === CONTAINERS.SHOWCASE
					}
					items={showcaseItems}
					onDeleteImage={deleteImage}
					onUpdateImage={updateImage}
					subtitle="Termékoldal fő fotója"
					title="Termékbemutatóra"
				/>

				<ImageSlotContainer
					disabled={disabled}
					emptyText="Nincs további galériakép — húzz ide egyet vagy tölts fel alább"
					id={CONTAINERS.GALLERY}
					isHighlighted={
						Boolean(activeId) &&
						activeContainer !== CONTAINERS.GALLERY &&
						overContainer === CONTAINERS.GALLERY
					}
					items={galleryItems}
					onDeleteImage={deleteImage}
					onUpdateImage={updateImage}
					subtitle={`${galleryItems.length} db`}
					title="Galériaképek"
				/>
			</div>

			{typeof document !== "undefined" &&
				createPortal(
					<DragOverlay dropAnimation={DEFAULT_DROP_ANIMATION} zIndex={100}>
						{activeImage ? <ImageCardView image={activeImage} overlay /> : null}
					</DragOverlay>,
					document.body,
				)}
		</DndContext>
	);
}
