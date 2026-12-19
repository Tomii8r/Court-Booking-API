package com.courtbooking.api.dto;

import java.math.BigDecimal;

public record PitchAvailability(
        Long id,
        String name,
        String description,
        BigDecimal pricePerHour,
        String status
) {
}
