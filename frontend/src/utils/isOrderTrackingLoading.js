export const isOrderTrackingLoading = (trackMutation, tokenQuery) =>
  trackMutation.isPending || tokenQuery.isFetching
