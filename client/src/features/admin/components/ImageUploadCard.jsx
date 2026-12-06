import { useCallback, useEffect, useRef } from "react";
import Cropper from "react-easy-crop";
import { IconCheck, IconSparkles, IconTrash, IconX } from "@tabler/icons-react";
import { Button } from "@/components/coss/button";
import { getCroppedWebpFile } from "../../../utils/cropImage.js";

const ASPECT_OPTIONS = [
	{ label: "3:4 Álló", value: 3 / 4 },
	{ label: "1:1 Négyzet", value: 1 },
	{ label: "4:3 Fekvő", value: 4 / 3 },
];

function formatBytes(bytes) {
	if (!bytes) return "0 B";
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function statusText(item) {
	if (item.status === "saving-crop") return "Vágás mentése…";
	if (item.status === "queued") return `AI sorban · ${item.progress}%`;
	if (item.status === "processing")
		return `AI háttér eltávolítása · ${item.progress}%`;
	if (item.status === "uploading") return "WebP optimalizálás és feltöltés…";
	if (item.status === "done") return "Feltöltve";
	if (item.status === "error") return "Figyelem szükséges";
	return "Vágásra vár";
}

export default function ImageUploadCard({
	item,
	position,
	onChooseAi,
	onUpdate,
	onRemove,
	onRetry,
	onCancel,
}) {
	const cropStageRef = useRef(null);

	const onCropComplete = useCallback(
		(_, croppedAreaPixels) => {
			onUpdate({ croppedAreaPixels });
		},
		[onUpdate],
	);

	const nudgeCrop = useCallback(
		(dx, dy) => {
			if (item.status !== "cropping") return;
			onUpdate({
				crop: {
					x: (item.crop?.x || 0) + dx,
					y: (item.crop?.y || 0) + dy,
				},
			});
		},
		[item.crop, item.status, onUpdate],
	);

	useEffect(() => {
		const el = cropStageRef.current;
		if (!el || item.status !== "cropping") return;

		function handleWheel(event) {
			event.preventDefault();
			event.stopPropagation();

			const delta =
				Math.abs(event.deltaY) >= Math.abs(event.deltaX)
					? event.deltaY
					: event.deltaX;
			const step =
				Math.sign(delta) * Math.min(28, Math.max(8, Math.abs(delta) * 0.25));

			if (event.shiftKey) {
				nudgeCrop(-step, 0);
			} else {
				nudgeCrop(0, -step);
			}
		}

		el.addEventListener("wheel", handleWheel, { passive: false });
		return () => el.removeEventListener("wheel", handleWheel);
	}, [item.status, nudgeCrop]);

	function handleKeyDown(event) {
		if (item.status !== "cropping") return;
		const step = event.shiftKey ? 18 : 6;

		if (event.key === "ArrowUp") {
			event.preventDefault();
			nudgeCrop(0, step);
		} else if (event.key === "ArrowDown") {
			event.preventDefault();
			nudgeCrop(0, -step);
		} else if (event.key === "ArrowLeft") {
			event.preventDefault();
			nudgeCrop(step, 0);
		} else if (event.key === "ArrowRight") {
			event.preventDefault();
			nudgeCrop(-step, 0);
		}
	}

	async function saveCrop() {
		if (!item.croppedAreaPixels || item.status !== "cropping") return;
		onUpdate({ status: "saving-crop", error: "" });
		try {
			const croppedFile = await getCroppedWebpFile(
				item.objectUrl,
				item.croppedAreaPixels,
				1200,
				0.85,
			);
			onUpdate({
				croppedFile,
				status: "ai-choice",
				progress: 0,
			});
		} catch (error) {
			onUpdate({
				status: "error",
				error: error.message || "A kivágott kép mentése nem sikerült.",
			});
		}
	}

	const isBusy = ["saving-crop", "queued", "processing", "uploading"].includes(
		item.status,
	);
	const safeZoom = Math.max(1, item.zoom || 1);

	return (
		<article className="admin-upload-card overflow-hidden rounded-xl border bg-muted/20">
			<header className="flex items-center gap-3 border-b px-3 py-2.5">
				<span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
					{position}
				</span>
				<div className="min-w-0 flex-1">
					<strong className="block truncate text-sm font-medium">
						{item.name}
					</strong>
					<span className="text-xs text-muted-foreground">
						{formatBytes(item.size)} · {statusText(item)}
					</span>
				</div>
				{!isBusy && (
					<Button
						aria-label={`${item.name} eltávolítása`}
						onClick={onRemove}
						size="icon-sm"
						type="button"
						variant="ghost"
					>
						<IconTrash aria-hidden size={15} />
					</Button>
				)}
				{isBusy && item.status !== "saving-crop" && (
					<Button
						aria-label={`${item.name} feldolgozásának megszakítása`}
						onClick={onCancel}
						size="icon-sm"
						type="button"
						variant="ghost"
					>
						<IconX aria-hidden size={15} />
					</Button>
				)}
			</header>

			{item.status === "cropping" && (
				<div className="grid gap-3 p-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<span className="text-xs text-muted-foreground">Képarány</span>
						<div className="flex gap-1">
							{ASPECT_OPTIONS.map((option) => (
								<button
									className={`rounded px-2 py-1 text-xs transition-colors ${
										item.aspectRatio === option.value
											? "bg-primary font-medium text-primary-foreground"
											: "border bg-background text-muted-foreground hover:text-foreground"
									}`}
									key={option.label}
									onClick={() =>
										onUpdate({
											aspectRatio: option.value,
											crop: { x: 0, y: 0 },
										})
									}
									type="button"
								>
									{option.label}
								</button>
							))}
						</div>
					</div>
					<div
						aria-label="Képvágó keret — görgetéssel vagy nyílbillentyűkkel mozgatható"
						className="relative h-64 overflow-hidden rounded-lg bg-black focus-visible:outline-2 focus-visible:outline-primary"
						onKeyDown={handleKeyDown}
						onMouseEnter={() =>
							cropStageRef.current?.focus({ preventScroll: true })
						}
						ref={cropStageRef}
						tabIndex={0}
					>
						<Cropper
							aspect={item.aspectRatio}
							crop={item.crop}
							image={item.objectUrl}
							minZoom={1}
							onCropChange={(crop) => onUpdate({ crop })}
							onCropComplete={onCropComplete}
							onZoomChange={(zoom) => onUpdate({ zoom: Math.max(1, zoom) })}
							restrictPosition={true}
							zoom={safeZoom}
							zoomWithScroll={false}
						/>
					</div>
					<p className="m-0 text-[11px] text-muted-foreground">
						Görgő: fel/le · Shift + görgő: jobbra/balra · Nyilak: finomhangolás
					</p>
					<div className="flex items-center gap-3">
						<span className="shrink-0 text-xs text-muted-foreground">
							Nagyítás
						</span>
						<input
							aria-label={`${item.name} nagyítása`}
							className="w-full accent-primary"
							max={3}
							min={1}
							onChange={(event) =>
								onUpdate({ zoom: Number(event.target.value) })
							}
							step={0.05}
							type="range"
							value={safeZoom}
						/>
					</div>
					<div className="flex justify-end">
						<Button onClick={saveCrop} size="sm" type="button">
							Mentés
						</Button>
					</div>
				</div>
			)}

			{item.status === "ai-choice" && (
				<div className="grid gap-4 p-4 text-center">
					<span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
						<IconSparkles aria-hidden size={22} />
					</span>
					<div>
						<h4 className="m-0 text-sm font-semibold">
							Eltávolítsuk a kép hátterét AI-jal?
						</h4>
						<p className="mx-auto mb-0 mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
							Az AI egyesével dolgozza fel a képeket. Addig más képet is
							vághatsz vagy tölthetsz fel.
						</p>
					</div>
					<div className="grid grid-cols-2 gap-2">
						<Button onClick={() => onChooseAi(true)} size="sm" type="button">
							Igen
						</Button>
						<Button
							onClick={() => onChooseAi(false)}
							size="sm"
							type="button"
							variant="outline"
						>
							Nem
						</Button>
					</div>
				</div>
			)}

			{["saving-crop", "queued", "processing", "uploading"].includes(
				item.status,
			) && (
				<div className="admin-upload-progress p-4">
					<div className="admin-upload-orbit mb-4" aria-hidden>
						<span />
						<IconSparkles className="admin-upload-spark" size={22} />
					</div>
					<p className="m-0 text-center text-sm font-medium">
						{statusText(item)}
					</p>
					<div
						aria-label={statusText(item)}
						aria-valuemax={100}
						aria-valuemin={0}
						aria-valuenow={item.progress}
						className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
						role="progressbar"
					>
						<div
							className="admin-upload-progress-bar h-full rounded-full bg-primary transition-[width]"
							style={{
								width: `${Math.max(item.status === "queued" ? 4 : 8, item.progress)}%`,
							}}
						/>
					</div>
				</div>
			)}

			{item.status === "done" && (
				<div className="flex items-center gap-3 p-3 text-sm text-emerald-500">
					<span className="grid size-9 place-items-center rounded-full bg-emerald-500/10">
						<IconCheck aria-hidden size={18} />
					</span>
					<div className="min-w-0 flex-1">
						<strong className="block">A kép feltöltve</strong>
						<span className="text-xs text-muted-foreground">
							Megjelent a termék képlistájában.
						</span>
					</div>
				</div>
			)}

			{item.status === "error" && (
				<div className="grid gap-3 p-3">
					<p className="m-0 text-sm text-destructive-foreground">
						{item.error}
					</p>
					<div className="flex justify-end">
						{(item.objectUrl || item.croppedFile) && (
							<Button
								onClick={onRetry}
								size="sm"
								type="button"
								variant="outline"
							>
								Újrapróbálom
							</Button>
						)}
					</div>
				</div>
			)}
		</article>
	);
}
