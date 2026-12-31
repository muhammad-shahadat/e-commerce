const optionMatches = (option, optionName, optionValue) =>
  option.option_name?.toLowerCase() === optionName.toLowerCase() &&
  option.option_value?.toLowerCase() === optionValue.toLowerCase()

const imageOrder = (left, right) =>
  Number(Boolean(right.is_main)) - Number(Boolean(left.is_main)) ||
  Number(left.sort_order ?? 0) - Number(right.sort_order ?? 0)

export const getInStockVariantForMainImage = (variants, mainImage) => {
  if (!mainImage?.option_name || !mainImage?.option_value) return null

  return (
    variants.find(
      (variant) =>
        Number(variant.stock_quantity) > 0 &&
        (variant.options || []).some((option) =>
          optionMatches(
            option,
            mainImage.option_name,
            mainImage.option_value,
          ),
        ),
    ) || null
  )
}

export const getAvailableOptionValues = (
  variants,
  selectedOptions,
  group,
) => {
  if (group.name.toLowerCase().includes('color')) return group.values

  const otherSelectedOptions = selectedOptions.filter(
    (option) => option.option_name?.toLowerCase() !== group.name.toLowerCase(),
  )
  const values = []
  for (const variant of variants) {
    const matchesOtherOptions = otherSelectedOptions.every((selectedOption) =>
      (variant.options || []).some((option) =>
        optionMatches(
          option,
          selectedOption.option_name,
          selectedOption.option_value,
        ),
      ),
    )
    if (!matchesOtherOptions) continue

    for (const option of variant.options || []) {
      if (
        option.option_name?.toLowerCase() === group.name.toLowerCase() &&
        !values.some(
          (value) => value.toLowerCase() === option.option_value.toLowerCase(),
        )
      ) {
        values.push(option.option_value)
      }
    }
  }
  return values
}

export const getVariantForOption = (
  variants,
  selectedOptions,
  optionName,
  optionValue,
) => {
  const candidates = variants.filter((variant) =>
    (variant.options || []).some((option) =>
      optionMatches(option, optionName, optionValue),
    ),
  )
  const otherSelectedOptions = selectedOptions.filter(
    (option) => option.option_name?.toLowerCase() !== optionName.toLowerCase(),
  )
  return (
    candidates.find((variant) =>
      otherSelectedOptions.every((selectedOption) =>
        (variant.options || []).some((option) =>
          optionMatches(
            option,
            selectedOption.option_name,
            selectedOption.option_value,
          ),
        ),
      ),
    ) ||
    candidates[0] ||
    null
  )
}

export const getVisibleProductImages = (images, selectedOptions) => {
  const sortedImages = [...images].sort(imageOrder)
  const matchingImages = sortedImages.filter((image) => {
    if (!image.option_name || !image.option_value) return true
    return selectedOptions.some((option) =>
      optionMatches(option, image.option_name, image.option_value),
    )
  })

  return (matchingImages.length ? matchingImages : sortedImages).sort(imageOrder)
}
