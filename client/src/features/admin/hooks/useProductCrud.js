import { useCallback, useEffect, useState } from 'react'
import { api } from '../../../services/api.js'

export function useProductCrud(token) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAll = useCallback(async () => {
    const result = await api.getProducts({ includeImages: true })
    return Array.isArray(result) ? result : []
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      setProducts(await fetchAll())
    } catch (requestError) {
      setError(requestError.message || 'A termékek betöltése nem sikerült.')
    } finally {
      setLoading(false)
    }
  }, [fetchAll])

  useEffect(() => {
    let isCurrent = true
    fetchAll()
      .then((items) => {
        if (isCurrent) {
          setProducts(items)
          setError('')
        }
      })
      .catch((requestError) => {
        if (isCurrent) {
          setError(requestError.message || 'A termékek betöltése nem sikerült.')
        }
      })
      .finally(() => {
        if (isCurrent) {
          setLoading(false)
        }
      })

    return () => {
      isCurrent = false
    }
  }, [fetchAll])

  const saveProduct = useCallback(async (product, id) => {
    const savedProduct = id
      ? await api.updateProduct(id, product, token)
      : await api.createProduct(product, token)

    setProducts((currentProducts) => {
      if (id) {
        return currentProducts.map((currentProduct) =>
          currentProduct.id === id ? savedProduct : currentProduct,
        )
      }

      return [...currentProducts, savedProduct]
    })
  }, [token])

  const deleteProduct = useCallback(async (id) => {
    await api.deleteProduct(id, token)
    setProducts((currentProducts) => currentProducts.filter((product) => product.id !== id))
  }, [token])

  const reorderProducts = useCallback(async (nextProducts) => {
    let previousProducts = []
    setProducts((current) => {
      previousProducts = current
      return nextProducts
    })

    try {
      const orderedIds = nextProducts.map((item) => item.id)
      const updated = await api.reorderProducts(orderedIds, token)
      if (Array.isArray(updated)) {
        setProducts(updated)
      }
    } catch (reorderError) {
      setProducts(previousProducts)
      throw reorderError
    }
  }, [token])

  return { products, loading, error, reload, saveProduct, deleteProduct, reorderProducts }
}
