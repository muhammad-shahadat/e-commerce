export const getProductFormAction = (activeStep, stepCount) =>
  activeStep >= stepCount - 1 ? 'submit' : 'continue'

export const getNextProductStep = (activeStep, stepCount) =>
  Math.min(Math.max(activeStep + 1, 0), stepCount - 1)

export const hasMainProductImage = (mainImage) => Boolean(mainImage?.file)
