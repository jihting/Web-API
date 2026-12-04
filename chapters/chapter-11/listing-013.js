expect(res.status).toBe(201);
expect(res.body.data).toHaveProperty('id');
expect(res.body.data.title).toBe('Test Article');
expect(res.body.data.author.id).toBe(1);
expect(res.body.data.links.self).toContain('/api/v1/articles/');
