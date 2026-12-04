// Weak: only checks that the data array has at least one item
expect(response.body.data.length).toBeGreaterThan(0);

// Strong: checks the exact number of items
expect(response.body.data).toHaveLength(1);
