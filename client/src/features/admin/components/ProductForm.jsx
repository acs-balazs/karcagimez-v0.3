import { useState } from "react";
import { Button } from "@/components/coss/button";
import { Field, FieldLabel } from "@/components/coss/field";
import { Input } from "@/components/coss/input";
import { SheetFooter, SheetPanel } from "@/components/coss/sheet";
import { Textarea } from "@/components/coss/textarea";
import { api, formatPrice } from "../../../services/api.js";
import { notify } from "../lib/notify.js";
import ImageUploader from "./ImageUploader.jsx";
import ProductImageList from "./ProductImageList.jsx";

const emptyProduct = {
	name: "",
	desc: "",
	images: [],
	price500g: "",
	price1kg: "",
	themeColor: "",
};

let nextImageId = 0;

function createImageId() {
	nextImageId += 1;
	return `new-${Date.now()}-${nextImageId}`;
}

function ProductForm({ product, onCancel, onDirtyChange, onSave, token }) {
	const [values, setValues] = useState(() =>
		product
			? {
					name: product.name || "",
					desc: product.desc || "",
					images: (
						product.images ||
						(product.image
							? [
									{
										id: `legacy-${product.id}`,
										url: product.image,
										alt: product.name,
										isHero: false,
										isShowcase: true,
									},
								]
							: [])
					).map((image, index) => ({
						...image,
						id: image.id || `image-${index}`,
					})),
					price500g: String(product.price500g ?? ""),
					price1kg: String(product.price1kg ?? ""),
					themeColor: product.themeColor || "",
				}
			: emptyProduct,
	);
	const [saving, setSaving] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState("");

	function setValue(name, value) {
		setValues((currentValues) => ({ ...currentValues, [name]: value }));
		onDirtyChange?.(true);
	}

	function updateField(event) {
		setValue(event.target.name, event.target.value);
	}

	async function handleOptimizedImageUpload(
		webpFile,
		originalName,
		signal,
		targetRole = "gallery",
	) {
		setError("");

		try {
			const uploadedUrl = await api.uploadProductImage(webpFile, token, signal);
			setValues((current) => ({
				...current,
				images: [
					...current.images.map((image) => ({
						...image,
						isHero:
							targetRole === "hero" ? false : Boolean(image.isHero),
						isShowcase:
							targetRole === "showcase" ? false : Boolean(image.isShowcase),
					})),
					{
						id: createImageId(),
						url: uploadedUrl,
						alt: current.name.trim() || originalName || "Termékkép",
						isHero: targetRole === "hero",
						isShowcase: targetRole === "showcase",
					},
				],
			}));
			onDirtyChange?.(true);
			notify.success(
				"Kép optimalizálva és feltöltve",
				originalName || webpFile.name,
			);
			return uploadedUrl;
		} catch (uploadError) {
			if (uploadError.name !== "AbortError") {
				setError(uploadError.message || "A kép feltöltése nem sikerült.");
			}
			throw uploadError;
		}
	}

	async function handleSubmit(event) {
		event.preventDefault();
		setSaving(true);
		setError("");

		try {
			await onSave(
				{
					name: values.name.trim(),
					desc: values.desc.trim() || null,
					price500g: Number(values.price500g),
					price1kg: Number(values.price1kg),
					themeColor: values.themeColor.trim() || null,
					images: values.images.map(({ url, alt, isHero, isShowcase }) => ({
						url,
						alt,
						isHero,
						isShowcase,
					})),
				},
				product?.id,
			);
		} catch (saveError) {
			setError(saveError.message || "A termék mentése nem sikerült.");
			setSaving(false);
		}
	}

	return (
		<form className="contents" onSubmit={handleSubmit}>
			<SheetPanel>
				<div className="grid gap-4">
					<Field>
						<FieldLabel>Termék neve</FieldLabel>
						<Input
							autoComplete="off"
							name="name"
							onChange={updateField}
							required
							value={values.name}
						/>
					</Field>
					<Field>
						<FieldLabel>Leírás</FieldLabel>
						<Textarea name="desc" onChange={updateField} value={values.desc} />
					</Field>
					<div className="grid gap-3">
						<div>
							<span className="font-medium text-sm">Termékképek</span>
							<p className="m-0 mt-1 text-xs leading-5 text-muted-foreground">
								Húzd a képet a kívánt kijelölt keretbe, a galériaképek sorrendje
								a lista alatt rendezhető.
							</p>
						</div>
						<ProductImageList
							disabled={uploading || saving}
							images={values.images}
							onChange={(images) => setValue("images", images)}
						/>
						<ImageUploader
							aspectRatio={4 / 3}
							disabled={saving}
							onUploadFile={handleOptimizedImageUpload}
							onProcessingChange={(active) => {
								setUploading(active);
								if (active) onDirtyChange?.(true);
							}}
						/>
					</div>
					<Field>
						<FieldLabel>Méz színe (főoldali kiemelés)</FieldLabel>
						<div className="flex items-center gap-2">
							<input
								aria-label="Méz színválasztó"
								className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
								disabled={saving}
								onChange={(e) => setValue("themeColor", e.target.value.toUpperCase())}
								type="color"
								value={/^#[0-9A-Fa-f]{6}$/.test(values.themeColor) ? values.themeColor : "#E5A93C"}
							/>
							<Input
								autoComplete="off"
								className="font-mono uppercase"
								disabled={saving}
								maxLength={7}
								name="themeColor"
								onChange={updateField}
								placeholder="Automatikus (pl. #D99B26)"
								value={values.themeColor}
							/>
							{values.themeColor && (
								<Button
									disabled={saving}
									onClick={() => setValue("themeColor", "")}
									size="sm"
									type="button"
									variant="outline"
								>
									Automatikus
								</Button>
							)}
						</div>
						<p className="m-0 mt-1 text-xs leading-5 text-muted-foreground">
							Üresen hagyva mentéskor a szerver automatikusan kiszámítja a főoldali kép közepéből.
						</p>
					</Field>
					<div className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
						<Field>
							<FieldLabel>
								Ár · 500 g
								{values.price500g
									? ` (${formatPrice(Number(values.price500g))})`
									: ""}
							</FieldLabel>
							<Input
								min="0"
								name="price500g"
								onChange={updateField}
								required
								type="number"
								value={values.price500g}
							/>
						</Field>
						<Field>
							<FieldLabel>
								Ár · 1 kg
								{values.price1kg
									? ` (${formatPrice(Number(values.price1kg))})`
									: ""}
							</FieldLabel>
							<Input
								min="0"
								name="price1kg"
								onChange={updateField}
								required
								type="number"
								value={values.price1kg}
							/>
						</Field>
					</div>
					{error && (
						<p
							className="m-0 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-destructive-foreground text-sm"
							role="alert"
						>
							{error}
						</p>
					)}
				</div>
			</SheetPanel>
			<SheetFooter>
				<Button onClick={onCancel} type="button" variant="ghost">
					Mégse
				</Button>
				<Button disabled={uploading} loading={saving} type="submit">
					{product ? "Módosítások mentése" : "Termék létrehozása"}
				</Button>
			</SheetFooter>
		</form>
	);
}

export default ProductForm;
