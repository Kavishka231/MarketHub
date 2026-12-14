package com.markethub.category;

public record AdminCategoryResponse(
        Long id,
        String name,
        String slug,
        String description,
        boolean active) {

    static AdminCategoryResponse from(Category category) {
        return new AdminCategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.isActive());
    }
}
