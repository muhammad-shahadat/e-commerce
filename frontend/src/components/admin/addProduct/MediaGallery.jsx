import React, { memo } from 'react'
import { Upload, X, Plus, Image as ImageIcon } from 'lucide-react'

const MediaGallery = ({
    mainImage,
    subImages,
    onMainImageChange,
    onSubImageChange,
    onRemoveSubImage,
}) => {
    console.log('🟢 Rendered: MediaGallery')

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <ImageIcon size={20} /> Media Gallery
            </h3>
            <div className="space-y-4">
                {/* Main Display Image */}
                <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">
                        Main Display Image
                    </p>
                    <label className="border-2 border-dashed border-blue-100 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50 transition-all min-h-[140px]">
                        <input
                            type="file"
                            className="hidden"
                            onChange={onMainImageChange}
                            accept="image/*"
                        />
                        {mainImage ? (
                            <div className="relative w-full">
                                <img
                                    src={URL.createObjectURL(mainImage)}
                                    className="h-32 w-full object-cover rounded-lg"
                                    alt="Main Preview"
                                />
                                <span className="absolute top-1 left-1 bg-green-500 text-[10px] text-white px-2 py-0.5 rounded font-bold uppercase">
                                    Main
                                </span>
                            </div>
                        ) : (
                            <div className="text-center text-blue-400">
                                <Upload className="mx-auto mb-2" />
                                <p className="text-[10px] font-bold uppercase">
                                    Upload Cover
                                </p>
                            </div>
                        )}
                    </label>
                </div>

                {/* Sub Images Gallery */}
                <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">
                        Gallery Images
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                        {subImages.map((img, i) => (
                            <div
                                key={i}
                                className="aspect-square rounded-lg relative overflow-hidden group border border-gray-100"
                            >
                                <img
                                    src={URL.createObjectURL(img)}
                                    className="w-full h-full object-cover"
                                    alt={`Sub ${i}`}
                                />
                                <button
                                    onClick={() => onRemoveSubImage(i)}
                                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                        <label className="aspect-square border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center cursor-pointer hover:border-blue-300 transition-colors">
                            <input
                                type="file"
                                className="hidden"
                                multiple
                                onChange={onSubImageChange}
                                accept="image/*"
                            />
                            <Plus className="text-gray-300" />
                        </label>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default memo(MediaGallery)
