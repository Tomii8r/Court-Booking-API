package com.courtbooking.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record PitchResponse(
        Long id,
        String name,
        String description,
        BigDecimal pricePerHour,
        boolean active,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
