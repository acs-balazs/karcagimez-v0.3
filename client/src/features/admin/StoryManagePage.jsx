import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
	DndContext,
	DragOverlay,
	defaultDropAnimationSideEffects,
	pointerWithin,
	rectIntersection,
	useDroppable,
} from "@dnd-kit/core";
import {
	SortableContext,
	arrayMove,
	defaultAnimateLayoutChanges,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
	IconChevronDown,
	IconGripVertical,
	IconPencil,
	IconPhoto,
	IconPlus,
	IconTrash,
} from "@tabler/icons-react";
import { Badge } from "@/components/coss/badge";
import { Button } from "@/components/coss/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/coss/empty";
import { Field, FieldLabel } from "@/components/coss/field";
import { Input } from "@/components/coss/input";
import { Skeleton } from "@/components/coss/skeleton";
import { useAuth } from "../../context/useAuth.js";
import { api } from "../../services/api.js";
import { useConfirm } from "./components/ConfirmProvider.jsx";
import { SortableItem } from "./components/SortableDnd.jsx";
import { useAdminDndSensors } from "./components/dndHelpers.js";
import StoryTextEditor from "./components/StoryTextEditor.jsx";
import YearAlbumModal from "./components/YearAlbumModal.jsx";
import { notify } from "./lib/notify.js";

const dropAnimation = {
	duration: 200,
	easing: "cubic-bezier(0.25, 1, 0.5, 1)",
	sideEffects: defaultDropAnimationSideEffects({
		styles: {
			active: {
				opacity: "0",
			},
		},
	}),
};

function animateLayoutChanges(args) {
	const { isSorting, wasDragging } = args;
	if (isSorting || wasDragging) {
		return defaultAnimateLayoutChanges({ ...args, wasDragging: true });
	}
	return defaultAnimateLayoutChanges(args);
}

function StoryManagePage() {
	const { token } = useAuth();
	const confirm = useConfirm();
	const [params, setParams] = useSearchParams();
	const [years, setYears] = useState([]);
	const [yearDraft, setYearDraft] = useState(String(new Date().getFullYear()));
	const [editingId, setEditingId] = useState(null);
	const [albumYearId, setAlbumYearId] = useState(null);
	const [openYears, setOpenYears] = useState(null);
	const [dirty, setDirty] = useState(false);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [activeDrag, setActiveDrag] = useState(null);
	const yearInputRef = useRef(null);

	const sensors = useAdminDndSensors(6);

	const collisionDetection = useCallback((args) => {
		const pointerCollisions = pointerWithin(args);
		const blockCollisions = pointerCollisions.filter(
			(item) => !item.data?.droppableContainer?.data?.current?.isYearDrop,
		);
		if (blockCollisions.length > 0) return blockCollisions;
		if (pointerCollisions.length > 0) return pointerCollisions;
		return rectIntersection(args);
	}, []);

	const fetchYears = useCallback(async () => {
		const result = await api.getStory();
		return Array.isArray(result) ? result : [];
	}, []);

	const reload = useCallback(async () => {
		try {
			setYears(await fetchYears());
			setError("");
		} catch (loadError) {
			setError(loadError.message || "A történet betöltése nem sikerült.");
		} finally {
			setLoading(false);
		}
	}, [fetchYears]);

	useEffect(() => {
		let active = true;
		fetchYears()
			.then((items) => {
				if (active) {
					setYears(items);
					setError("");
				}
			})
			.catch((loadError) => {
				if (active) {
					setError(loadError.message || "A történet betöltése nem sikerült.");
				}
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [fetchYears]);

	useEffect(() => {
		if (params.get("uj-ev") === "1" && !loading) {
			yearInputRef.current?.focus();
			setParams({}, { replace: true });
		}
	}, [params, loading, setParams]);

	const newestYearId = years.at(-1)?.id;
	const isOpen = (year) =>
		openYears ? openYears.has(year.id) : year.id === newestYearId;

	function setYearOpen(yearId, open) {
		setOpenYears((current) => {
			const base = current ?? new Set(newestYearId ? [newestYearId] : []);
			const next = new Set(base);
			if (open) next.add(yearId);
			else next.delete(yearId);
			return next;
		});
	}

	function jumpToYear(year) {
		setYearOpen(year.id, true);
		requestAnimationFrame(() =>
			document
				.getElementById(`ev-${year.id}`)
				?.scrollIntoView({ behavior: "smooth", block: "start" }),
		);
	}

	async function guardEditing() {
		if (!editingId || !dirty) return true;
		return confirm({
			title: "Elveted a nem mentett módosításokat?",
			description:
				"Másik blokk megnyitásakor a jelenlegi változtatások elvesznek.",
			confirmLabel: "Elvetés",
			destructive: true,
		});
	}

	async function startEditing(blockId) {
		if (blockId !== editingId && !(await guardEditing())) return;
		setDirty(false);
		setEditingId(blockId);
	}

	async function run(action, fallback) {
		setBusy(true);
		try {
			await action();
		} catch (actionError) {
			notify.error(fallback, actionError.message);
		} finally {
			setBusy(false);
		}
	}

	function addYear(event) {
		event.preventDefault();
		return run(async () => {
			const year = Number(yearDraft);
			await api.createStoryYear(year, token);
			await reload();
			notify.success("Az év hozzáadva", String(year));
		}, "Az év hozzáadása nem sikerült");
	}

	function addBlock(year) {
		return run(async () => {
			const block = await api.createStoryBlock(year.id, token);
			await reload();
			setYearOpen(year.id, true);
			setDirty(false);
			setEditingId(block.id);
		}, "A blokk létrehozása nem sikerült");
	}

	async function removeBlock(block) {
		const confirmed = await confirm({
			title: "Törlöd ezt a történetblokkot?",
			description:
				block.title || "A blokk és a hozzá tartozó képek véglegesen törlődnek.",
			confirmLabel: "Törlés",
			destructive: true,
		});
		if (!confirmed) return;
		await run(async () => {
			await api.deleteStoryBlock(block.id, token);
			setYears((current) =>
				current.map((year) => ({
					...year,
					blocks: year.blocks.filter((item) => item.id !== block.id),
				})),
			);
			if (editingId === block.id) {
				setEditingId(null);
				setDirty(false);
			}
			notify.success("A blokk törölve");
		}, "A blokk törlése nem sikerült");
	}

	async function removeYear(year) {
		const detail = year.blocks.length
			? `A benne lévő ${year.blocks.length} blokk is törlődik.`
			: undefined;
		const confirmed = await confirm({
			title: `Törlöd a(z) ${year.year}. évet?`,
			description: detail,
			confirmLabel: "Törlés",
			destructive: true,
		});
		if (!confirmed) return;
		await run(async () => {
			await api.deleteStoryYear(year.id, token);
			setYears((current) => current.filter((item) => item.id !== year.id));
			notify.success("Az év törölve", String(year.year));
		}, "Az év törlése nem sikerült");
	}

	function shiftBlock(block, year, newIndex) {
		const oldIndex = year.blocks.findIndex((b) => b.id === block.id);
		if (oldIndex < 0 || oldIndex === newIndex) return;

		setYears((current) =>
			current.map((y) =>
				y.id === year.id
					? { ...y, blocks: arrayMove(y.blocks, oldIndex, newIndex) }
					: y,
			),
		);

		return run(async () => {
			await api.moveStoryBlock(
				block.id,
				{ yearId: year.id, orderIndex: newIndex },
				token,
			);
			await reload();
			notify.success("Sorrend módosítva");
		}, "Az áthelyezés nem sikerült");
	}

	function handleDragStart(event) {
		const { active } = event;
		const sourceYear = years.find((y) =>
			y.blocks.some((b) => b.id === active.id),
		);
		if (!sourceYear) return;
		const initialIndex = sourceYear.blocks.findIndex(
			(b) => b.id === active.id,
		);
		setActiveDrag({
			id: active.id,
			initialYearId: sourceYear.id,
			initialIndex,
		});
	}

	function handleDragOver(event) {
		const { active, over } = event;
		if (!over || active.id === over.id) return;

		const activeYear = years.find((y) =>
			y.blocks.some((b) => b.id === active.id),
		);
		const overYearId = over.data.current?.yearId;
		const overYear = years.find((y) => y.id === overYearId);
		if (!activeYear || !overYear || activeYear.id === overYear.id) return;

		const movingBlock = activeYear.blocks.find((b) => b.id === active.id);
		if (!movingBlock) return;

		setYears((current) =>
			current.map((y) => {
				if (y.id === activeYear.id) {
					return {
						...y,
						blocks: y.blocks.filter((b) => b.id !== active.id),
					};
				}
				if (y.id === overYear.id) {
					const filtered = y.blocks.filter((b) => b.id !== active.id);
					if (over.data.current?.isYearDrop) {
						return { ...y, blocks: [...filtered, movingBlock] };
					}
					const overIndex = filtered.findIndex((b) => b.id === over.id);
					const insertIndex = overIndex >= 0 ? overIndex : filtered.length;
					const nextBlocks = [...filtered];
					nextBlocks.splice(insertIndex, 0, movingBlock);
					return { ...y, blocks: nextBlocks };
				}
				return y;
			}),
		);
		setYearOpen(overYear.id, true);
	}

	async function handleDragEnd(event) {
		const { active, over } = event;
		const snapshot = activeDrag;
		setActiveDrag(null);
		if (!snapshot || !over) return;

		const currentYear = years.find((y) =>
			y.blocks.some((b) => b.id === active.id),
		);
		if (!currentYear) return;

		const oldIndex = currentYear.blocks.findIndex((b) => b.id === active.id);
		if (oldIndex < 0) return;

		let finalIndex = oldIndex;
		if (
			currentYear.id === snapshot.initialYearId &&
			!over.data.current?.isYearDrop &&
			active.id !== over.id
		) {
			const overIndex = currentYear.blocks.findIndex((b) => b.id === over.id);
			if (overIndex >= 0) {
				finalIndex = overIndex;
				setYears((current) =>
					current.map((y) =>
						y.id === currentYear.id
							? { ...y, blocks: arrayMove(y.blocks, oldIndex, finalIndex) }
							: y,
					),
				);
			}
		}

		if (
			currentYear.id === snapshot.initialYearId &&
			finalIndex === snapshot.initialIndex
		) {
			return;
		}

		const isSameYear = currentYear.id === snapshot.initialYearId;
		await run(async () => {
			await api.moveStoryBlock(
				active.id,
				{ yearId: currentYear.id, orderIndex: finalIndex },
				token,
			);
			await reload();
			notify.success(
				isSameYear ? "Sorrend módosítva" : `Áthelyezve: ${currentYear.year}`,
			);
		}, "Az áthelyezés nem sikerült");
	}

	function handleDragCancel() {
		setActiveDrag(null);
		reload();
	}

	const activeOverlayBlock = useMemo(() => {
		if (!activeDrag) return null;
		return years
			.flatMap((y) => y.blocks)
			.find((b) => b.id === activeDrag.id);
	}, [activeDrag, years]);

	const albumYear = useMemo(
		() => years.find((y) => y.id === albumYearId) || null,
		[years, albumYearId],
	);

	const totalBlocks = useMemo(
		() => years.reduce((sum, year) => sum + year.blocks.length, 0),
		[years],
	);

	return (
		<div className="min-w-0">
			<div className="mb-6 flex flex-wrap items-end justify-between gap-4 max-[600px]:mb-5 max-[600px]:items-stretch">
				<div>
					<p className="admin-honey mb-2 mt-0 text-[11px] font-semibold uppercase tracking-[0.16em]">
						Tartalomkezelés
					</p>
					<h1 className="admin-heading admin-page-title m-0 font-serif text-[34px] font-semibold">
						Történet és idővonal
					</h1>
					<p className="admin-muted mb-0 mt-2 max-w-[620px] text-sm leading-6">
						Évek és történetblokkok szerkesztése. A módosítások mentés után
						jelennek meg a weboldalon.
					</p>
				</div>
				<form
					className="flex items-end gap-2 max-[600px]:w-full"
					onSubmit={addYear}
				>
					<Field className="min-w-0 flex-1">
						<FieldLabel>Új év</FieldLabel>
						<Input
							max="2200"
							min="1900"
							nativeInput
							onChange={(event) => setYearDraft(event.target.value)}
							ref={yearInputRef}
							required
							type="number"
							value={yearDraft}
						/>
					</Field>
					<Button disabled={busy} type="submit">
						<IconPlus aria-hidden size={16} /> Év hozzáadása
					</Button>
				</form>
			</div>

			{error && (
				<div
					className="admin-error mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md p-4 text-sm"
					role="alert"
				>
					<span>{error}</span>
					<Button onClick={reload} size="sm" variant="outline">
						Újrapróbálom
					</Button>
				</div>
			)}

			{years.length > 2 && (
				<nav
					aria-label="Ugrás évre"
					className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1"
				>
					{years.map((year) => (
						<Button
							className="shrink-0"
							key={year.id}
							onClick={() => jumpToYear(year)}
							size="xs"
							variant="outline"
						>
							{year.year}
						</Button>
					))}
				</nav>
			)}

			{loading ? (
				<div className="grid gap-3">
					{[0, 1, 2].map((row) => (
						<Skeleton className="h-14 w-full" key={row} />
					))}
				</div>
			) : years.length === 0 ? (
				<div className="admin-panel rounded-lg">
					<Empty>
						<EmptyHeader>
							<EmptyTitle>Még nincs év az idővonalon</EmptyTitle>
							<EmptyDescription>
								Hozz létre egy évet a történetblokkok hozzáadásához.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				</div>
			) : (
				<DndContext
					collisionDetection={collisionDetection}
					onDragCancel={handleDragCancel}
					onDragEnd={handleDragEnd}
					onDragOver={handleDragOver}
					onDragStart={handleDragStart}
					sensors={sensors}
				>
					<div className="grid gap-4">
						{years.map((year) => (
							<YearSection
								activeYearId={activeDrag?.initialYearId}
								busy={busy}
								key={year.id}
								onAddBlock={addBlock}
								onDeleteYear={removeYear}
								onOpenAlbum={() => setAlbumYearId(year.id)}
								onToggle={(open) => setYearOpen(year.id, open)}
								open={
									isOpen(year) ||
									year.blocks.some((block) => block.id === editingId)
								}
								year={year}
							>
								{year.blocks.map((block, index) => (
									<SortableStoryBlock
										block={block}
										busy={busy}
										editing={editingId === block.id}
										key={block.id}
										onDelete={() => removeBlock(block)}
										onEdit={() => startEditing(block.id)}
										onShift={(delta) =>
											shiftBlock(block, year, index + delta)
										}
										position={index}
										siblings={year.blocks.length}
										yearId={year.id}
									>
										{editingId === block.id && (
											<StoryTextEditor
												block={block}
												key={block.id}
												onCancel={() => {
													setEditingId(null);
													setDirty(false);
												}}
												onDirtyChange={setDirty}
												onSaved={async () => {
													await reload();
													setEditingId(null);
													setDirty(false);
												}}
												token={token}
											/>
										)}
									</SortableStoryBlock>
								))}
							</YearSection>
						))}
					</div>
					<DragOverlay dropAnimation={dropAnimation}>
						{activeOverlayBlock ? (
							<div className="admin-panel rounded-md border border-[var(--admin-honey)] px-3 py-4 shadow-xl">
								<div className="flex items-center gap-2">
									<span className="admin-button-quiet grid size-9 shrink-0 place-items-center rounded-md">
										<IconGripVertical aria-hidden size={18} />
									</span>
									<div className="min-w-0 flex-1">
										<strong className="admin-heading block overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold">
											{activeOverlayBlock.title || "Cím nélküli blokk"}
										</strong>
										<p className="admin-muted mb-0 mt-1 line-clamp-2 text-xs leading-5">
											{previewText(activeOverlayBlock.content) || "Üres szöveg"}
										</p>
									</div>
								</div>
							</div>
						) : null}
					</DragOverlay>
					<p className="admin-muted mt-4 text-xs">
						{years.length} év · {totalBlocks} blokk
					</p>
				</DndContext>
			)}

			{albumYear && (
				<YearAlbumModal
					onChanged={reload}
					onClose={() => setAlbumYearId(null)}
					token={token}
					year={albumYear}
				/>
			)}
		</div>
	);
}

function YearSection({
	year,
	activeYearId,
	busy,
	open,
	onToggle,
	onAddBlock,
	onDeleteYear,
	onOpenAlbum,
	children,
}) {
	const { setNodeRef, isOver } = useDroppable({
		id: `year:${year.id}`,
		data: { yearId: year.id, isYearDrop: true },
	});

	const showDropHighlight = isOver && activeYearId && activeYearId !== year.id;
	const albumCount = year.albumImages?.length || 0;

	return (
		<section
			className={`admin-year scroll-mt-20 overflow-hidden ${showDropHighlight ? "admin-year-drop" : ""}`}
			id={`ev-${year.id}`}
			ref={setNodeRef}
		>
			<header className="flex flex-wrap items-center justify-between gap-3 py-3 max-[600px]:gap-2">
				<button
					aria-expanded={open}
					className="admin-year-header flex min-h-11 min-w-0 items-center gap-2 rounded-md pr-3 text-left"
					onClick={() => onToggle(!open)}
					type="button"
				>
					<IconChevronDown
						aria-hidden
						className={`shrink-0 transition-transform ${open ? "" : "-rotate-90"}`}
						size={18}
					/>
					<span className="admin-honey font-serif text-2xl font-semibold">
						{year.year}
					</span>
					<Badge variant="secondary">{year.blocks.length} blokk</Badge>
				</button>
				<div className="admin-year-actions flex flex-wrap gap-2">
					<Button
						disabled={busy}
						onClick={onOpenAlbum}
						size="sm"
						variant="outline"
					>
						<IconPhoto aria-hidden size={14} /> Album ({albumCount})
					</Button>
					<Button
						disabled={busy}
						onClick={() => onAddBlock(year)}
						size="sm"
						variant="outline"
					>
						<IconPlus aria-hidden size={14} /> Blokk
					</Button>
					<Button
						aria-label={`${year.year}. év törlése`}
						disabled={busy}
						onClick={() => onDeleteYear(year)}
						size="sm"
						variant="ghost"
					>
						Év törlése
					</Button>
				</div>
			</header>
			{open && (
				<SortableContext
					items={year.blocks.map((block) => block.id)}
					strategy={verticalListSortingStrategy}
				>
					<div className="admin-panel mb-3 rounded-md px-3 max-[600px]:px-2 py-4">
						{children}
						{year.blocks.length === 0 && (
							<p className="admin-muted m-0 py-4 text-center text-xs">
								Húzz ide egy blokkot, vagy adj hozzá újat.
							</p>
						)}
					</div>
				</SortableContext>
			)}
		</section>
	);
}

function SortableStoryBlock({
	block,
	yearId,
	busy,
	editing,
	position,
	siblings,
	onEdit,
	onDelete,
	onShift,
	children,
}) {
	return (
		<SortableItem
			animateLayoutChanges={animateLayoutChanges}
			data={{ yearId }}
			disabled={busy}
			id={block.id}
			transition={{
				duration: 200,
				easing: "cubic-bezier(0.25, 1, 0.5, 1)",
			}}
		>
			{({ setNodeRef, style, isDragging, handleProps }) => (
				<article
					className={`admin-block !border-b-0 ${isDragging ? "pointer-events-none opacity-0" : ""}`}
					ref={setNodeRef}
					style={style}
				>
					<div className="flex items-center gap-2 my-4">
						<button
							aria-label="Blokk átrendezése"
							className="admin-button-quiet admin-block-drag grid size-9 shrink-0 touch-none place-items-center rounded-md focus-visible:outline-2"
							type="button"
							{...handleProps}
						>
							<IconGripVertical aria-hidden size={18} />
						</button>
						<div className="min-w-0 flex-1">
							<strong className="admin-heading block overflow-hidden text-ellipsis whitespace-nowrap text-sm font-semibold">
								{block.title || "Cím nélküli blokk"}
							</strong>
							<p className="admin-muted mb-0 mt-1 line-clamp-2 text-xs leading-5">
								{previewText(block.content) || "Üres szöveg"}
							</p>
						</div>
						{!editing && (
							<>
								<div className="hidden gap-1 min-[500px]:flex">
									<Button
										aria-label="Feljebb"
										disabled={busy || position === 0}
										onClick={() => onShift(-1)}
										size="icon-xs"
										variant="ghost"
									>
										↑
									</Button>
									<Button
										aria-label="Lejjebb"
										disabled={busy || position === siblings - 1}
										onClick={() => onShift(1)}
										size="icon-xs"
										variant="ghost"
									>
										↓
									</Button>
								</div>
								<Button
									aria-label="Blokk szerkesztése"
									onClick={onEdit}
									size="icon-sm"
									variant="outline"
								>
									<IconPencil aria-hidden size={16} />
								</Button>
							</>
						)}
						<Button
							aria-label="Blokk törlése"
							disabled={busy}
							onClick={onDelete}
							size="icon-sm"
							variant="ghost"
						>
							<IconTrash
								aria-hidden
								className="text-destructive-foreground"
								size={16}
							/>
						</Button>
					</div>
					{children}
				</article>
			)}
		</SortableItem>
	);
}

function previewText(content) {
	try {
		return JSON.parse(content)
			.content.flatMap((paragraph) =>
				(paragraph.content || []).map((node) => node.text || ""),
			)
			.join(" ")
			.slice(0, 170);
	} catch {
		return "";
	}
}

export default StoryManagePage;
