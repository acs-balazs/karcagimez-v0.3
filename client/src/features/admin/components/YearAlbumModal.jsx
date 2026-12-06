import { useMemo, useRef, useState } from "react";
import {
	IconGripVertical,
	IconPhotoPlus,
	IconTrash,
	IconX,
} from "@tabler/icons-react";
import { Button } from "@/components/coss/button";
import { Input } from "@/components/coss/input";
import { api, getImageUrl } from "../../../services/api.js";
import { notify } from "../lib/notify.js";
import { SortableItem, SortableList } from "./SortableDnd.jsx";

export default function YearAlbumModal({ year, token, onClose, onChanged }) {
	const fileInputRef = useRef(null);
	const [uploading, setUploading] = useState(false);
	const [isDraggingFiles, setIsDraggingFiles] = useState(false);
	const [savingId, setSavingId] = useState(null);
	const [reorderingId, setReorderingId] = useState(null);
	const [imageOrder, setImageOrder] = useState(() =>
		(year.albumImages || []).map((image) => image.id),
	);
	const [drafts, setDrafts] = useState(() =>
		Object.fromEntries(
			(year.albumImages || []).map((img) => [
				img.id,
				{ alt: img.alt || "", caption: img.caption || "" },
			]),
		),
	);

	const images = useMemo(() => {
		const serverImages = year.albumImages || [];
		const byId = new Map(serverImages.map((image) => [image.id, image]));
		const ordered = imageOrder.map((id) => byId.get(id)).filter(Boolean);
		const known = new Set(ordered.map((image) => image.id));
		return [...ordered, ...serverImages.filter((image) => !known.has(image.id))];
	}, [year.albumImages, imageOrder]);

	async function handleFilesSelected(fileList) {
		const files = Array.from(fileList || []).filter((f) =>
			["image/jpeg", "image/png", "image/webp"].includes(f.type),
		);
		if (files.length === 0) return;

		setUploading(true);
		let uploadedCount = 0;
		try {
			for (const file of files) {
				const url = await api.uploadImage(file, token);
				const defaultAlt = file.name.replace(/\.[^.]+$/, "") || `${year.year} fotó`;
				const created = await api.createStoryAlbumImage(
					year.id,
					{ url, alt: defaultAlt, caption: null },
					token,
				);
				setDrafts((prev) => ({
					...prev,
					[created.id]: { alt: created.alt, caption: "" },
				}));
				uploadedCount += 1;
			}
			await onChanged();
			notify.success(`${uploadedCount} kép hozzáadva az albumhoz`);
		} catch (err) {
			notify.error("A feltöltés nem sikerült", err.message);
		} finally {
			setUploading(false);
		}
	}

	async function handleSaveMeta(image) {
		const draft = drafts[image.id] || {
			alt: image.alt || "",
			caption: image.caption || "",
		};
		if (!draft.alt.trim()) {
			notify.error("Hiányzó leírás", "Adj meg egy rövid képleírást (alt szöveg).");
			return;
		}
		setSavingId(image.id);
		try {
			await api.updateStoryAlbumImage(
				image.id,
				{ alt: draft.alt.trim(), caption: draft.caption.trim() || null },
				token,
			);
			await onChanged();
			notify.success("Képadatok mentve");
		} catch (err) {
			notify.error("Mentés sikertelen", err.message);
		} finally {
			setSavingId(null);
		}
	}

	async function handleDelete(imageId) {
		setSavingId(imageId);
		try {
			await api.deleteStoryAlbumImage(imageId, token);
			await onChanged();
			notify.success("Kép törölve");
		} catch (err) {
			notify.error("Törlés sikertelen", err.message);
		} finally {
			setSavingId(null);
		}
	}

	async function handleReorder(reorderedImages, { activeId, newIndex }) {
		const previousOrder = images.map((image) => image.id);
		setImageOrder(reorderedImages.map((image) => image.id));
		setReorderingId(activeId);

		try {
			await api.moveStoryAlbumImage(activeId, newIndex, token);
			await onChanged();
			notify.success("Képsorrend mentve");
		} catch (err) {
			setImageOrder(previousOrder);
			notify.error("A képsorrend mentése nem sikerült", err.message);
		} finally {
			setReorderingId(null);
		}
	}

	const listDisabled = Boolean(reorderingId) || uploading;

	return (
		<div
			aria-modal="true"
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
			onClick={(e) => {
				if (e.target === e.currentTarget) onClose();
			}}
			role="dialog"
		>
			<div className="admin-panel flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl shadow-2xl">
				<header className="flex items-center justify-between border-b border-[var(--admin-line)] px-5 py-4">
					<div>
						<h2 className="admin-heading m-0 font-serif text-xl font-semibold">
							{year.year} · Fotóalbum ({images.length} kép)
						</h2>
						<p className="admin-muted m-0 mt-0.5 text-xs">
							A feltöltött képek az év alatti elválasztó vonal közepén lévő Album gombbal nyithatók meg.
						</p>
					</div>
					<Button aria-label="Bezárás" onClick={onClose} size="icon-sm" variant="ghost">
						<IconX aria-hidden size={18} />
					</Button>
				</header>

				<div className="flex-1 space-y-4 overflow-y-auto p-5">
					<div
						className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-dashed p-4 transition-colors ${
							isDraggingFiles
								? "border-primary bg-primary/10"
								: "border-[var(--admin-line)] bg-black/20"
						}`}
						onDragEnter={(event) => {
							event.preventDefault();
							if (!uploading) setIsDraggingFiles(true);
						}}
						onDragLeave={(event) => {
							event.preventDefault();
							if (!event.currentTarget.contains(event.relatedTarget)) {
								setIsDraggingFiles(false);
							}
						}}
						onDragOver={(event) => {
							event.preventDefault();
							event.dataTransfer.dropEffect = uploading ? "none" : "copy";
						}}
						onDrop={(event) => {
							event.preventDefault();
							setIsDraggingFiles(false);
							if (!uploading) handleFilesSelected(event.dataTransfer.files);
						}}
					>
						<p className="admin-muted m-0 text-xs">
							Dobd ide a képeket, vagy válassz ki egyszerre többet (JPG, PNG, WebP — automatikus WebP tömörítéssel).
						</p>
						<Button
							disabled={uploading}
							loading={uploading}
							onClick={() => fileInputRef.current?.click()}
							size="sm"
							variant="outline"
						>
							<IconPhotoPlus aria-hidden size={16} /> Képek feltöltése
						</Button>
						<input
							accept="image/jpeg,image/png,image/webp"
							className="hidden"
							multiple
							onChange={(e) => {
								handleFilesSelected(e.target.files);
								e.target.value = "";
							}}
							ref={fileInputRef}
							type="file"
						/>
					</div>

					{images.length === 0 ? (
						<p className="admin-muted py-8 text-center text-sm">
							Még nincs kép ebben az évben. Tölts fel legalább egyet, hogy megjelenjen az Album gomb a weboldalon.
						</p>
					) : (
						<SortableList
							disabled={listDisabled}
							items={images}
							onReorder={handleReorder}
							restrictVertical
						>
							<div className="grid gap-3">
								{images.map((image, index) => {
									const draft = drafts[image.id] || {
										alt: image.alt || "",
										caption: image.caption || "",
									};
									const isDirty =
										(drafts[image.id]?.alt ?? image.alt ?? "") !== (image.alt || "") ||
										(drafts[image.id]?.caption ?? image.caption ?? "") !== (image.caption || "");
									const saving = savingId === image.id || reorderingId === image.id;

									return (
										<SortableItem disabled={listDisabled} id={image.id} key={image.id}>
											{({ setNodeRef, style, isDragging, handleProps }) => (
												<div
													className={`flex flex-col gap-3 rounded-lg border border-[var(--admin-line)] bg-black/25 p-3 sm:flex-row sm:items-center ${
														isDragging ? "opacity-45 shadow-lg" : ""
													}`}
													ref={setNodeRef}
													style={style}
												>
													<button
														aria-label={`${index + 1}. kép átrendezése`}
														className="admin-button-quiet grid size-9 shrink-0 touch-none place-items-center rounded-md self-start sm:self-center"
														disabled={listDisabled}
														type="button"
														{...handleProps}
													>
														<IconGripVertical aria-hidden size={18} />
													</button>
													<div className="relative shrink-0">
														<img
															alt={image.alt}
															className="h-24 w-32 rounded-md object-cover"
															src={getImageUrl(image.url)}
														/>
														<span className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white">
															#{index + 1}
														</span>
													</div>

													<div className="grid min-w-0 flex-1 gap-2">
														<Input
															aria-label="Képaláírás"
															onChange={(event) =>
																setDrafts((current) => ({
																	...current,
																	[image.id]: { ...draft, caption: event.target.value },
																}))
															}
															placeholder="Képaláírás (opcionális, a nézegetőben a kép alatt jelenik meg)"
															value={draft.caption}
														/>
														<Input
															aria-label="Alternatív szöveg (alt)"
															onChange={(event) =>
																setDrafts((current) => ({
																	...current,
																	[image.id]: { ...draft, alt: event.target.value },
																}))
															}
															placeholder="Rövid képleírás (alt szöveg)"
															value={draft.alt}
														/>
													</div>

													<div className="flex shrink-0 items-center justify-end gap-1.5">
														{isDirty && (
															<Button
																disabled={saving}
																onClick={() => handleSaveMeta(image)}
																size="sm"
																variant="outline"
															>
																Mentés
															</Button>
														)}
														<Button
															aria-label="Kép törlése"
															disabled={saving}
															onClick={() => handleDelete(image.id)}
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
												</div>
											)}
										</SortableItem>
									);
								})}
							</div>
						</SortableList>
					)}
				</div>
			</div>
		</div>
	);
}
