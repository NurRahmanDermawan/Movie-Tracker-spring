package com.maman.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ForgotPasswordRequest(
        @NotBlank(message = "Username wajib diisi")
        String username,

        @Pattern(regexp = "\\d{6}", message = "Secret PIN harus 6 angka")
        String secretPin,

        @NotBlank(message = "Password baru wajib diisi")
        @Size(min = 6, message = "Password minimal 6 karakter")
        String newPassword
) {}