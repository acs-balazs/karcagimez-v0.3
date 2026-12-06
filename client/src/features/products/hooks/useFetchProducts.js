import { useCallback, useEffect, useState } from "react";
import { api } from "../../../services/api.js";

export function invalidateProductsCache() {
	api.invalidateProducts?.();
}

export function useFetchProducts() {
	const [products, setProducts] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		let isCurrent = true;

		api.getProducts()
			.then((list) => {
				if (!Array.isArray(list)) {
					throw new Error("A terméklista formátuma érvénytelen.");
				}
				if (isCurrent) {
					setProducts(list);
					setError("");
				}
			})
			.catch((requestError) => {
				if (isCurrent) {
					setError(
						requestError.message || "A termékek betöltése nem sikerült.",
					);
				}
			})
			.finally(() => {
				if (isCurrent) {
					setLoading(false);
				}
			});

		return () => {
			isCurrent = false;
		};
	}, [reloadKey]);

	const retry = useCallback(() => {
		api.invalidateProducts();
		setError("");
		setLoading(true);
		setReloadKey((key) => key + 1);
	}, []);

	return { products, loading, error, retry };
}
