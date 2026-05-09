/** URL for display, whether picture is stored as string or { url }. */
export function getDriverProfilePictureUrlFromPicture(picture: unknown): string | null {
  if (picture == null) return null
  if (typeof picture === "string") return picture
  if (typeof picture === "object" && picture !== null && "url" in picture && (picture as { url?: string }).url) {
    return String((picture as { url: string }).url)
  }
  return null
}

/** Non-empty admin rejection reason on the profile subdocument. */
export function getDriverPictureRejectionReason(picture: unknown): string | null {
  const pic =
    typeof picture === "object" && picture !== null
      ? (picture as { rejectionReason?: string | null })
      : null
  const r = pic?.rejectionReason
  if (r != null && String(r).trim() !== "") return String(r).trim()
  return null
}

/** Hide the signup / dashboard profile dropzone when a photo is already admin-approved (not rejected). */
export function shouldHideProfileUploadWhenApproved(picture: unknown): boolean {
  const url = getDriverProfilePictureUrlFromPicture(picture)
  if (!url) return false
  if (getDriverPictureRejectionReason(picture)) return false
  if (typeof picture === "string") return true
  const pic =
    typeof picture === "object" && picture !== null
      ? (picture as { isApproved?: boolean })
      : null
  return pic?.isApproved === true
}
