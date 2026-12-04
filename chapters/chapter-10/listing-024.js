parseArticleListQuery({ sort: "title", direction: "asc", limit: "10" });
parseArticleListQuery({ sort: "unsafe SQL here", direction: "sideways", limit: "9999" });
parseArticleListQuery({ search: "  API security  " });
