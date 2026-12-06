package com.maman.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record MovieResponse(
        Long id,
        Long titleId,
        String title,
        Integer releaseYear,
        String ageRating,
        String posterUrl,
        List<String> genres,
        String status,
        Integer rating,
        String notes,
        LocalDate finishedDate,
        LocalDateTime createdAt
) {}