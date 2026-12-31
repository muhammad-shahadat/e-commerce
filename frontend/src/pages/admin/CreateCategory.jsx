import { useMemo, useState } from 'react'
import {
  AlertCircle,
  FolderPlus,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'

import useGetCategories from '../../hooks/useCategoryQueries'
import {
  useCreateCategories,
  useDeleteCategory,
  useUpdateCategory,
} from '../../hooks/useCategoryMutations'

const getDescendantIds = (categories, categoryId) => {
  const descendants = new Set([categoryId])
  const pending = [categoryId]

  while (pending.length) {
    const parentId = pending.pop()
    categories.forEach((category) => {
      if (category.parent_id === parentId && !descendants.has(category.id)) {
        descendants.add(category.id)
        pending.push(category.id)
      }
    })
  }

  return descendants
}

const CreateCategory = () => {
  const {
    data: categories = [],
    error,
    isError,
    isLoading,
    refetch,
  } = useGetCategories()
  const { mutate: createCategory, isPending: isCreating } =
    useCreateCategories()
  const { mutate: updateCategory, isPending: isUpdating } =
    useUpdateCategory()
  const { mutate: deleteCategory, isPending: isDeleting } =
    useDeleteCategory()

  const [editingCategory, setEditingCategory] = useState(null)
  const [categoryName, setCategoryName] = useState('')
  const [categoryCode, setCategoryCode] = useState('')
  const [parentId, setParentId] = useState('')
  const [formError, setFormError] = useState('')
  const [deletingCategoryId, setDeletingCategoryId] = useState(null)

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  const flattenedCategories = useMemo(() => {
    const flattened = []
    const visited = new Set()
    const addChildren = (currentParentId, depth) => {
      categories
        .filter((category) => (category.parent_id || null) === currentParentId)
        .forEach((category) => {
          if (visited.has(category.id)) return
          visited.add(category.id)
          flattened.push({ ...category, depth })
          addChildren(category.id, depth + 1)
        })
    }

    addChildren(null, 0)
    categories.forEach((category) => {
      if (!visited.has(category.id)) {
        visited.add(category.id)
        flattened.push({ ...category, depth: 0 })
        addChildren(category.id, 1)
      }
    })

    return flattened
  }, [categories])

  const excludedParentIds = useMemo(
    () =>
      editingCategory
        ? getDescendantIds(categories, editingCategory.id)
        : new Set(),
    [categories, editingCategory],
  )

  const resetForm = () => {
    setEditingCategory(null)
    setCategoryName('')
    setCategoryCode('')
    setParentId('')
    setFormError('')
  }

  const startEditing = (category) => {
    setEditingCategory(category)
    setCategoryName(category.name)
    setCategoryCode(category.category_code || '')
    setParentId(category.parent_id || '')
    setFormError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const cleanName = categoryName.trim()
    const cleanCode = categoryCode.trim()

    if (!cleanName) {
      setFormError('Enter a category name.')
      return
    }
    if (cleanName.length > 120) {
      setFormError('Category names must be 120 characters or fewer.')
      return
    }
    if (cleanCode.length > 10) {
      setFormError('Category codes must be 10 characters or fewer.')
      return
    }
    if (editingCategory && excludedParentIds.has(parentId)) {
      setFormError('A category cannot be its own parent or use a subcategory as its parent.')
      return
    }

    setFormError('')
    const categoryData = {
      categoryName: cleanName,
      categoryCode: cleanCode ? cleanCode.toUpperCase() : null,
      parentId: parentId || null,
    }

    if (editingCategory) {
      updateCategory(
        { id: editingCategory.id, categoryData },
        { onSuccess: resetForm },
      )
      return
    }

    createCategory(categoryData, { onSuccess: resetForm })
  }

  const handleDelete = (category) => {
    if (
      !window.confirm(
        `Delete "${category.name}"? Categories referenced by subcategories or products cannot be deleted.`,
      )
    ) {
      return
    }

    setDeletingCategoryId(category.id)
    deleteCategory(category.id, {
      onSettled: () => setDeletingCategoryId(null),
    })
  }

  const isSaving = isCreating || isUpdating

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-blue-600">Catalog</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
          Categories
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Organize products with categories and subcategories.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
        <section
          aria-labelledby="category-list-heading"
          className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
        >
          <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2
                id="category-list-heading"
                className="text-lg font-bold text-gray-900"
              >
                Category list
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {categories.length} {categories.length === 1 ? 'category' : 'categories'}
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Plus size={18} />
              Add category
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-4" role="status" aria-label="Loading categories">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="h-[68px] animate-pulse rounded-xl bg-gray-50"
                />
              ))}
              <span className="sr-only">Loading categories</span>
            </div>
          ) : isError ? (
            <div className="p-6 text-center">
              <AlertCircle className="mx-auto text-rose-500" size={24} />
              <p className="mt-3 text-sm font-semibold text-gray-900">
                Categories could not be loaded.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {error?.response?.data?.message || 'Check your connection and try again.'}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <RotateCcw size={16} />
                Try again
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FolderPlus className="mx-auto text-gray-300" size={30} />
              <p className="mt-3 font-semibold text-gray-900">No categories yet</p>
              <p className="mt-1 text-sm text-gray-500">
                Create a category to start organizing your catalog.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {flattenedCategories.map((category) => {
                const parent = categoriesById.get(category.parent_id)
                return (
                  <li
                    key={category.id}
                    className="flex min-h-[76px] items-center gap-3 px-4 py-3 sm:px-6"
                  >
                    <div className="min-w-0 flex-1" style={{ paddingLeft: `${category.depth * 18}px` }}>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="truncate text-sm font-semibold text-gray-900">
                          {category.name}
                        </span>
                        {category.category_code && (
                          <span className="rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-gray-500">
                            {category.category_code}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {parent ? `Subcategory of ${parent.name}` : 'Main category'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditing(category)}
                        aria-label={`Edit ${category.name}`}
                        title={`Edit ${category.name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(category)}
                        disabled={isDeleting}
                        aria-label={`Delete ${category.name}`}
                        title={`Delete ${category.name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingCategoryId === category.id ? (
                          <Loader2 className="animate-spin" size={17} />
                        ) : (
                          <Trash2 size={17} />
                        )}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-blue-600">
                {editingCategory ? 'Edit category' : 'New category'}
              </p>
              <h2 className="mt-1 text-lg font-bold text-gray-900">
                {editingCategory ? editingCategory.name : 'Add to your catalog'}
              </h2>
            </div>
            {editingCategory && (
              <button
                type="button"
                onClick={resetForm}
                aria-label="Cancel editing"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="category-name"
                className="mb-1.5 block text-sm font-semibold text-gray-700"
              >
                Category name
              </label>
              <input
                id="category-name"
                type="text"
                required
                maxLength={120}
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="e.g. Wireless Headphones"
                className="min-h-11 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-right text-xs text-gray-400">
                {categoryName.length}/120
              </p>
            </div>

            <div>
              <label
                htmlFor="category-code"
                className="mb-1.5 block text-sm font-semibold text-gray-700"
              >
                Category code <span className="font-normal text-gray-500">(optional)</span>
              </label>
              <input
                id="category-code"
                type="text"
                maxLength={10}
                value={categoryCode}
                onChange={(event) => setCategoryCode(event.target.value)}
                placeholder="Up to 10 characters"
                className="min-h-11 w-full rounded-xl border border-gray-200 px-3 text-sm uppercase text-gray-900 outline-none transition placeholder:normal-case placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-gray-500">
                {editingCategory
                  ? 'Leave blank to clear the existing code.'
                  : 'Leave blank to generate a code automatically.'}
              </p>
            </div>

            <div>
              <label
                htmlFor="category-parent"
                className="mb-1.5 block text-sm font-semibold text-gray-700"
              >
                Parent category <span className="font-normal text-gray-500">(optional)</span>
              </label>
              <select
                id="category-parent"
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}
                disabled={isLoading}
                className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
              >
                <option value="">Main category (no parent)</option>
                {flattenedCategories
                  .filter((category) => !excludedParentIds.has(category.id))
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {`${'— '.repeat(category.depth)}${category.name}`}
                    </option>
                  ))}
              </select>
            </div>

            {formError && (
              <p className="rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
                {formError}
              </p>
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={isSaving || isLoading}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : editingCategory ? (
                  <Pencil size={17} />
                ) : (
                  <Plus size={18} />
                )}
                {isSaving
                  ? 'Saving…'
                  : editingCategory
                    ? 'Save changes'
                    : 'Create category'}
              </button>
              {(editingCategory || categoryName || categoryCode || parentId) && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSaving}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </section>
  )
}

export default CreateCategory
