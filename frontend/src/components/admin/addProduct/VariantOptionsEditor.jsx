import { Plus, X } from 'lucide-react'

const fieldClassName =
  'min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10'

const VariantOptionsEditor = ({
  idPrefix = 'variant',
  options = [],
  onChange,
}) => {
  const updateOption = (index, field, value) => {
    onChange(
      options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, [field]: value } : option,
      ),
    )
  }

  return (
    <div className="space-y-3">
      {options.map((option, index) => (
        <div
          key={index}
          className="grid grid-cols-[1fr_1fr_44px] gap-2"
        >
          <label className="sr-only" htmlFor={`${idPrefix}-option-name-${index}`}>
            Attribute name
          </label>
          <input
            id={`${idPrefix}-option-name-${index}`}
            aria-label={`Attribute name ${index + 1}`}
            value={option.option_name}
            onChange={(event) =>
              updateOption(index, 'option_name', event.target.value)
            }
            maxLength={100}
            required
            className={fieldClassName}
            placeholder="Attribute (e.g. Color)"
          />
          <label className="sr-only" htmlFor={`${idPrefix}-option-value-${index}`}>
            Attribute value
          </label>
          <input
            id={`${idPrefix}-option-value-${index}`}
            aria-label={`Attribute value ${index + 1}`}
            value={option.option_value}
            onChange={(event) =>
              updateOption(index, 'option_value', event.target.value)
            }
            maxLength={100}
            required
            className={fieldClassName}
            placeholder="Value (e.g. Navy)"
          />
          <button
            type="button"
            aria-label={`Remove attribute ${index + 1}`}
            onClick={() =>
              onChange(options.filter((_, optionIndex) => optionIndex !== index))
            }
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 text-gray-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <X size={17} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([...options, { option_name: '', option_value: '' }])
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Plus size={16} />
        Add attribute
      </button>
    </div>
  )
}

export default VariantOptionsEditor
