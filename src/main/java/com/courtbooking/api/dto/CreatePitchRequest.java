package com.courtbooking.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreatePitchRequest(
        @NotBlank(message = "Pitch name is required.")
        @Size(max = 150, message = "Pitch name must be at most 150 characters.")
        String name,

        String description,

        @NotNull(message = "Price per hour is required.")
        @DecimalMin(value = "0.01", message = "Price per hour must be greater than 0.")
        @Digits(integer = 12, fraction = 2, message = "Price per hour is invalid.")
        BigDecimal pricePerHour,

        Boolean active
) {
}
