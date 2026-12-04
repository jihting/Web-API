const metadata = {
  articleId,
  uploadedBy: ctx.state.user.id,
  originalFilename: file.originalname,
  storageKey: generatedStorageKey,
  mimeType: detectedMimeType,
  sizeBytes: file.size,
  altText: ctx.request.body.altText
};
