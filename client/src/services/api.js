const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export const AUTH_EXPIRED_EVENT = "karcagi-mez:auth-expired";

const CACHE_TTL_MS = 5 * 60 * 1000;
const responseCache = new Map();
const inflightRequests = new Map();

export function invalidateApiCache(prefix = "") {
    for (const key of responseCache.keys()) {
        if (!prefix || key.startsWith(prefix)) {
            responseCache.delete(key);
        }
    }
}


export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

async function request(
    path,
    { token, body, method = "GET", isFormData = false, signal, cacheable = false } = {},
) {
    const upperMethod = method.toUpperCase();
    const useCache = cacheable && upperMethod === "GET" && !token && !signal;

    if (useCache) {
        const cached = responseCache.get(path);
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
            return cached.data;
        }
        if (inflightRequests.has(path)) {
            return inflightRequests.get(path);
        }
    }

    if (upperMethod !== "GET") {
        invalidateApiCache();
    }

    const headers = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (body && !isFormData) {
        headers["Content-Type"] = "application/json";
    }

    const fetchData = async () => {
        let response;

        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method,
                headers,
                body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
                signal,
            });
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                throw error;
            }
            const details = error instanceof Error ? ` (${error.message})` : "";
            throw new ApiError(
                `Nem érhető el a szerver. Ellenőrizd, hogy fut-e a backend${details}`,
                0,
            );
        }

        const responseText = await response.text();
        let payload = responseText;

        if (responseText) {
            try {
                payload = JSON.parse(responseText);
            } catch {
                payload = responseText;
            }
        }

        if (!response.ok) {
            const message =
                typeof payload === "string"
                    ? payload
                    : payload?.message ||
                        payload?.error ||
                        `Sikertelen kérés (${response.status}).`;
            if (token && (response.status === 401 || response.status === 403)) {
                window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
            }
            throw new ApiError(message, response.status);
        }

        if (useCache) {
            responseCache.set(path, { data: payload, ts: Date.now() });
        }

        return payload;
    };

    if (!useCache) {
        return fetchData();
    }

    const inFlight = fetchData();
    inflightRequests.set(path, inFlight);
    try {
        return await inFlight;
    } finally {
        if (inflightRequests.get(path) === inFlight) {
            inflightRequests.delete(path);
        }
    }
}

export const api = {
    getProducts({ includeImages = false } = {}) {
        const path = includeImages ? "/api/products?includeImages=1" : "/api/products";
        return request(path, { cacheable: !includeImages });
    },
    invalidateProducts() {
        invalidateApiCache("/api/products");
    },
    getProduct(slug) {
        return request(`/api/products/${encodeURIComponent(slug)}`, { cacheable: true });
    },
    getStory({ signal } = {}) {
        return request("/api/story", { cacheable: true, signal });
    },
    createStoryYear(year, token) {
        return request("/api/story/years", { method: "POST", body: { year }, token });
    },
    deleteStoryYear(id, token) {
        return request(`/api/story/years/${encodeURIComponent(id)}`, { method: "DELETE", token });
    },
    createStoryAlbumImage(yearId, image, token) {
        return request(`/api/story/years/${encodeURIComponent(yearId)}/album`, {
            method: "POST",
            body: image,
            token,
        });
    },
    updateStoryAlbumImage(id, image, token) {
        return request(`/api/story/album/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: image,
            token,
        });
    },
    moveStoryAlbumImage(id, orderIndex, token) {
        return request(`/api/story/album/${encodeURIComponent(id)}/move`, {
            method: "PATCH",
            body: { orderIndex },
            token,
        });
    },
    deleteStoryAlbumImage(id, token) {
        return request(`/api/story/album/${encodeURIComponent(id)}`, {
            method: "DELETE",
            token,
        });
    },
    createStoryBlock(yearId, token) {
        return request(`/api/story/years/${encodeURIComponent(yearId)}/blocks`, { method: "POST", token });
    },
    updateStoryBlock(id, block, token) {
        return request(`/api/story/blocks/${encodeURIComponent(id)}`, { method: "PUT", body: block, token });
    },
    deleteStoryBlock(id, token) {
        return request(`/api/story/blocks/${encodeURIComponent(id)}`, { method: "DELETE", token });
    },
    moveStoryBlock(id, destination, token) {
        return request(`/api/story/blocks/${encodeURIComponent(id)}/move`, { method: "PATCH", body: destination, token });
    },
    createStoryImage(blockId, image, token) {
        return request(`/api/story/blocks/${encodeURIComponent(blockId)}/images`, { method: "POST", body: image, token });
    },
    updateStoryImage(id, image, token) {
        return request(`/api/story/images/${encodeURIComponent(id)}`, { method: "PUT", body: image, token });
    },
    deleteStoryImage(id, token) {
        return request(`/api/story/images/${encodeURIComponent(id)}`, { method: "DELETE", token });
    },
    login(credentials) {
        return request("/api/admin/login", { method: "POST", body: credentials });
    },
    verifyAdmin(token, signal) {
        return request("/api/admin/verify", { token, signal });
    },
    createProduct(product, token) {
        return request("/api/products", { method: "POST", body: product, token });
    },
    updateProduct(id, product, token) {
        return request(`/api/products/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: product,
            token,
        });
    },
    deleteProduct(id, token) {
        return request(`/api/products/${encodeURIComponent(id)}`, {
            method: "DELETE",
            token,
        });
    },
    reorderProducts(orderedIds, token) {
        return request("/api/products/reorder", {
            method: "PATCH",
            body: { orderedIds },
            token,
        });
    },
    async uploadImage(file, token, signal) {
        const formData = new FormData();
        formData.append("file", file);
        const result = await request("/images", {
            method: "POST",
            body: formData,
            isFormData: true,
            token,
            signal,
        });
        return result.url;
    },
    uploadProductImage(file, token, signal) {
        return this.uploadImage(file, token, signal);
    },
};

export function getImageUrl(image) {
    if (!image) {
        return "";
    }

    if (/^(https?:|data:|blob:)/i.test(image)) {
        return image;
    }

    return `${API_BASE_URL}/${image.replace(/^\/+/, "")}`;
}

export function formatPrice(price) {
    return new Intl.NumberFormat("hu-HU", {
        style: "currency",
        currency: "HUF",
        maximumFractionDigits: 0,
    }).format(price);
}
