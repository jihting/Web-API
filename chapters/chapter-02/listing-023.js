try {
  const title = requireTitle(article);
  console.log(title);
} catch (error) {
  console.error('Could not read article title:', error.message);
}
