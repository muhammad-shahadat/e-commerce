const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10'

const ImageAttributeFields = ({
  idPrefix = 'image-attribute',
  variants = [],
  optionName = '',
  optionValue = '',
  onChange,
}) => {
  const attributes = new Map()
  variants.forEach((variant) => {
    variant.options?.forEach((option) => {
      const name = String(option.option_name || '').trim()
      const value = String(option.option_value || '').trim()
      if (!name || !value) return
      if (!attributes.has(name)) attributes.set(name, new Set())
      attributes.get(name).add(value)
    })
  })

  if (optionName && !attributes.has(optionName)) {
    attributes.set(optionName, new Set())
  }
  if (optionName && optionValue) attributes.get(optionName).add(optionValue)

  const values = [...(attributes.get(optionName) || [])].sort((a, b) =>
    a.localeCompare(b),
  )

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label
          htmlFor={`${idPrefix}-name`}
          className="mb-1.5 block text-xs font-semibold text-gray-600"
        >
          Link image to attribute
        </label>
        <select
          id={`${idPrefix}-name`}
          value={optionName}
          onChange={(event) =>
            onChange({
              option_name: event.target.value,
              option_value: '',
            })
          }
          className={fieldClassName}
        >
          <option value="">No attribute link</option>
          {[...attributes.keys()]
            .sort((a, b) => a.localeCompare(b))
            .map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label
          htmlFor={`${idPrefix}-value`}
          className="mb-1.5 block text-xs font-semibold text-gray-600"
        >
          Attribute value
        </label>
        <select
          id={`${idPrefix}-value`}
          value={optionValue}
          disabled={!optionName}
          onChange={(event) =>
            onChange({ option_name: optionName, option_value: event.target.value })
          }
          className={`${fieldClassName} disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400`}
        >
          <option value="">
            {optionName ? 'Choose a value' : 'Choose an attribute first'}
          </option>
          {values.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export default ImageAttributeFields
