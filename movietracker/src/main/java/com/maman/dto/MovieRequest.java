package com.maman.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record MovieRequest(
        @NotBlank(message = "Judul wajib diisi")
        @Size(max = 255, message = "Judul maksimal 255 karakter")
        String title,

        @NotNull(message = "Tahun rilis wajib diisi")
        @Min(value = 1888, message = "Tahun rilis tidak valid")
        @Max(value = 2100, message = "Tahun rilis tidak valid")
        Integer releaseYear,

        @NotBlank(message = "Age rating wajib diisi")
        @Size(max = 20, message = "Age rating maksimal 20 karakter")
        String ageRating,

        List<String> genres,

        @Pattern(regexp = "(?i)watchlist|watching|finished",
                message = "Status harus watchlist, watching, atau finished")
        String status,

        @Min(value = 1, message = "Rating minimal 1")
        @Max(value = 5, message = "Rating maksimal 5")
        Integer rating,

        String notes,

        LocalDate finishedDate,

        String posterUrl
) {}